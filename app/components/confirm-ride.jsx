// app/driver/confirm-ride.jsx
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
  Linking,
  ActivityIndicator,
  Animated,
  Dimensions,
} from "react-native";
import MapView, { Marker, PROVIDER_GOOGLE, Polyline } from "react-native-maps";
import { useRouter, useSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import api from "../../src/hooks/useAuth"; // your axios instance (optional)

// Replace with your Google API Key (Directions + Maps enabled)
const GOOGLE_API_KEY = "YOUR_GOOGLE_API_KEY";

const { width: SCREEN_W } = Dimensions.get("window");

export default function ConfirmRide() {
  const { pickupLat, pickupLng, dropLat, dropLng, dropAddress } =
    useSearchParams();
  const router = useRouter();

  // parse incoming params
  const pLat = parseFloat(pickupLat);
  const pLng = parseFloat(pickupLng);
  const dLat = parseFloat(dropLat);
  const dLng = parseFloat(dropLng);
  const dropAddr = dropAddress || "";

  const mapRef = useRef(null);
  const [loadingRoute, setLoadingRoute] = useState(true);
  const [routeCoords, setRouteCoords] = useState([]); // array of {latitude,longitude}
  const [distanceText, setDistanceText] = useState(null); // "2.3 km"
  const [durationText, setDurationText] = useState(null); // "7 mins"
  const [error, setError] = useState(null);
  const [creating, setCreating] = useState(false);
  const panelAnim = useRef(new Animated.Value(0)).current; // for bottom panel slide in

  useEffect(() => {
    if (
      !isFinite(pLat) ||
      !isFinite(pLng) ||
      !isFinite(dLat) ||
      !isFinite(dLng)
    ) {
      setError("Missing or invalid coordinates.");
      setLoadingRoute(false);
      return;
    }
    fetchRoute();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!loadingRoute) {
      // slide up bottom panel
      Animated.timing(panelAnim, {
        toValue: 1,
        useNativeDriver: true,
        duration: 350,
      }).start();
    }
  }, [loadingRoute]);

  // Fetch directions from Google Directions API (returns polyline encoded points)
  const fetchRoute = async () => {
    setLoadingRoute(true);
    setError(null);
    try {
      if (!GOOGLE_API_KEY || GOOGLE_API_KEY.includes("YOUR_")) {
        // Fallback: compute simple straight-line distance & marker only
        const dist =
          haversine(
            { latitude: pLat, longitude: pLng },
            { latitude: dLat, longitude: dLng }
          ) / 1000;
        setDistanceText(`${dist.toFixed(2)} km`);
        setDurationText("—");
        setRouteCoords([
          { latitude: pLat, longitude: pLng },
          { latitude: dLat, longitude: dLng },
        ]);
        setLoadingRoute(false);
        return;
      }

      const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${pLat},${pLng}&destination=${dLat},${dLng}&mode=driving&key=${GOOGLE_API_KEY}`;
      const resp = await fetch(url);
      const json = await resp.json();

      if (json.status !== "OK" || !json.routes || json.routes.length === 0) {
        console.warn("Directions API status:", json.status, json.error_message);
        setError("Unable to get route from Google Directions API.");
        // fallback simple line
        setRouteCoords([
          { latitude: pLat, longitude: pLng },
          { latitude: dLat, longitude: dLng },
        ]);
        setDistanceText(null);
        setDurationText(null);
        setLoadingRoute(false);
        return;
      }

      const route = json.routes[0];
      // distance & duration from leg[0]
      if (route.legs && route.legs[0]) {
        setDistanceText(route.legs[0].distance?.text || null);
        setDurationText(route.legs[0].duration?.text || null);
      }

      // decode polyline
      const encoded = route.overview_polyline?.points;
      const coords = decodePolyline(encoded);
      setRouteCoords(coords);

      // fit map to route
      setTimeout(() => {
        if (mapRef.current && coords.length) {
          mapRef.current.fitToCoordinates(coords, {
            edgePadding: { top: 120, right: 40, bottom: 320, left: 40 },
            animated: true,
          });
        }
      }, 400);
    } catch (err) {
      console.error("fetchRoute error:", err);
      setError("Network error while fetching route.");
      setRouteCoords([
        { latitude: pLat, longitude: pLng },
        { latitude: dLat, longitude: dLng },
      ]);
    } finally {
      setLoadingRoute(false);
    }
  };

  // Decode polyline encoded string (Google polyline algorithm)
  function decodePolyline(encoded) {
    if (!encoded) return [];
    const coords = [];
    let index = 0,
      lat = 0,
      lng = 0;

    while (index < encoded.length) {
      let b,
        shift = 0,
        result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const dlat = result & 1 ? ~(result >> 1) : result >> 1;
      lat += dlat;

      shift = 0;
      result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const dlng = result & 1 ? ~(result >> 1) : result >> 1;
      lng += dlng;

      coords.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
    }
    return coords;
  }

  const openNavigation = async () => {
    // Prefer native Google Maps / Apple Maps for navigation
    const gmapsUrlWeb = `https://www.google.com/maps/dir/?api=1&origin=${pLat},${pLng}&destination=${dLat},${dLng}&travelmode=driving`;
    const gnav = `google.navigation:q=${dLat},${dLng}&mode=d`;
    const appleUrl = `http://maps.apple.com/?saddr=${pLat},${pLng}&daddr=${dLat},${dLng}&dirflg=d`;

    try {
      if (Platform.OS === "android") {
        const canOpen = await Linking.canOpenURL("google.navigation:q=0,0");
        if (canOpen) return Linking.openURL(gnav);
        return Linking.openURL(gmapsUrlWeb);
      } else {
        const canGoogle = await Linking.canOpenURL("comgooglemaps://");
        if (canGoogle) {
          const url = `comgooglemaps://?saddr=${pLat},${pLng}&daddr=${dLat},${dLng}&directionsmode=driving`;
          return Linking.openURL(url);
        }
        return Linking.openURL(appleUrl);
      }
    } catch (err) {
      console.warn("openNavigation error", err);
      Alert.alert("Open maps failed", "Unable to open external maps app.");
    }
  };

  const handleConfirmRide = async () => {
    // Create ride on backend, show spinner while creating
    setCreating(true);
    try {
      // adapt payload to your backend API
      const payload = {
        pickup: { lat: pLat, lng: pLng },
        drop: { lat: dLat, lng: dLng, address: dropAddr },
      };
      // call backend if you have endpoint; otherwise skip
      if (api && api.post) {
        await api.post("/driver/create-ride", payload);
      } else {
        console.warn("api not configured; skipping backend create call");
      }
      Alert.alert("Ride confirmed", "Ride created successfully.");
      // navigate to active ride screen
      router.replace("/driver/active-ride");
    } catch (err) {
      console.error("handleConfirmRide err:", err);
      Alert.alert("Error", "Failed to create ride.");
    } finally {
      setCreating(false);
    }
  };

  // Animated panel translate
  const translateY = panelAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [200, 0],
  });

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        initialRegion={{
          latitude: (pLat + dLat) / 2,
          longitude: (pLng + dLng) / 2,
          latitudeDelta: Math.max(Math.abs(pLat - dLat) * 2, 0.02),
          longitudeDelta: Math.max(Math.abs(pLng - dLng) * 2, 0.02),
        }}
        showsUserLocation={false}
        loadingEnabled
      >
        {/* pickup marker */}
        <Marker coordinate={{ latitude: pLat, longitude: pLng }} title="Pickup">
          <View style={styles.pickupMarker}>
            <Ionicons name="car" size={18} color="#fff" />
          </View>
        </Marker>

        {/* drop marker */}
        <Marker coordinate={{ latitude: dLat, longitude: dLng }} title="Drop">
          <View style={styles.dropMarker}>
            <Ionicons name="location" size={18} color="#fff" />
          </View>
        </Marker>

        {/* polyline route */}
        {routeCoords && routeCoords.length > 1 && (
          <Polyline
            coordinates={routeCoords}
            strokeWidth={4}
            strokeColor="#007AFF"
            lineCap="round"
          />
        )}
      </MapView>

      {/* top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color="#111" />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Confirm Ride</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* loading overlay */}
      {loadingRoute && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={{ marginTop: 8 }}>Fetching route…</Text>
        </View>
      )}

      {/* bottom info panel */}
      <Animated.View style={[styles.panel, { transform: [{ translateY }] }]}>
        <View style={styles.panelHandle} />

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionTitle}>Destination</Text>
            <Text style={styles.addressText} numberOfLines={2}>
              {dropAddr || `${dLat.toFixed(5)}, ${dLng.toFixed(5)}`}
            </Text>

            <View style={styles.metricsRow}>
              <View style={styles.metric}>
                <Ionicons name="car-outline" size={16} color="#444" />
                <Text style={styles.metricText}>{distanceText ?? "—"}</Text>
              </View>
              <View style={[styles.metric, { marginLeft: 12 }]}>
                <Ionicons name="time-outline" size={16} color="#444" />
                <Text style={styles.metricText}>{durationText ?? "—"}</Text>
              </View>
            </View>
          </View>

          <View style={{ width: 140, alignItems: "flex-end" }}>
            <TouchableOpacity style={styles.navBtn} onPress={openNavigation}>
              <Ionicons name="navigate" size={20} color="#fff" />
              <Text style={styles.navBtnText}>Navigate</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* confirm / create ride */}
        <View style={{ marginTop: 12 }}>
          <TouchableOpacity
            disabled={creating}
            style={[styles.confirmBtn, creating && { opacity: 0.7 }]}
            onPress={handleConfirmRide}
          >
            {creating ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.confirmText}>Confirm Ride</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelLink}
            onPress={() => router.back()}
          >
            <Text style={{ color: "#666" }}>Change destination</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>

      {/* error toast */}
      {error && (
        <View style={styles.errorBox}>
          <Text style={{ color: "#fff" }}>{error}</Text>
        </View>
      )}
    </View>
  );
}

