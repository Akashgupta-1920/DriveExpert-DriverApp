// // app/driver/home.jsx
// import { Ionicons } from "@expo/vector-icons";
// import * as Location from "expo-location";
// import { useRouter } from "expo-router";
// import { useEffect, useRef, useState } from "react";
// import {
//   Alert,
//   Dimensions,
//   Platform,
//   RefreshControl,
//   ScrollView,
//   StyleSheet,
//   Switch,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   View,
// } from "react-native";
// import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
// import useAuth from "../../src/hooks/useAuth";
// import api, { setAuthToken } from "../../src/services/api";
// import { connectSocket, getSocket } from "../../src/services/socket";
// import { saveAuth } from "../../src/storage/authStorage";
// import RideCard from "../components/RideCard";

// const { width } = Dimensions.get("window");

// // Put your Google API key here if used for places autocomplete
// const GOOGLE_API_KEY = "AIzaSyB-_U4BDGiHX951jIcfZg4fDzcMiEb0UEM";

// export default function Home() {
//   const { user, signOut, token } = useAuth();
//   const router = useRouter();

//   const [available, setAvailable] = useState(false);
//   const [requests, setRequests] = useState([]);
//   const [refreshing, setRefreshing] = useState(false);
//   const [selectedType, setSelectedType] = useState("local");
//   const [search, setSearch] = useState("");

//   // Location / map state
//   const [region, setRegion] = useState(null);
//   const [locationGranted, setLocationGranted] = useState(false);
//   const [driverCoords, setDriverCoords] = useState(null);
//   const locationSubscription = useRef(null);
//   const mapRef = useRef(null);

//   // Places autocomplete / destination
//   const [suggestions, setSuggestions] = useState([]);
//   const [destination, setDestination] = useState(null);
//   const searchTimer = useRef(null);

//   // Persist token + user when available so axios & storage are consistent
//   useEffect(() => {
//     (async () => {
//       try {
//         if (token) {
//           // set axios header (in-memory + persisted via setAuthToken)
//           await setAuthToken(token, { persist: true });

//           // save token + user object to AsyncStorage for central access
//           try {
//             await saveAuth(token, user ?? null);
//             console.log("✅ Auth saved from Home:", { token, user });
//           } catch (e) {
//             console.warn("Could not save auth in Home:", e);
//           }
//         }
//       } catch (e) {
//         console.warn("Error setting auth in Home useEffect:", e);
//       }
//     })();
//   }, [token, user]);

//   useEffect(() => {
//     (async () => {
//       try {
//         const { status } = await Location.requestForegroundPermissionsAsync();
//         if (status !== "granted") {
//           setLocationGranted(false);
//           Alert.alert(
//             "Permission required",
//             "Location permission is required to show map."
//           );
//           return;
//         }
//         setLocationGranted(true);

//         const last = await Location.getLastKnownPositionAsync();
//         const pos =
//           last ??
//           (await Location.getCurrentPositionAsync({
//             accuracy: Location.Accuracy.High,
//           }));
//         const lat = pos.coords.latitude;
//         const lng = pos.coords.longitude;

//         const initialRegion = {
//           latitude: lat,
//           longitude: lng,
//           latitudeDelta: 0.012,
//           longitudeDelta: 0.012,
//         };
//         setRegion(initialRegion);
//         setDriverCoords({ latitude: lat, longitude: lng });

//         if (token) {
//           try {
//             await api.post("/driver/location", { lat, lng });
//           } catch (err) {
//             console.warn(
//               "failed to send initial location",
//               err?.message || err
//             );
//           }
//         }

//         locationSubscription.current = await Location.watchPositionAsync(
//           {
//             accuracy: Location.Accuracy.High,
//             timeInterval: 3000,
//             distanceInterval: 5,
//           },
//           (pos) => {
//             const { latitude, longitude } = pos.coords;
//             setDriverCoords({ latitude, longitude });

//             if (mapRef.current) {
//               try {
//                 mapRef.current.animateToRegion(
//                   {
//                     latitude,
//                     longitude,
//                     latitudeDelta: region?.latitudeDelta ?? 0.012,
//                     longitudeDelta: region?.longitudeDelta ?? 0.012,
//                   },
//                   300
//                 );
//               } catch (e) {
//                 // ignore
//               }
//             }

