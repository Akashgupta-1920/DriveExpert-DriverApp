// // app/(auth)/verify-otp.js
// import Constants from "expo-constants";
// import * as Device from "expo-device";
// import * as Notifications from "expo-notifications";
// import { useLocalSearchParams, useRouter } from "expo-router";
// import { useContext, useEffect, useState } from "react";
// import {
//   ActivityIndicator,
//   Alert,
//   Platform,
//   SafeAreaView,
//   StyleSheet,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   View,
// } from "react-native";

// import Colors from "../../constant/Colors";
// import { verifyOtp } from "../../src/api/auth";
// import { AuthContext } from "../../src/contexts/AuthContext";
// import api from "../../src/services/api"; // your axios client

// // Configure expo-notifications handler
// Notifications.setNotificationHandler({
//   handleNotification: async () => ({
//     shouldShowAlert: true,
//     shouldPlaySound: true,
//     shouldSetBadge: false,
//   }),
// });

// /**
//  * Get an Expo push token and send to backend with Authorization header.
//  * Returns { token, sentResult } where token is the push token string (or null)
//  * and sentResult is the response object from the backend or an error object.
//  */
// async function getAndSendPushToken(authToken) {
//   // Must run on real device for reliable tokens
//   if (!Device.isDevice) {
//     console.warn("❌ Push notifications require a physical device.");
//     return { token: null, sentResult: { error: "device_required" } };
//   }

//   try {
//     // Android channel
//     if (Platform.OS === "android") {
//       await Notifications.setNotificationChannelAsync("default", {
//         name: "default",
//         importance: Notifications.AndroidImportance.MAX,
//         vibrationPattern: [0, 250, 250, 250],
//         lightColor: "#FF231F7C",
//       });
//     }

//     // Permissions
//     const { status: existingStatus } =
//       await Notifications.getPermissionsAsync();
//     let finalStatus = existingStatus;
//     if (existingStatus !== "granted") {
//       const { status } = await Notifications.requestPermissionsAsync();
//       finalStatus = status;
//     }
//     if (finalStatus !== "granted") {
//       console.warn("Push notification permission not granted:", finalStatus);
//       return { token: null, sentResult: { error: "permission_denied" } };
//     }

//     // Project ID (EAS) for newer Expo; fallback tries a few places
//     const projectId =
//       Constants.manifest2?.extra?.eas?.projectId ||
//       Constants.expoConfig?.extra?.eas?.projectId ||
//       Constants.manifest?.extra?.eas?.projectId ||
//       null;

//     if (!projectId) {
//       console.warn(
//         "EAS projectId not found. Expo push token may still work in some envs."
//       );
//     }

//     const tokenResponse = await Notifications.getExpoPushTokenAsync({
//       projectId,
//     });
//     const expoToken = tokenResponse?.data ?? null;
//     console.log("✅ FCM/Expo Push Token:", expoToken);

//     if (!expoToken) {
//       return { token: null, sentResult: { error: "no_token_obtained" } };
//     }

//     // Send to backend with Authorization header
//     const headers = authToken ? { Authorization: `Bearer ${authToken}` } : {};
//     const payload = {
//       fcm_token: expoToken,
//       platform: Platform.OS,
//       is_expo: true,
//     };

//     try {
//       console.log("📤 Sending FCM token to backend:", payload);
//       const res = await api.post("/driver/profile/update", payload, {
//         headers,
//       });
//       console.log("📥 Push token registered on backend:", res?.data ?? res);
//       return {
//         token: expoToken,
//         sentResult: { ok: true, status: res.status, body: res.data },
//       };
//     } catch (err) {
//       console.warn("❗ Failed to send FCM token to backend:", {
//         status: err?.response?.status,
//         body: err?.response?.data,
//         message: err.message,
//       });
//       return {
//         token: expoToken,
//         sentResult: {
//           ok: false,
//           status: err?.response?.status,
//           body: err?.response?.data,
//           error: err,
//         },
//       };
//     }
//   } catch (e) {
//     console.error("Error getting push token:", e);
//     return { token: null, sentResult: { error: e } };
//   }
// }

// export default function VerifyOtp() {
//   const router = useRouter();
//   const params = useLocalSearchParams();
//   const phone = params?.phone;
//   const devOtp = params?.otp;

//   const [otp, setOtp] = useState(devOtp || "");
//   const [loading, setLoading] = useState(false);

//   const auth = useContext(AuthContext);
//   const signIn = auth?.signIn;

//   useEffect(() => {
//     if (devOtp) setOtp(String(devOtp));
//   }, [devOtp]);

