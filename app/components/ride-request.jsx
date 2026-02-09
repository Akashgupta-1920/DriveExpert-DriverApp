// app/driver/ride-request.jsx
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Alert,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { useRouter, useSearchParams as _useSearchParams } from "expo-router";
import api from "../../src/services/api";
import Colors from "../../constant/Colors";

// Defensive wrapper: if expo-router exports useSearchParams as a function, call it.
// Some environments/versions may not — this prevents crashes.
const safeUseSearchParams = () => {
  try {
    return typeof _useSearchParams === "function" ? _useSearchParams() : {};
  } catch (e) {
    // Shouldn't normally happen, but be safe.
    console.warn("useSearchParams unavailable:", e);
    return {};
  }
};

export default function RideRequest() {
  const params = safeUseSearchParams() || {};
  const { id: paramId, data: paramData } = params;
  const router = useRouter();

  const [ride, setRide] = useState(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    // Defensive parse for data param:
    const loadFromParam = () => {
      if (paramData == null) return false;

      try {
        if (typeof paramData === "string") {
          // decode in case it was encoded by router
          const decoded = decodeURIComponent(paramData);
          const parsed = JSON.parse(decoded);
          setRide(parsed);
          return true;
        } else if (typeof paramData === "object") {
          setRide(paramData);
          return true;
        }
      } catch (err) {
        console.warn("Could not parse 'data' param for ride-request:", err);
        return false;
      }
      return false;
    };

    if (loadFromParam()) return;

    // otherwise fetch by id (if present)
    const fetchById = async (useId) => {
      if (!useId) return;
      setLoading(true);
      try {
        // prefer driver-specific route if available
        try {
          const res = await api.get(`/driver/requests/${useId}`);
          setRide(res.data);
        } catch (e1) {
          // fallback to generic rides endpoint
          const res2 = await api.get(`/rides/${useId}`);
          setRide(res2.data);
        }
      } catch (err) {
        console.error("Failed to load ride by id:", err);
        Alert.alert("Error", "Unable to load ride details.");
      } finally {
        setLoading(false);
      }
    };

    if (paramId) fetchById(paramId);
  }, [paramId, paramData]);

  const onAccept = async () => {
    if (!ride && !paramId) {
      Alert.alert("Missing ride", "No ride selected.");
      return;
    }

    Alert.alert(
      "Accept ride",
      "Do you want to accept this request?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Accept",
          onPress: async () => {
            setActionLoading(true);
            try {
              await api.post("/driver/accept", { rideId: ride?.id ?? paramId });
              // After accept, navigate to driver active ride screen
              router.replace("/driver/active-ride");
            } catch (err) {
              console.error("Accept error", err);
              Alert.alert(
                "Accept failed",
                err?.response?.data?.message ||
                  "Unable to accept ride. Try again."
              );
            } finally {
              setActionLoading(false);
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  const onReject = async () => {
    if (!ride && !paramId) {
      Alert.alert("Missing ride", "No ride selected.");
      return;
    }

    Alert.alert(
      "Reject ride",
      "Are you sure you want to reject this request?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reject",
          style: "destructive",
          onPress: async () => {
            setActionLoading(true);
            try {
              await api.post("/driver/reject", { rideId: ride?.id ?? paramId });
              // After rejecting, go back to previous screen (history/requests)
              router.back();
            } catch (err) {
              console.error("Reject error", err);
              Alert.alert(
                "Reject failed",
                err?.response?.data?.message ||
                  "Unable to reject ride. Try again."
              );
            } finally {
              setActionLoading(false);
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  if (loading)
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.PRIME || "#0075FF"} />
      </View>
    );

  if (!ride)
    return (
      <View style={styles.center}>
        <Text style={styles.emptyText}>No ride details available.</Text>
      </View>
    );

  // formatted values
  const passenger = ride.passenger_name || ride.customer_name || "Passenger";
  const pickup =
    ride.pickup_address ||
    (ride.pickup_lat && ride.pickup_lng
      ? `${ride.pickup_lat}, ${ride.pickup_lng}`
      : "-");
  const drop =
    ride.drop_address ||
    (ride.drop_lat && ride.drop_lng
      ? `${ride.drop_lat}, ${ride.drop_lng}`
      : "-");
  const fare = ride.fare ?? "-";
  const created = ride.created_at
    ? new Date(ride.created_at).toLocaleString()
    : "-";
  const vehicle = ride.vehicle_model || ride.vehicle || "-";
  const vehicleNumber = ride.vehicle_number || ride.vehicle_no || "-";

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Ride request</Text>

        <View style={styles.row}>
          <Text style={styles.label}>Passenger</Text>
          <Text style={styles.value}>{passenger}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Pickup</Text>
          <Text style={styles.value}>{pickup}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Drop</Text>
          <Text style={styles.value}>{drop}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Vehicle</Text>
          <Text style={styles.value}>
            {vehicle} • {vehicleNumber}
          </Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Fare</Text>
          <Text style={styles.value}>₹{fare}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Requested at</Text>
          <Text style={styles.value}>{created}</Text>
        </View>

        <View style={styles.sep} />

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[
              styles.btn,
              styles.rejectBtn,
              actionLoading && styles.btnDisabled,
            ]}
            onPress={onReject}
            disabled={actionLoading}
            activeOpacity={0.8}
          >
            {actionLoading ? (
              <ActivityIndicator color={Colors.TEXT_DARK || "#111"} />
            ) : (
              <Text style={[styles.btnText, styles.rejectText]}>Reject</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.btn,
              styles.acceptBtn,
              actionLoading && styles.btnDisabled,
            ]}
            onPress={onAccept}
            disabled={actionLoading}
            activeOpacity={0.8}
          >
            {actionLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={[styles.btnText, styles.acceptText]}>Accept</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
    backgroundColor: Colors.BG_GRAY || "#f7f7f8",
    minHeight: "100%",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  emptyText: { fontSize: 16, color: Colors.MUTED || "#777" },

  card: {
    backgroundColor: Colors.WHITE || "#fff",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 10,
    elevation: 3,
  },

  title: {
    fontSize: 20,
    fontWeight: "800",
    marginBottom: 12,
    color: Colors.TEXT_DARK || "#111",
  },

  row: { marginBottom: 10 },
  label: { fontSize: 12, color: "#777", fontWeight: "700", marginBottom: 6 },
  value: { fontSize: 16, color: Colors.TEXT_DARK || "#111", lineHeight: 20 },

  sep: {
    height: 1,
    backgroundColor: "#f1f1f1",
    marginVertical: 12,
    borderRadius: 1,
  },

  actionsRow: { flexDirection: "row", justifyContent: "space-between" },
  btn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  acceptBtn: {
    backgroundColor: Colors.PRIME || Colors.PRIMARY_BG || "#0075FF",
    marginLeft: 12,
  },
  rejectBtn: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#eee",
    marginRight: 12,
  },
  btnText: { fontWeight: "800" },
  acceptText: { color: "#fff" },
  rejectText: { color: Colors.TEXT_DARK || "#111" },
  btnDisabled: { opacity: 0.6 },
});