//             if (token) {
//               api
//                 .post("/driver/location", { lat: latitude, lng: longitude })
//                 .catch(() => {});
//             }
//           }
//         );
//       } catch (err) {
//         console.error("location error", err);
//       }
//     })();

//     return () => {
//       if (locationSubscription.current) {
//         locationSubscription.current.remove();
//         locationSubscription.current = null;
//       }
//     };
//     // note: region omitted on purpose to avoid re-registering subscription too often
//   }, [token]);

//   useEffect(() => {
//     if (token) connectSocket(token);
//     const s = getSocket();
//     s?.on("ride_request", (ride) => setRequests((prev) => [ride, ...prev]));
//     return () => {
//       s?.off?.("ride_request");
//     };
//   }, [token]);

//   useEffect(() => {
//     fetchRequests();
//   }, []);

//   const fetchRequests = async () => {
//     setRefreshing(true);
//     try {
//       const res = await api.get("/driver/requests");
//       // server may return array directly, ensure robust access
//       const list = Array.isArray(res?.data) ? res.data : res?.data ?? [];
//       setRequests(list);
//     } catch (err) {
//       console.error("fetchRequests error:", err);
//     } finally {
//       setRefreshing(false);
//     }
//   };

//   const toggleAvailable = async (val) => {
//     setAvailable(val);
//     try {
//       await api.post("/driver/availability", { available: val });
//     } catch (err) {
//       console.error("toggleAvailable error:", err);
//     }
//   };

//   const proceed = async () => {
//     if (!driverCoords) {
//       Alert.alert(
//         "Location missing",
//         "We don't have your current location yet."
//       );
//       return;
//     }
//     if (!destination) {
//       Alert.alert(
//         "Select destination",
//         "Please select a destination before proceeding."
//       );
//       return;
//     }

//     try {
//       await api.post("/driver/create-ride", {
//         pickup: driverCoords,
//         drop: destination,
//         type: selectedType,
//       });
//       Alert.alert("Ride created", "Ride request created successfully.");
//       router.push("/driver/active-ride");
//     } catch (err) {
//       console.error("create ride error", err);
//       Alert.alert("Error", "Failed to create ride. Try again.");
//     }
//   };

//   const renderRequest = (item) => (
//     <RideCard
//       key={String(item.id)}
//       ride={item}
//       onPress={() =>
//         router.push({
//           pathname: "/driver/ride-details",
//           params: { id: item.id },
//         })
//       }
//     />
//   );

//   // ---- Places helpers ----
//   const fetchPlaceSuggestions = async (text) => {
//     if (!text || !region || !GOOGLE_API_KEY) {
//       setSuggestions([]);
//       return;
//     }
//     try {
//       const locBias = `${region.latitude},${region.longitude}`;
//       const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(
//         text
//       )}&key=${GOOGLE_API_KEY}&location=${locBias}&radius=50000&components=country:in`;
//       const res = await fetch(url);
//       const data = await res.json();
//       if (data.status === "OK") {
//         setSuggestions(data.predictions || []);
//       } else {
//         setSuggestions([]);
//       }
//     } catch (err) {
//       console.error("autocomplete error", err);
//       setSuggestions([]);
//     }
//   };

//   const fetchPlaceDetails = async (placeId) => {
//     if (!placeId || !GOOGLE_API_KEY) return null;
//     try {
//       const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&key=${GOOGLE_API_KEY}&fields=geometry,name,formatted_address`;
//       const res = await fetch(url);
//       const data = await res.json();
//       if (data.status === "OK") {
//         const result = data.result;
//         const lat = result.geometry.location.lat;
//         const lng = result.geometry.location.lng;
//         const addr = result.formatted_address || result.name;
//         return { latitude: lat, longitude: lng, address: addr };
//       } else {
//         console.warn("place details status", data.status);
//         return null;
//       }
//     } catch (err) {
//       console.error("place details error", err);
//       return null;
//     }
//   };

//   const onChangeSearch = (text) => {
//     setSearch(text);
//     setDestination(null);

//     if (searchTimer.current) clearTimeout(searchTimer.current);
//     searchTimer.current = setTimeout(() => {
//       fetchPlaceSuggestions(text);
//     }, 350);
//   };

//   const onSelectSuggestion = async (item) => {
//     setSearch(item.description);
//     setSuggestions([]);

//     const details = await fetchPlaceDetails(item.place_id);
//     if (!details) {
//       Alert.alert("Location error", "Could not fetch place details.");
//       return;
//     }