//   const submit = async () => {
//     if (!otp || otp.trim().length < 3) {
//       Alert.alert("Invalid OTP", "Please enter a valid OTP.");
//       return;
//     }

//     setLoading(true);
//     try {
//       console.log("Verify OTP request payload:", { phone, otp });
//       const res = await verifyOtp({ phone, otp: String(otp) });
//       console.log("Verify OTP raw response:", res);

//       // Normalize various token keys
//       const token =
//         res?.token ??
//         res?.authToken ??
//         res?.access_token ??
//         res?.api_token ??
//         res?.data?.token ??
//         null;

//       const serverUser = res?.user ?? res?.data?.user ?? null;

//       if (token && typeof signIn === "function") {
//         console.log("✅ Got auth token from verify:", token);
//         // Call your app's signIn (should persist token & user)
//         await signIn(serverUser, token);
//       } else {
//         console.warn(
//           "⚠️ No auth token returned by verify-otp API. Response:",
//           res
//         );
//       }

//       // Now: register push token and send to backend using the token we just got
//       // Use the token variable (if available) so backend receives Authorization header.
//       // If token is null, still attempt registration with no auth (server may accept)
//       const { token: pushToken, sentResult } = await getAndSendPushToken(token);

//       console.log("registerAndSendPushToken result:", {
//         pushToken,
//         sentResult,
//       });

//       // Continue to home regardless (you can conditionally block if registration must succeed)
//       router.replace("/driver/home");
//     } catch (err) {
//       console.error(
//         "verifyOtp error:",
//         err?.response?.data ?? err?.message ?? err
//       );
//       const serverMessage = err?.response?.data?.message || err?.message;
//       Alert.alert(
//         "Verification failed",
//         serverMessage || "Network error. Please try again."
//       );
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <SafeAreaView style={styles.safe}>
//       <View style={styles.container}>
//         <Text style={styles.title}>Verify OTP</Text>
//         <Text style={styles.sub}>{phone ? `OTP sent to ${phone}` : ""}</Text>

//         <TextInput
//           style={styles.input}
//           placeholder="Enter OTP"
//           placeholderTextColor="#c7c7cc"
//           keyboardType="numeric"
//           value={otp}
//           onChangeText={setOtp}
//           maxLength={6}
//         />

//         <TouchableOpacity
//           style={[styles.button, { backgroundColor: Colors.PRIME }]}
//           onPress={submit}
//           disabled={loading}
//         >
//           {loading ? (
//             <ActivityIndicator color="#fff" />
//           ) : (
//             <Text style={styles.buttonText}>Verify & Sign In</Text>
//           )}
//         </TouchableOpacity>

//         <TouchableOpacity
//           onPress={() => router.push("/(auth)/login")}
//           style={{ marginTop: 16 }}
//         >
//           <Text style={{ color: Colors.PRIME }}>Change number</Text>
//         </TouchableOpacity>
//       </View>
//     </SafeAreaView>
//   );
// }

// const styles = StyleSheet.create({
//   safe: { flex: 1, backgroundColor: "#fff" },
//   container: { padding: 20, marginTop: 80 },
//   title: { fontSize: 22, fontWeight: "700", marginBottom: 8 },
//   sub: { color: "#666", marginBottom: 20 },
//   input: {
//     height: 50,
//     paddingHorizontal: 12,
//     borderRadius: 8,
//     backgroundColor: "#f6f6f8",
//     fontSize: 18,
//     marginBottom: 16,
//   },
//   button: {
//     height: 50,
//     borderRadius: 10,
//     justifyContent: "center",
//     alignItems: "center",
//   },
//   buttonText: { color: "#fff", fontWeight: "700" },
// });

// // app/(auth)/verify-otp.js
// import * as Device from "expo-device";
// import * as Notifications from "expo-notifications";
// import { useLocalSearchParams, useRouter } from "expo-router";
// import { useContext, useEffect, useState } from "react";
// import {
//   ActivityIndicator,
//   Alert,
//   SafeAreaView,
//   StyleSheet,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   View,
// } from "react-native";

// import Colors from "../../constant/Colors";
// import { verifyOtp } from "../../src/api/auth";
// import { AuthContext } from "../../src/contexts/AuthContext";

// // centralized push utility (prefers RNFirebase, falls back to expo-notifications)
// import { registerAndSendPushToken } from "../../src/utils/pushToken";

// // Configure expo-notifications handler
// Notifications.setNotificationHandler({
//   handleNotification: async () => ({
//     shouldShowAlert: true,
//     shouldPlaySound: true,
//     shouldSetBadge: false,
//   }),
// });