/* Simple haversine fallback (if you don't want extra dependency) */
function haversine(a, b) {
  // both { latitude, longitude }
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371000; // meters
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const sinDLat = Math.sin(dLat / 2) * Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c =
    2 *
    Math.atan2(
      Math.sqrt(sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon),
      Math.sqrt(1 - (sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon))
    );
  return R * c;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  map: { flex: 1 },
  pickupMarker: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#111",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#fff",
  },
  dropMarker: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#28C76F",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#fff",
  },
  topBar: {
    position: "absolute",
    left: 12,
    right: 12,
    top: Platform.OS === "android" ? 36 : 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  topTitle: { fontSize: 16, fontWeight: "700", color: "#111" },

  loadingOverlay: {
    position: "absolute",
    top: "45%",
    left: 0,
    right: 0,
    alignItems: "center",
  },

  panel: {
    position: "absolute",
    left: 12,
    right: 12,
    bottom: 12,
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 14,
    elevation: 8,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
  },
  panelHandle: {
    width: 48,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#eee",
    alignSelf: "center",
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 6,
    color: "#222",
  },
  addressText: { color: "#333", fontSize: 14, marginBottom: 8 },

  metricsRow: { flexDirection: "row", alignItems: "center", marginTop: 6 },
  metric: { flexDirection: "row", alignItems: "center" },
  metricText: { marginLeft: 8, color: "#444", fontWeight: "600" },

  navBtn: {
    backgroundColor: "#111",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  navBtnText: { color: "#fff", fontWeight: "700", marginTop: 4 },

  confirmBtn: {
    marginTop: 8,
    backgroundColor: "#007AFF",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmText: { color: "#fff", fontWeight: "800", fontSize: 16 },

  cancelLink: { marginTop: 10, alignItems: "center" },

  errorBox: {
    position: "absolute",
    top: 12,
    left: 12,
    right: 12,
    padding: 10,
    backgroundColor: "#e74c3c",
    borderRadius: 8,
    alignItems: "center",
  },
});