//     setDestination(details);

//     if (mapRef.current && driverCoords) {
//       try {
//         mapRef.current.fitToCoordinates(
//           [
//             {
//               latitude: driverCoords.latitude,
//               longitude: driverCoords.longitude,
//             },
//             { latitude: details.latitude, longitude: details.longitude },
//           ],
//           {
//             edgePadding: { top: 120, right: 40, bottom: 320, left: 40 },
//             animated: true,
//           }
//         );
//       } catch (e) {
//         mapRef.current.animateToRegion(
//           {
//             latitude: details.latitude,
//             longitude: details.longitude,
//             latitudeDelta: 0.012,
//             longitudeDelta: 0.012,
//           },
//           400
//         );
//       }
//     } else if (mapRef.current) {
//       mapRef.current.animateToRegion(
//         {
//           latitude: details.latitude,
//           longitude: details.longitude,
//           latitudeDelta: 0.012,
//           longitudeDelta: 0.012,
//         },
//         400
//       );
//     }
//   };

//   // only show latest 5 requests
//   const latestFive = Array.isArray(requests) ? requests.slice(0, 5) : [];

//   return (
//     <View style={styles.screen}>
//       {/* Map / top area */}
//       <View style={styles.mapContainer}>
//         {region ? (
//           <MapView
//             ref={mapRef}
//             provider={PROVIDER_GOOGLE}
//             style={styles.mapStyle}
//             initialRegion={region}
//             showsUserLocation={false}
//             showsMyLocationButton={false}
//             loadingEnabled
//           >
//             {driverCoords && (
//               <Marker
//                 coordinate={driverCoords}
//                 title="You"
//                 description={user?.name || "Driver"}
//               >
//                 <View style={styles.driverMarker}>
//                   <Ionicons name="car" size={22} color="#fff" />
//                 </View>
//               </Marker>
//             )}

//             {destination && (
//               <Marker
//                 coordinate={{
//                   latitude: destination.latitude,
//                   longitude: destination.longitude,
//                 }}
//                 pinColor="green"
//                 title={destination.address}
//               />
//             )}
//           </MapView>
//         ) : (
//           <View
//             style={[
//               styles.mapStyle,
//               { alignItems: "center", justifyContent: "center" },
//             ]}
//           >
//             <Text>Loading map...</Text>
//           </View>
//         )}

//         <View style={styles.topSearch}>
//           <TouchableOpacity style={styles.locationBox} activeOpacity={0.9}>
//             <Ionicons name="search" size={20} color="#111" />
//             <Text style={styles.locationText}>Current Location</Text>
//             <Ionicons
//               name="location"
//               size={18}
//               color="#111"
//               style={{ marginLeft: "auto" }}
//             />
//           </TouchableOpacity>
//         </View>

//         {/* Zoom buttons */}
//         <View style={styles.zoomButtons}>
//           <TouchableOpacity style={styles.zoomBtn}>
//             <Text style={styles.zoomText}>+</Text>
//           </TouchableOpacity>
//           <TouchableOpacity style={[styles.zoomBtn, { marginTop: 8 }]}>
//             <Text style={styles.zoomText}>-</Text>
//           </TouchableOpacity>
//         </View>
//       </View>

//       {/* Bottom card / content */}
//       <View style={styles.bottomCard}>
//         <ScrollView
//           contentContainerStyle={{ padding: 16, flexGrow: 1 }}
//           showsVerticalScrollIndicator={false}
//           refreshControl={
//             <RefreshControl refreshing={refreshing} onRefresh={fetchRequests} />
//           }
//         >
//           {/* ride type buttons */}
//           <View style={styles.typeRow}>
//             <TouchableOpacity
//               activeOpacity={0.9}
//               style={[
//                 styles.typeBtn,
//                 selectedType === "local" && styles.typeBtnActive,
//               ]}
//               onPress={() => setSelectedType("local")}
//             >
//               <Ionicons
//                 name="car"
//                 size={24}
//                 color={selectedType === "local" ? "#111" : "#777"}
//               />
//               <Text
//                 style={[
//                   styles.typeLabel,
//                   selectedType === "local" && styles.typeLabelActive,
//                 ]}
//               >
//                 Local
//               </Text>
//             </TouchableOpacity>