// export default function VerifyOtp() {
//   const router = useRouter();
//   const params = useLocalSearchParams();
//   const phone = params?.phone;
//   const devOtp = params?.otp;

//   const [otp, setOtp] = useState(devOtp || "");
//   const [loading, setLoading] = useState(false);

//   const auth = useContext(AuthContext);
//   const signIn = auth?.signIn;

//   useEffect(() => {
//     if (devOtp) setOtp(String(devOtp));
//   }, [devOtp]);

//   const submit = async () => {
//     if (!otp || otp.trim().length < 3) {
//       Alert.alert("Invalid OTP", "Please enter a valid OTP.");
//       return;
//     }

//     setLoading(true);
//     try {
//       console.log("Verify OTP: preparing to verify", { phone, otp });

//       // === 1) Obtain push token BEFORE calling verifyOtp so backend receives it ===
//       let pushToken = null;
//       let pushRes = null;

//       // Try to get a real token (this will return device_required on simulators)
//       try {
//         pushRes = await registerAndSendPushToken(null); // pass null because user not authenticated yet
//         console.log("📱 registerAndSendPushToken result:", pushRes);
//         pushToken = pushRes?.token ?? null;
//       } catch (e) {
//         console.warn("registerAndSendPushToken threw:", e);
//         pushToken = null;
//       }

//       // If running in emulator / Expo Go where Device.isDevice === false, pushToken will be null.
//       // For development only (when __DEV__ is true) we can inject a dev placeholder token so backend receives something.
//       if (!pushToken) {
//         if (!Device.isDevice) {
//           console.warn(
//             "❗ Device.isDevice === false — running in emulator / Expo Go; no real push token available."
//           );
//           if (__DEV__) {
//             // dev-only placeholder token (unique-ish per run)
//             const devPlaceholder = `SIMULATOR_PUSH_TOKEN_${Math.random()
//               .toString(36)
//               .slice(2, 10)}`;
//             pushToken = devPlaceholder;
//             console.log(
//               "🔧 Using dev placeholder push token (EMULATOR, __DEV__):",
//               pushToken
//             );
//           } else {
//             console.warn(
//               "Running in non-dev emulator without push token. Build/run on a physical device to obtain real token."
//             );
//           }
//         } else {
//           // Device.isDevice true but pushToken still null -> permission denied or other error
//           console.warn(
//             "Device is physical but pushToken not obtained. Check notification permissions or EAS project config."
//           );
//         }
//       } else {
//         console.log("✅ Push token obtained (before verify):", pushToken);
//       }

//       // If backend absolutely requires fcm_token, include it. If it's null and not allowed, we can block here.
//       if (!pushToken) {
//         // backend requires token; stop and inform the user / developer
//         // You can change this to proceed (but server will reject). Choosing to block here prevents 422 response.
//         Alert.alert(
//           "Notification permission required",
//           "We couldn't obtain a push token. Please run the app on a physical device and grant notification permission, then try again."
//         );
//         setLoading(false);
//         return;
//       }

//       // === 2) Call verifyOtp and include fcm_token in payload (backend requires this) ===
//       const verifyPayload = {
//         phone,
//         otp: String(otp),
//         fcm_token: pushToken,
//       };

//       console.log("🚀 Sending verifyOtp payload:", verifyPayload);
//       const res = await verifyOtp(verifyPayload);
//       console.log("Verify OTP response:", res);

//       // Normalize token keys returned by your server
//       const token =
//         res?.token ??
//         res?.authToken ??
//         res?.access_token ??
//         res?.api_token ??
//         res?.data?.token ??
//         null;

//       const serverUser = res?.user ?? res?.data?.user ?? null;

//       if (token && typeof signIn === "function") {
//         console.log("✅ Got auth token from verify:", token);
//         // Call your app's signIn (should persist token & user)
//         await signIn(serverUser, token);
//       } else {
//         console.warn(
//           "⚠️ No auth token returned by verify-otp API. Response:",
//           res
//         );
//       }

//       // === 3) Re-send / ensure push token is associated to user on backend (with auth) ===
//       try {
//         const pushResAfter = await registerAndSendPushToken(token ?? null);
//         console.log("📤 Push send after sign-in result:", pushResAfter);
//       } catch (e) {
//         console.warn("Failed to register/send push token after sign-in:", e);
//       }

//       // Navigate to home
//       router.replace("/driver/home");
//     } catch (err) {
//       console.error(
//         "verifyOtp error:",
//         err?.response?.data ?? err?.message ?? err
//       );
//       const serverMessage = err?.response?.data?.message || err?.message;
//       Alert.alert(
//         "Verification failed",
//         serverMessage || "Network error. Please try again."
//       );
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <SafeAreaView style={styles.safe}>
//       <View style={styles.container}>
//         <Text style={styles.title}>Verify OTP</Text>
//         <Text style={styles.sub}>{phone ? `OTP sent to ${phone}` : ""}</Text>