//             <TouchableOpacity
//               activeOpacity={0.9}
//               style={[
//                 styles.typeBtn,
//                 selectedType === "outstation" && styles.typeBtnActive,
//               ]}
//               onPress={() => setSelectedType("outstation")}
//             >
//               <Ionicons
//                 name="car-sport"
//                 size={24}
//                 color={selectedType === "outstation" ? "#111" : "#777"}
//               />
//               <Text
//                 style={[
//                   styles.typeLabel,
//                   selectedType === "outstation" && styles.typeLabelActive,
//                 ]}
//               >
//                 Outstation
//               </Text>
//             </TouchableOpacity>
//           </View>

//           {/* Search input + suggestions */}
//           <View style={{ marginTop: 16 }}>
//             <View style={styles.searchBox}>
//               <Ionicons name="search" size={20} color="#333" />
//               <TextInput
//                 placeholder="Search for destination location"
//                 style={styles.searchInput}
//                 value={search}
//                 onChangeText={onChangeSearch}
//               />
//               {search.length > 0 && (
//                 <TouchableOpacity
//                   onPress={() => {
//                     setSearch("");
//                     setSuggestions([]);
//                     setDestination(null);
//                   }}
//                 >
//                   <Ionicons name="close-circle" size={18} color="#777" />
//                 </TouchableOpacity>
//               )}
//             </View>

//             {suggestions.length > 0 && (
//               <View style={styles.suggestionsBox}>
//                 {suggestions.slice(0, 6).map((s) => (
//                   <TouchableOpacity
//                     key={s.place_id}
//                     style={styles.suggestionItem}
//                     onPress={() => onSelectSuggestion(s)}
//                   >
//                     <Ionicons
//                       name="location-outline"
//                       size={18}
//                       color="#444"
//                       style={{ marginRight: 8 }}
//                     />
//                     <Text style={{ flex: 1 }}>{s.description}</Text>
//                   </TouchableOpacity>
//                 ))}
//               </View>
//             )}
//           </View>

//           {/* Promo card */}
//           <View style={styles.promoCard}>
//             <View style={{ flex: 1 }}>
//               <Text style={styles.promoTitle}>
//                 Invite your friends{"\n"}to join Thrifty Cab
//               </Text>
//               <View style={styles.refRow}>
//                 <View style={styles.refCodeBox}>
//                   <Text style={styles.refCode}>GHPJHY09818</Text>
//                 </View>
//               </View>
//             </View>
//             <View
//               style={{
//                 width: 88,
//                 height: 88,
//                 marginLeft: 12,
//                 backgroundColor: "#fff",
//                 borderRadius: 8,
//                 alignItems: "center",
//                 justifyContent: "center",
//               }}
//             >
//               <Ionicons name="people" size={44} color="#999" />
//             </View>
//           </View>

//           {/* Proceed button */}
//           <TouchableOpacity style={styles.proceedBtn} onPress={proceed}>
//             <Text style={styles.proceedText}>PROCEED</Text>
//           </TouchableOpacity>

//           {/* Incoming requests header */}
//           <Text style={styles.sectionTitle}>Incoming Requests (Latest 5)</Text>

//           {/* Render latest 5 requests inline so ScrollView handles scrolling */}
//           <View style={{ marginTop: 8 }}>
//             {latestFive.length === 0 ? (
//               <Text style={{ textAlign: "center", marginTop: 8 }}>
//                 No requests
//               </Text>
//             ) : (
//               latestFive.map((r) => renderRequest(r))
//             )}
//           </View>

//           {/* CTA: open full requests page */}
//           <TouchableOpacity
//             style={styles.viewAllBtn}
//             onPress={() => router.push("/driver/ride-requests")}
//           >
//             <Text style={styles.viewAllText}>View all requests</Text>
//           </TouchableOpacity>

//           <View style={{ height: 120 }} />
//         </ScrollView>

//         {/* small sticky online toggle */}
//         <View style={styles.availability}>
//           <Text style={{ marginRight: 8 }}>Go Online</Text>
//           <Switch value={available} onValueChange={toggleAvailable} />
//         </View>

//         {/* Floating button to open ride requests page (keeps original floating button too) */}
//         <TouchableOpacity
//           style={styles.requestsBtn}
//           onPress={() => router.push("/driver/ride-requests")}
//         >
//           <Ionicons name="list" size={20} color="#fff" />
//           <Text style={styles.requestsBtnText}>Requests</Text>
//         </TouchableOpacity>
//       </View>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   screen: {
//     flex: 1,
//     backgroundColor: "#f6f2ec",
//     marginTop: Platform.OS === "ios" ? 20 : 0,
//   },
//   mapContainer: {
//     height: 300,
//     backgroundColor: "#e9e5dd",
//     borderBottomLeftRadius: 16,
//     borderBottomRightRadius: 16,
//     overflow: "hidden",
//   },
//   mapStyle: { width: "100%", height: "100%" },
//   driverMarker: {
//     width: 44,
//     height: 44,
//     borderRadius: 22,
//     backgroundColor: "#111",
//     alignItems: "center",
//     justifyContent: "center",
//     borderWidth: 3,
//     borderColor: "#fff",
//   },
//   topSearch: {
//     position: "absolute",
//     top: 18,
//     left: 16,
//     right: 16,
//     alignItems: "center",
//   },
//   locationBox: {
//     width: "100%",
//     backgroundColor: "#fff",
//     padding: 12,
//     borderRadius: 8,
//     flexDirection: "row",
//     alignItems: "center",
//     elevation: 4,
//     shadowColor: "#000",
//     shadowOpacity: 0.08,
//     shadowRadius: 6,
//     shadowOffset: { width: 0, height: 2 },
//   },
//   locationText: { marginLeft: 12, fontSize: 16, color: "#111" },
//   zoomButtons: {
//     position: "absolute",
//     right: 12,
//     bottom: 12,
//     alignItems: "center",
//   },
//   zoomBtn: {
//     width: 44,
//     height: 44,
//     backgroundColor: "#fff",
//     borderRadius: 6,
//     alignItems: "center",
//     justifyContent: "center",
//     elevation: 3,
//   },
//   zoomText: { fontSize: 20, fontWeight: "700" },
//   bottomCard: {
//     flex: 1,
//     marginTop: -20,
//     backgroundColor: "#fff",
//     borderTopLeftRadius: 18,
//     borderTopRightRadius: 18,
//     flexDirection: "column",
//     shadowColor: "#000",
//     shadowOpacity: 0.06,
//     shadowRadius: 10,
//     paddingBottom: 16,
//   },
//   typeRow: { flexDirection: "row", justifyContent: "flex-start", gap: 12 },
//   typeBtn: {
//     width: 100,
//     height: 80,
//     borderRadius: 8,
//     backgroundColor: "#f5f5f5",
//     alignItems: "center",
//     justifyContent: "center",
//     marginRight: 12,
//     elevation: 1,
//   },
//   typeBtnActive: { backgroundColor: "#dfef45" },
//   typeLabel: { marginTop: 6, color: "#555" },
//   typeLabelActive: { color: "#111", fontWeight: "700" },
//   searchBox: {
//     marginTop: 8,
//     backgroundColor: "#f1f1f1",
//     padding: 12,
//     borderRadius: 8,
//     flexDirection: "row",
//     alignItems: "center",
//     elevation: 2,
//   },
//   searchInput: { marginLeft: 10, flex: 1 },
//   suggestionsBox: {
//     backgroundColor: "#fff",
//     borderRadius: 8,
//     marginTop: 8,
//     elevation: 3,
//     shadowColor: "#000",
//     shadowOpacity: 0.06,
//     shadowRadius: 6,
//     shadowOffset: { width: 0, height: 2 },
//   },
//   suggestionItem: {
//     paddingVertical: 12,
//     paddingHorizontal: 12,
//     borderBottomWidth: 1,
//     borderColor: "#f1f1f1",
//     flexDirection: "row",
//     alignItems: "center",
//   },
//   promoCard: {
//     marginTop: 18,
//     backgroundColor: "#fff",
//     borderRadius: 12,
//     padding: 14,
//     flexDirection: "row",
//     alignItems: "center",
//     elevation: 3,
//     shadowColor: "#000",
//     shadowOpacity: 0.05,
//     shadowRadius: 6,
//     shadowOffset: { width: 0, height: 2 },
//   },
//   promoTitle: { fontSize: 16, fontWeight: "700", marginBottom: 10 },
//   refRow: { flexDirection: "row", alignItems: "center" },
//   refCodeBox: {
//     backgroundColor: "#f3f3f3",
//     paddingVertical: 8,
//     paddingHorizontal: 14,
//     borderRadius: 8,
//   },
//   refCode: { fontWeight: "700" },
//   proceedBtn: {
//     marginTop: 16,
//     backgroundColor: "#000",
//     paddingVertical: 14,
//     borderRadius: 8,
//     alignItems: "center",
//   },
//   proceedText: { color: "#fff", fontWeight: "700" },
//   sectionTitle: { marginTop: 18, fontSize: 16, fontWeight: "700" },
//   availability: {
//     position: "absolute",
//     right: 18,
//     bottom: 18,
//     flexDirection: "row",
//     alignItems: "center",
//     backgroundColor: "#fff",
//     padding: 8,
//     borderRadius: 20,
//     elevation: 4,
//   },
//   viewAllBtn: {
//     marginTop: 14,
//     backgroundColor: "#2D85F0",
//     paddingVertical: 14,
//     borderRadius: 8,
//     alignItems: "center",
//     marginHorizontal: 0,
//   },
//   viewAllText: { color: "#fff", fontWeight: "800" },
//   requestsBtn: {
//     position: "absolute",
//     left: 18,
//     bottom: 18,
//     flexDirection: "row",
//     alignItems: "center",
//     backgroundColor: "#2D85F0",
//     paddingVertical: 10,
//     paddingHorizontal: 12,
//     borderRadius: 28,
//     elevation: 6,
//   },
//   requestsBtnText: {
//     color: "#fff",
//     marginLeft: 8,
//     fontWeight: "700",
//   },
// });