//         <TextInput
//           style={styles.input}
//           placeholder="Enter OTP"
//           placeholderTextColor="#c7c7cc"
//           keyboardType="numeric"
//           value={otp}
//           onChangeText={setOtp}
//           maxLength={6}
//         />

//         <TouchableOpacity
//           style={[styles.button, { backgroundColor: Colors.PRIME }]}
//           onPress={submit}
//           disabled={loading}
//         >
//           {loading ? (
//             <ActivityIndicator color="#fff" />
//           ) : (
//             <Text style={styles.buttonText}>Verify & Sign In</Text>
//           )}
//         </TouchableOpacity>

//         <TouchableOpacity
//           onPress={() => router.push("/(auth)/login")}
//           style={{ marginTop: 16 }}
//         >
//           <Text style={{ color: Colors.PRIME }}>Change number</Text>
//         </TouchableOpacity>
//       </View>
//     </SafeAreaView>
//   );
// }

// const styles = StyleSheet.create({
//   safe: { flex: 1, backgroundColor: "#fff" },
//   container: { padding: 20, marginTop: 80 },
//   title: { fontSize: 22, fontWeight: "700", marginBottom: 8 },
//   sub: { color: "#666", marginBottom: 20 },
//   input: {
//     height: 50,
//     paddingHorizontal: 12,
//     borderRadius: 8,
//     backgroundColor: "#f6f6f8",
//     fontSize: 18,
//     marginBottom: 16,
//   },
//   button: {
//     height: 50,
//     borderRadius: 10,
//     justifyContent: "center",
//     alignItems: "center",
//   },
//   buttonText: { color: "#fff", fontWeight: "700" },
// });

import { useLocalSearchParams, useRouter } from "expo-router";
import { useContext, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Colors from "../../constant/Colors";
import { AuthContext } from "../../src/contexts/AuthContext";

export default function VerifyOtp() {
  const router = useRouter();
  const params = useLocalSearchParams();

  // Retrieve params passed from Login.jsx
  const phone = params?.phone;
  const expectedOtp = params?.otp || "1234"; // Default to 1234 if none passed

  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);

  const auth = useContext(AuthContext);
  const signIn = auth?.signIn;

  // Auto-fill OTP if it was passed in params (convenient for testing)
  useEffect(() => {
    if (params?.otp) {
      setOtp(String(params.otp));
    }
  }, [params?.otp]);

  const handleVerify = async () => {
    if (!otp || otp.trim().length < 4) {
      Alert.alert("Invalid OTP", "Please enter a 4-digit OTP.");
      return;
    }

    setLoading(true);

    // Simulate a short delay for UI feel
    setTimeout(async () => {
      setLoading(false);

      // Check if entered OTP matches our "mock" expected OTP
      if (otp === expectedOtp) {
        // If your AuthContext exists, we trigger a fake sign-in
        if (typeof signIn === "function") {
          await signIn({ name: "Test User", phone }, "mock_token_123");
        }

        // Move to the Home/App section
        router.replace("/driver/home");
      } else {
        Alert.alert("Error", "The OTP you entered is incorrect. Try 1234.");
      }
    }, 800);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.title}>Verify OTP</Text>
        <Text style={styles.sub}>
          {phone ? `OTP sent to ${phone}` : "Enter the verification code"}
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Enter OTP (Try 1234)"
          placeholderTextColor="#94a3b8"
          keyboardType="numeric"
          value={otp}
          onChangeText={setOtp}
          maxLength={6}
        />

        <TouchableOpacity
          style={[
            styles.button,
            { backgroundColor: Colors.PRIME, opacity: loading ? 0.7 : 1 },
          ]}
          onPress={handleVerify}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Verify & Sign in</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Text style={{ color: Colors.PRIME, fontWeight: "600" }}>
            Change phone number
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#fff",
  },
  container: {
    padding: 24,
    marginTop: 60,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#1e293b",
    marginBottom: 8,
  },
  sub: {
    fontSize: 16,
    color: "#64748b",
    marginBottom: 32,
  },
  input: {
    height: 55,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    fontSize: 20,
    fontWeight: "600",
    color: "#1e293b",
    marginBottom: 24,
    textAlign: "center",
    letterSpacing: 8,
  },
  button: {
    height: 55,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  backButton: {
    marginTop: 24,
    alignItems: "center",
  },
});