// app/driver/home.jsx

// app/driver/home.jsx
import { Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Dimensions,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import api from "../../src/api/client";
import useAuth from "../../src/hooks/useAuth";
import RideCard from "../components/RideCard";

const { width } = Dimensions.get("window");
const GOOGLE_API_KEY = "AIzaSyB-_U4BDGiHX951jIcfZg4fDzcMiEb0UEM";

/* -------- Helper: register for push + send to backend -------- */
async function registerAndSendPushToken(authToken) {
  if (!Device.isDevice) {
    console.warn("❌ Must run on physical device for push token.");
    return null;
  }

  try {
    // Ask notification permissions
    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== "granted") {
      console.warn("❌ Notification permission denied.");
      return null;
    }

    // Set Android channel
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "default",
        importance: Notifications.AndroidImportance.MAX,
      });
    }

    // Get Expo push token
    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      Constants?.easConfig?.projectId ??
      Constants?.manifest2?.extra?.eas?.projectId;
    const tokenResponse = await Notifications.getExpoPushTokenAsync({
      projectId,
    });
    const expoToken = tokenResponse?.data;
    console.log("✅ Expo push token obtained:", expoToken);

    // Send to backend
    const headers = authToken ? { Authorization: `Bearer ${authToken}` } : {};
    const payload = {
      fcm_token: expoToken,
      platform: Platform.OS,
      is_expo: true,
    };
    console.log("📤 Sending push token to backend:", payload);
    const res = await api.post("/driver/profile/update", payload, { headers });
    console.log("📥 Push token registered on backend:", res?.data ?? res);
    return expoToken;
  } catch (err) {
    console.error("❌ Failed to register/send push token:", err);
    return null;
  }
}

export default function Home() {
  const { user, signOut, token } = useAuth();
  const router = useRouter();

  const [requests, setRequests] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  // Map / location
  const [region, setRegion] = useState(null);
  const [driverCoords, setDriverCoords] = useState(null);
  const locationSubscription = useRef(null);
  const mapRef = useRef(null);

  // Places autocomplete
  const [suggestions, setSuggestions] = useState([]);
  const [search, setSearch] = useState("");
  const [destination, setDestination] = useState(null);
  const searchTimer = useRef(null);

  // 🚀 Register FCM/Expo token once auth token is available
  useEffect(() => {
    if (!token) return;
    (async () => {
      await registerAndSendPushToken(token);
    })();
  }, [token]);

  // Fetch ride requests
  useEffect(() => {
    if (!token) return;
    fetchRequests();
  }, [token]);

  const fetchRequests = async () => {
    setRefreshing(true);
    try {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await api.get("/driver/bookings/available", { headers });
      const list = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res)
          ? res
          : [];
      setRequests(list);
      console.log("fetchRequests → got", list?.length ?? 0, "rides");
    } catch (err) {
      console.error("fetchRequests error:", err?.response ?? err?.message);
      if ([401, 403].includes(err?.response?.status)) {
        Alert.alert("Session expired", "Please login again.");
        if (signOut) await signOut();
        else router.push("/login");
      }
    } finally {
      setRefreshing(false);
    }
  };

  // Location tracking
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") return;

        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setRegion({
          latitude: lat,
          longitude: lng,
          latitudeDelta: 0.012,
          longitudeDelta: 0.012,
        });
        setDriverCoords({ latitude: lat, longitude: lng });

        locationSubscription.current = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 5000,
            distanceInterval: 5,
          },
          (p) => {
            const { latitude, longitude } = p.coords;
            setDriverCoords({ latitude, longitude });
            if (mapRef.current) {
              mapRef.current.animateToRegion(
                {
                  latitude,
                  longitude,
                  latitudeDelta: region?.latitudeDelta ?? 0.012,
                  longitudeDelta: region?.longitudeDelta ?? 0.012,
                },
                300,
              );
            }
          },
        );
      } catch (err) {
        console.error("location error", err);
      }
    })();
    return () => {
      locationSubscription.current?.remove();
    };
  }, []);

  // Places autocomplete
  const fetchPlaceSuggestions = async (text) => {
    if (!text || !region || !GOOGLE_API_KEY) return setSuggestions([]);
    try {
      const locBias = `${region.latitude},${region.longitude}`;
      const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(
        text,
      )}&key=${GOOGLE_API_KEY}&location=${locBias}&radius=50000&components=country:in`;
      const res = await fetch(url);
      const data = await res.json();
      setSuggestions(data.status === "OK" ? data.predictions || [] : []);
    } catch {
      setSuggestions([]);
    }
  };

  const fetchPlaceDetails = async (placeId) => {
    if (!placeId || !GOOGLE_API_KEY) return null;
    try {
      const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&key=${GOOGLE_API_KEY}&fields=geometry,name,formatted_address`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.status === "OK") {
        const r = data.result;
        return {
          latitude: r.geometry.location.lat,
          longitude: r.geometry.location.lng,
          address: r.formatted_address || r.name,
        };
      }
      return null;
    } catch {
      return null;
    }
  };

  const onChangeSearch = (text) => {
    setSearch(text);
    setDestination(null);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => fetchPlaceSuggestions(text), 350);
  };

  const onSelectSuggestion = async (item) => {
    setSearch(item.description);
    setSuggestions([]);
    const details = await fetchPlaceDetails(item.place_id);
    if (details) setDestination(details);
  };

  const renderRequest = (item) => (
    <RideCard
      key={String(item.id)}
      ride={item}
      onPress={() =>
        router.push({
          pathname: "/driver/ride-details",
          params: { id: item.id },
        })
      }
    />
  );

  const latestFive = Array.isArray(requests) ? requests.slice(0, 5) : [];

  return (
    <View style={styles.screen}>
      {/* Map */}
      <View style={styles.mapContainer}>
        {region ? (
          <MapView
            ref={mapRef}
            provider={PROVIDER_GOOGLE}
            style={styles.mapStyle}
            initialRegion={region}
          >
            {driverCoords && (
              <Marker coordinate={driverCoords} title="You">
                <View style={styles.driverMarker}>
                  <Ionicons name="car" size={22} color="#fff" />
                </View>
              </Marker>
            )}
            {destination && (
              <Marker
                coordinate={{
                  latitude: destination.latitude,
                  longitude: destination.longitude,
                }}
                pinColor="green"
                title={destination.address}
              />
            )}
          </MapView>
        ) : (
          <Text>Loading map...</Text>
        )}
      </View>

      {/* Requests */}
      <View style={styles.bottomCard}>
        <ScrollView
          contentContainerStyle={{ padding: 20 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={fetchRequests} />
          }
        >
          <Text style={styles.sectionTitle}>Available Rides</Text>
          {latestFive.length === 0 ? (
            <Text>No rides yet</Text>
          ) : (
            latestFive.map((r) => renderRequest(r))
          )}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  mapContainer: { height: 500, backgroundColor: "#eee" },
  mapStyle: { width: "100%", height: "100%" },
  driverMarker: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#111",
    alignItems: "center",
    justifyContent: "center",
  },
  bottomCard: { flex: 1, backgroundColor: "#fff" },
  sectionTitle: { fontSize: 18, fontWeight: "700", marginBottom: 8 },
});
