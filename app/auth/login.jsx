// // Login.js (final update)
// import AsyncStorage from "@react-native-async-storage/async-storage";
// import Constants from "expo-constants";
// import * as Device from "expo-device";
// import { useRouter } from "expo-router";
// import { useState } from "react";
// import {
//   Alert,
//   Image,
//   KeyboardAvoidingView,
//   Platform,
//   SafeAreaView,
//   StyleSheet,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   View,
// } from "react-native";
// import Colors from "../../constant/Colors";
// import { sendOtp } from "../../src/api/auth";
// import { setAuthToken } from "../../src/api/client";
// import api from "../../src/services/api";

// /* ------------------ Config / keys ------------------ */
// const PERSIST_KEY = "authToken"; // canonical key we use to store the auth token

// /* ------------------ Storage helpers ------------------ */
// const getStoredAuthToken = async () => {
//   const candidateKeys = [
//     PERSIST_KEY,
//     "token",
//     "accessToken",
//     "apiToken",
//     "token_v1",
//   ];
//   try {
//     for (const k of candidateKeys) {
//       const v = await AsyncStorage.getItem(k);
//       if (v) {
//         console.log(`Found stored auth token under key "${k}"`);
//         return v;
//       }
//     }
//   } catch (e) {
//     console.warn("Error reading stored auth token:", e);
//   }
//   return null;
// };

// const dumpStoredForDebug = async () => {
//   try {
//     const keys = [
//       PERSIST_KEY,
//       "token",
//       "accessToken",
//       "apiToken",
//       "token_v1",
//       "user",
//     ];
//     for (const k of keys) {
//       const v = await AsyncStorage.getItem(k);
//       console.log("DEBUG stored", k, "=", v);
//     }
//   } catch (e) {
//     console.warn("Error dumping stored keys:", e);
//   }
// };

// /* ------------------ Backend send helper ------------------ */
// const sendTokenToBackend = async (
//   fcmToken,
//   isExpo,
//   authToken,
//   tryWithoutAuthOn401 = true
// ) => {
//   if (!fcmToken) {
//     return { ok: false, error: "no_token_obtained" };
//   }

//   const payload = {
//     fcm_token: fcmToken,
//     platform: Platform.OS,
//     is_expo: Boolean(isExpo),
//   };

//   if (authToken) {
//     try {
//       console.log("📤 [API →] POST /driver/profile/update (with auth)", {
//         payload,
//         Authorization: `Bearer ${String(authToken).slice(0, 10)}...`,
//       });
//       const res = await api.post("/driver/profile/update", payload, {
//         headers: { Authorization: `Bearer ${authToken}` },
//       });
//       console.log(
//         "📥 [API ←] /driver/profile/update success (with auth):",
//         res?.data ?? res
//       );
//       return { ok: true, status: res?.status ?? 200, body: res?.data ?? res };
//     } catch (err) {
//       const status = err?.response?.status;
//       const body = err?.response?.data;
//       console.warn("❗ Failed to send FCM token to backend (with auth):", {
//         status,
//         body,
//       });
//       if (status === 401 && tryWithoutAuthOn401) {
//         console.warn(
//           "401 received — retrying send WITHOUT auth (for debugging)."
//         );
//         // fallthrough to try without auth
//       } else {
//         return { ok: false, status, body, error: err };
//       }
//     }
//   }

//   try {
//     console.log(
//       "📤 [API →] POST /driver/profile/update (without auth)",
//       payload
//     );
//     const res = await api.post("/driver/profile/update", payload);
//     console.log(
//       "📥 [API ←] /driver/profile/update success (without auth):",
//       res?.data ?? res
//     );
//     return {
//       ok: true,
//       status: res?.status ?? 200,
//       body: res?.data ?? res,
//       unauthenticated: true,
//     };
//   } catch (err) {
//     const status = err?.response?.status;
//     const body = err?.response?.data;
//     console.warn("❗ Failed to send FCM token to backend (without auth):", {
//       status,
//       body,
//     });
//     return { ok: false, status, body, error: err };
//   }
// };

// /* ------------------ Push registration (FCM or Expo) ------------------ */
// /**
//  * Returns { token, type } on success (type = 'fcm' or 'expo'),
//  * or null on failure.
//  *
//  * It will also attempt to send the token to backend using sendTokenToBackend
//  * — first with authToken (if provided), otherwise without.
//  */
// const registerForPushNotificationsAndSend = async (authToken = null) => {
//   if (!Device.isDevice) {
//     console.warn(
//       "❌ Push notifications require a physical device. Running on emulator may not return a valid token."
//     );
//     return { token: null, sendResult: { ok: false, error: "device_required" } };
//   }

//   // 1) Try react-native-firebase messaging for raw FCM token (preferred on bare apps)
//   try {
//     const messagingModule = require("@react-native-firebase/messaging");
//     const messaging = messagingModule?.default || messagingModule;
//     if (messaging) {
//       const fcmToken = await messaging().getToken();
//       if (fcmToken) {
//         console.log("✅ Raw FCM token obtained:", fcmToken);
//         const sendResult = await sendTokenToBackend(fcmToken, false, authToken);
//         return { token: fcmToken, type: "fcm", sendResult };
//       }
//       console.log("react-native-firebase/messaging returned no token.");
//     } else {
//       console.log(
//         "react-native-firebase/messaging module not installed or unavailable."
//       );
//     }
//   } catch (e) {
//     console.log(
//       "react-native-firebase/messaging not available / failed:",
//       e?.message || e
//     );
//   }

//   // 2) Fallback to Expo push token
//   try {
//     const Notifications = require("expo-notifications");
//     // Ensure you've requested permission earlier; we'll request here if needed.
//     const { status: existingStatus } =
//       await Notifications.getPermissionsAsync();
//     let finalStatus = existingStatus;
//     if (existingStatus !== "granted") {
//       const { status } = await Notifications.requestPermissionsAsync();
//       finalStatus = status;
//     }
//     if (finalStatus !== "granted") {
//       console.warn("❌ Notifications permission not granted:", finalStatus);
//       return {
//         token: null,
//         sendResult: { ok: false, error: "permission_denied" },
//       };
//     }

//     if (Platform.OS === "android") {
//       await Notifications.setNotificationChannelAsync("default", {
//         name: "default",
//         importance: Notifications.AndroidImportance.MAX,
//         vibrationPattern: [0, 250, 250, 250],
//         lightColor: "#FF231F7C",
//       });
//     }

//     const projectId = Constants.manifest2?.extra?.eas?.projectId;
//     const tokenResponse = await Notifications.getExpoPushTokenAsync({
//       projectId,
//     });
//     const expoToken = tokenResponse?.data;
//     if (!expoToken) {
//       console.warn("Expo push token call returned no token.");
//       return { token: null, sendResult: { ok: false, error: "expo_no_token" } };
//     }

//     console.log("✅ Expo push token obtained:", expoToken);
//     const sendResult = await sendTokenToBackend(expoToken, true, authToken);
//     return { token: expoToken, type: "expo", sendResult };
//   } catch (e) {
//     console.warn("❌ Failed to get/send Expo push token:", e?.message || e);
//     return { token: null, sendResult: { ok: false, error: e?.message || e } };
//   }
// };

// /* ------------------ UI + OTP flow ------------------ */

// export default function Login() {
//   const router = useRouter();
//   const [countryCode, setCountryCode] = useState("+91");
//   const [countryFlag, setCountryFlag] = useState("🇮🇳");
//   const [phone, setPhone] = useState("");
//   const [loading, setLoading] = useState(false);

//   const requestOtp = async () => {
//     const trimmed = phone.trim();
//     if (!trimmed || trimmed.length < 6) {
//       Alert.alert("Invalid number", "Please enter a valid phone number.");
//       return;
//     }
//     const fullPhone = `${countryCode}${trimmed.replace(/\D/g, "")}`;

//     setLoading(true);
//     try {
//       const res = await sendOtp({ phone: fullPhone });
//       console.log("sendOtp response:", res);

//       // If backend returns an auth token right away (some APIs do), persist it.
//       const token =
//         res.token ?? res.api_token ?? res.access_token ?? res.authToken ?? null;
//       const user = res.user ?? res.data?.user ?? res.user_data ?? null;

//       if (token) {
//         // persist token via helper AND explicitly store it under PERSIST_KEY so our push logic finds it
//         await setAuthToken(String(token), { persist: true }).catch((e) =>
//           console.warn("setAuthToken failed:", e)
//         );
//         await AsyncStorage.setItem(PERSIST_KEY, String(token));
//         console.log("Saved auth token to AsyncStorage under key", PERSIST_KEY);

//         if (user) await AsyncStorage.setItem("user", JSON.stringify(user));

//         // Register device for push notifications and send token to backend (with auth)
//         const result = await registerForPushNotificationsAndSend(String(token));
//         console.log(
//           "Push registration result after sendOtp (token present):",
//           result
//         );

//         router.replace({ pathname: "(nav)/home" });
//         setLoading(false);
//         return;
//       }

//       // No token returned at sendOtp step: still attempt to obtain push token and send it
//       // using any stored auth token if available (useful if user had previous session).
//       const stored = await getStoredAuthToken();
//       console.log(
//         "Auth token available in storage (for send attempt):",
//         stored ?? "none"
//       );

//       // Try to get & send push token now as well — will try with stored auth, and if server
//       // rejects will retry without auth (useful for debugging).
//       const pushAttempt = await registerForPushNotificationsAndSend(stored);
//       console.log(
//         "Push registration result after sendOtp (no token):",
//         pushAttempt
//       );

//       // Show OTP to devs in development mode (for debug)
//       const otpParam = res?.otp ? String(res.otp) : undefined;
//       if (__DEV__ && otpParam) {
//         Alert.alert(
//           "Development OTP (auto-show)",
//           `OTP for ${fullPhone} is: ${otpParam}`,
//           [{ text: "OK" }]
//         );
//       }

//       // Move to verify screen where final token comes back
//       router.push({
//         pathname: "/auth/verify-otp",
//         params: { phone: fullPhone, otp: otpParam },
//       });
//     } catch (err) {
//       console.error(
//         "requestOtp error:",
//         err?.response?.data || err?.message || err
//       );
//       const serverMessage = err?.response?.data?.message;
//       const networkMessage =
//         err?.message === "Network Error"
//           ? "Network Error: check connectivity"
//           : null;
//       Alert.alert(
//         "OTP not sent",
//         serverMessage ||
//           networkMessage ||
//           "We couldn't send the OTP. Please try again."
//       );
//     } finally {
//       setLoading(false);
//     }
//   };

//   const cycleCountry = () => {
//     const list = [{ code: "+91", flag: "🇮🇳" }];
//     const curIndex = list.findIndex((c) => c.code === countryCode);
//     const next = list[(curIndex + 1) % list.length];
//     setCountryCode(next.code);
//     setCountryFlag(next.flag);
//   };

//   return (
//     <SafeAreaView style={styles.safe}>
//       <KeyboardAvoidingView
//         behavior={Platform.OS === "ios" ? "padding" : "height"}
//         style={{ flex: 1 }}
//       >
//         <View style={[styles.top, { backgroundColor: Colors.PRIME }]}>
//           <Image
//             source={require("../../assets/images/image.png")}
//             style={styles.logoImage}
//             resizeMode="contain"
//           />
//         </View>

//         <View style={styles.bottom}>
//           <Text style={[styles.title, { color: Colors.TEXT }]}>
//             Let’s get something
//           </Text>
//           <Text style={[styles.subtitle, { color: Colors.MUTED }]}>
//             Good to see you back
//           </Text>

//           <Text style={[styles.label, { color: Colors.MUTED }]}>
//             Phone Number
//           </Text>
//           <View style={styles.phoneRow}>
//             <TouchableOpacity
//               style={styles.countryBtn}
//               activeOpacity={0.8}
//               onPress={cycleCountry}
//             >
//               <Text style={styles.countryFlag}>{countryFlag}</Text>
//               <Text style={styles.countryCode}>{countryCode}</Text>
//             </TouchableOpacity>

//             <TextInput
//               style={styles.phoneInput}
//               placeholder="Enter phone number"
//               placeholderTextColor="#c7c7cc"
//               keyboardType="phone-pad"
//               value={phone}
//               onChangeText={setPhone}
//               maxLength={18}
//             />
//           </View>

//           <TouchableOpacity
//             style={[styles.cta, { backgroundColor: Colors.PRIME }]}
//             onPress={requestOtp}
//             disabled={loading}
//           >
//             <Text style={[styles.ctaText, { color: Colors.WHITE }]}>
//               {loading ? "Requesting…" : "Request OTP"}
//             </Text>
//           </TouchableOpacity>

//           <View style={styles.footerRow}>
//             <Text style={{ color: Colors.MUTED, fontSize: 12 }}>
//               By continuing you may receive an OTP for verification.
//             </Text>
//           </View>

//           <View style={styles.footerRow}>
//             <Text style={{ color: Colors.MUTED, fontSize: 12 }}>
//               Don’t have an account?{" "}
//               <Text
//                 style={{ color: Colors.PRIME, fontWeight: "700" }}
//                 onPress={() => router.push("/auth/register")}
//               >
//                 Sign Up
//               </Text>
//             </Text>
//           </View>
//         </View>
//       </KeyboardAvoidingView>
//     </SafeAreaView>
//   );
// }

// /* ------------------ Styles ------------------ */
// const styles = StyleSheet.create({
//   safe: { flex: 1, backgroundColor: "#fff" },
//   top: {
//     flex: 1,
//     justifyContent: "center",
//     alignItems: "center",
//     paddingTop: 40,
//   },
//   logoImage: { width: 320, height: 320, marginBottom: 10 },
//   bottom: {
//     flex: 1,
//     backgroundColor: "#fff",
//     borderTopLeftRadius: 30,
//     borderTopRightRadius: 30,
//     padding: 24,
//     marginTop: -20,
//   },
//   title: { fontSize: 22, fontWeight: "700" },
//   subtitle: { fontSize: 14, marginTop: 6 },
//   label: { marginTop: 20, fontSize: 13, fontWeight: "600" },
//   phoneRow: { flexDirection: "row", marginTop: 8, alignItems: "center" },
//   countryBtn: {
//     flexDirection: "row",
//     alignItems: "center",
//     paddingHorizontal: 12,
//     paddingVertical: 10,
//     borderRadius: 10,
//     borderWidth: 1,
//     borderColor: "#eee",
//     backgroundColor: "#fafafa",
//     marginRight: 10,
//     minWidth: 100,
//   },
//   countryFlag: { fontSize: 18, marginRight: 8 },
//   countryCode: { fontSize: 14, fontWeight: "600" },
//   phoneInput: {
//     flex: 1,
//     paddingVertical: 10,
//     paddingHorizontal: 12,
//     borderRadius: 10,
//     backgroundColor: "#f6f6f8",
//     fontSize: 16,
//   },
//   cta: {
//     marginTop: 24,
//     paddingVertical: 14,
//     borderRadius: 12,
//     alignItems: "center",
//   },
//   ctaText: { fontSize: 16, fontWeight: "800" },
//   footerRow: { marginTop: 16, alignItems: "center" },
// });

// // Login.js (final update) - integrated with src/utils/pushToken.js

// // // <-- IMPORT the push util
// // import {
// //   getStoredAuthToken,
// //   registerAndSendPushToken,
// // } from "../../src/utils/pushToken";

// // /* ------------------ Config / keys ------------------ */
// // const PERSIST_KEY = "authToken"; // canonical key we use to store the auth token

// // /* ------------------ Storage helpers (omitted for brevity) ------------------ */

// // /* ------------------ UI + OTP flow ------------------ */

// // export default function Login() {
// //   const router = useRouter();
// //   const [countryCode, setCountryCode] = useState("+91");
// //   const [countryFlag, setCountryFlag] = useState("🇮🇳");
// //   const [phone, setPhone] = useState("");
// //   const [loading, setLoading] = useState(false);

// //   const requestOtp = async () => {
// //     const trimmed = phone.trim();
// //     if (!trimmed || trimmed.length < 6) {
// //       Alert.alert("Invalid number", "Please enter a valid phone number.");
// //       return;
// //     }
// //     const fullPhone = `${countryCode}${trimmed.replace(/\D/g, "")}`;

// //     setLoading(true);
// //     try {
// //       // API call attempt
// //       const res = await sendOtp({ phone: fullPhone });
// //       console.log("sendOtp response:", res);

// //       // Handle token/auto-login if backend sends one immediately
// //       const token =
// //         res.token ?? res.api_token ?? res.access_token ?? res.authToken ?? null;
// //       const user = res.user ?? res.data?.user ?? res.user_data ?? null;

// //       if (token) {
// //         // ... (Logic for token persistence and push notification registration) ...
// //         await setAuthToken(String(token), { persist: true }).catch((e) =>
// //           console.warn("setAuthToken failed:", e)
// //         );
// //         await AsyncStorage.setItem(PERSIST_KEY, String(token));

// //         if (user) await AsyncStorage.setItem("user", JSON.stringify(user));

// //         try {
// //           const result = await registerAndSendPushToken(String(token));
// //           console.log(
// //             "Push registration result after sendOtp (token present):",
// //             result
// //           );
// //         } catch (e) {
// //           console.warn("registerAndSendPushToken failed after sendOtp:", e);
// //         }

// //         router.replace({ pathname: "(nav)/home" });
// //         setLoading(false);
// //         return;
// //       }

// //       // Handle push token registration attempt if a previous token exists
// //       const stored = await getStoredAuthToken();
// //       if (stored) {
// //         try {
// //           const pushAttempt = await registerAndSendPushToken(stored);
// //           console.log(
// //             "Push registration result after sendOtp (no token):",
// //             pushAttempt
// //           );
// //         } catch (e) {
// //           console.warn("registerAndSendPushToken failed (no token case):", e);
// //         }
// //       }

// //       // 💡 THIS IS WHERE THE OTP IS CAPTURED
// //       const otpParam = res?.otp ? String(res.otp) : undefined;

// //       // 💡 THIS IS THE DEBUG ALERT THAT WILL APPEAR IF CONNECTION IS SUCCESSFUL
// //       if (__DEV__ && otpParam) {
// //         Alert.alert(
// //           "Development OTP (auto-show)",
// //           `OTP for ${fullPhone} is: ${otpParam}`,
// //           [{ text: "OK" }]
// //         );
// //       }

// //       // Move to verify screen and pass the OTP for auto-fill
// //       router.push({
// //         pathname: "/auth/verify-otp",
// //         params: { phone: fullPhone, otp: otpParam },
// //       });
// //     } catch (err) {
// //       // Error handling is correct for catching the Network Error
// //       console.error(
// //         "requestOtp error:",
// //         err?.response?.data || err?.message || err
// //       );
// //       const serverMessage = err?.response?.data?.message;
// //       const networkMessage =
// //         err?.message === "Network Error"
// //           ? "Network Error: check connectivity"
// //           : null;
// //       Alert.alert(
// //         "OTP not sent",
// //         serverMessage ||
// //           networkMessage ||
// //           "We couldn't send the OTP. Please try again."
// //       );
// //     } finally {
// //       setLoading(false);
// //     }
// //   };

// //   const cycleCountry = () => {
// //     const list = [{ code: "+91", flag: "🇮🇳" }];
// //     const curIndex = list.findIndex((c) => c.code === countryCode);
// //     const next = list[(curIndex + 1) % list.length];
// //     setCountryCode(next.code);
// //     setCountryFlag(next.flag);
// //   };

// //   return (
// //     <SafeAreaView style={styles.safe}>
// //       <KeyboardAvoidingView
// //         behavior={Platform.OS === "ios" ? "padding" : "height"}
// //         style={{ flex: 1 }}
// //       >
// //         <View style={[styles.top, { backgroundColor: Colors.PRIME }]}>
// //           <Image
// //             source={require("../../assets/images/image.png")}
// //             style={styles.logoImage}
// //             resizeMode="contain"
// //           />
// //         </View>

// //         <View style={styles.bottom}>
// //           <Text style={[styles.title, { color: Colors.TEXT }]}>
// //             Let’s get something
// //           </Text>
// //           <Text style={[styles.subtitle, { color: Colors.MUTED }]}>
// //             Good to see you back
// //           </Text>

// //           <Text style={[styles.label, { color: Colors.MUTED }]}>
// //             Phone Number
// //           </Text>
// //           <View style={styles.phoneRow}>
// //             <TouchableOpacity
// //               style={styles.countryBtn}
// //               activeOpacity={0.8}
// //               onPress={cycleCountry}
// //             >
// //               <Text style={styles.countryFlag}>{countryFlag}</Text>
// //               <Text style={styles.countryCode}>{countryCode}</Text>
// //             </TouchableOpacity>

// //             <TextInput
// //               style={styles.phoneInput}
// //               placeholder="Enter phone number"
// //               placeholderTextColor="#c7c7cc"
// //               keyboardType="phone-pad"
// //               value={phone}
// //               onChangeText={setPhone}
// //               maxLength={18}
// //             />
// //           </View>

// //           <TouchableOpacity
// //             style={[styles.cta, { backgroundColor: Colors.PRIME }]}
// //             onPress={requestOtp}
// //             disabled={loading}
// //           >
// //             <Text style={[styles.ctaText, { color: Colors.WHITE }]}>
// //               {loading ? "Requesting…" : "Request OTP"}
// //             </Text>
// //           </TouchableOpacity>

// //           <View style={styles.footerRow}>
// //             <Text style={{ color: Colors.MUTED, fontSize: 12 }}>
// //               By continuing you may receive an OTP for verification.
// //             </Text>
// //           </View>

// //           <View style={styles.footerRow}>
// //             <Text style={{ color: Colors.MUTED, fontSize: 12 }}>
// //               Don’t have an account?{" "}
// //               <Text
// //                 style={{ color: Colors.PRIME, fontWeight: "700" }}
// //                 onPress={() => router.push("/auth/register")}
// //               >
// //                 Sign Up
// //               </Text>
// //             </Text>
// //           </View>
// //         </View>
// //       </KeyboardAvoidingView>
// //     </SafeAreaView>
// //   );
// // }
// // /* ------------------ Styles ------------------ */
// // const styles = StyleSheet.create({
// //   safe: { flex: 1, backgroundColor: "#fff" },
// //   top: {
// //     flex: 1,
// //     justifyContent: "center",
// //     alignItems: "center",
// //     paddingTop: 40,
// //   },
// //   logoImage: { width: 320, height: 320, marginBottom: 10 },
// //   bottom: {
// //     flex: 1,
// //     backgroundColor: "#fff",
// //     borderTopLeftRadius: 30,
// //     borderTopRightRadius: 30,
// //     padding: 24,
// //     marginTop: -20,
// //   },
// //   title: { fontSize: 22, fontWeight: "700" },
// //   subtitle: { fontSize: 14, marginTop: 6 },
// //   label: { marginTop: 20, fontSize: 13, fontWeight: "600" },
// //   phoneRow: { flexDirection: "row", marginTop: 8, alignItems: "center" },
// //   countryBtn: {
// //     flexDirection: "row",
// //     alignItems: "center",
// //     paddingHorizontal: 12,
// //     paddingVertical: 10,
// //     borderRadius: 10,
// //     borderWidth: 1,
// //     borderColor: "#eee",
// //     backgroundColor: "#fafafa",
// //     marginRight: 10,
// //     minWidth: 100,
// //   },
// //   countryFlag: { fontSize: 18, marginRight: 8 },
// //   countryCode: { fontSize: 14, fontWeight: "600" },
// //   phoneInput: {
// //     flex: 1,
// //     paddingVertical: 10,
// //     paddingHorizontal: 12,
// //     borderRadius: 10,
// //     backgroundColor: "#f6f6f8",
// //     fontSize: 16,
// //   },
// //   cta: {
// //     marginTop: 24,
// //     paddingVertical: 14,
// //     borderRadius: 12,
// //     alignItems: "center",
// //   },
// //   ctaText: { fontSize: 16, fontWeight: "800" },
// //   footerRow: { marginTop: 16, alignItems: "center" },
// // });

// // Login.js - UPDATED
// import AsyncStorage from "@react-native-async-storage/async-storage";
// import { useRouter } from "expo-router";
// import { useState } from "react";
// import {
//   Alert,
//   Image,
//   KeyboardAvoidingView,
//   Platform,
//   SafeAreaView,
//   StyleSheet,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   View,
// } from "react-native";
// import Colors from "../../constant/Colors";
// import { sendOtp } from "../../src/api/auth";
// import { setAuthToken } from "../../src/api/client";

// const PERSIST_KEY = "authToken";

// // Storage helper
// const getStoredAuthToken = async () => {
//   const candidateKeys = [
//     PERSIST_KEY,
//     "token",
//     "accessToken",
//     "apiToken",
//     "token_v1",
//   ];
//   try {
//     for (const k of candidateKeys) {
//       const v = await AsyncStorage.getItem(k);
//       if (v) {
//         console.log(`Found stored auth token under key "${k}"`);
//         return v;
//       }
//     }
//   } catch (e) {
//     console.warn("Error reading stored auth token:", e);
//   }
//   return null;
// };

// export default function Login() {
//   const router = useRouter();
//   const [countryCode, setCountryCode] = useState("+91");
//   const [countryFlag, setCountryFlag] = useState("🇮🇳");
//   const [phone, setPhone] = useState("");
//   const [loading, setLoading] = useState(false);

//   const requestOtp = async () => {
//     const trimmed = phone.trim();
//     if (!trimmed || trimmed.length < 6) {
//       Alert.alert("Invalid number", "Please enter a valid phone number.");
//       return;
//     }
//     const fullPhone = `${countryCode}${trimmed.replace(/\D/g, "")}`;

//     setLoading(true);
//     try {
//       console.log("📤 Sending OTP request for:", fullPhone);

//       const res = await sendOtp({ phone: fullPhone });
//       console.log("✅ sendOtp response:", res);

//       // Handle token if returned
//       const token =
//         res.token ?? res.api_token ?? res.access_token ?? res.authToken ?? null;
//       const user = res.user ?? res.data?.user ?? res.user_data ?? null;

//       if (token) {
//         await setAuthToken(String(token), { persist: true });
//         await AsyncStorage.setItem(PERSIST_KEY, String(token));
//         console.log("✅ Saved auth token to AsyncStorage");

//         if (user) await AsyncStorage.setItem("user", JSON.stringify(user));

//         router.replace({ pathname: "(nav)/home" });
//         setLoading(false);
//         return;
//       }

//       // Show OTP to devs in development mode
//       const otpParam = res?.otp ? String(res.otp) : undefined;
//       if (__DEV__ && otpParam) {
//         Alert.alert(
//           "Development OTP (auto-show)",
//           `OTP for ${fullPhone} is: ${otpParam}`,
//           [{ text: "OK" }]
//         );
//       }

//       // Move to verify screen
//       router.push({
//         pathname: "/auth/verify-otp",
//         params: { phone: fullPhone, otp: otpParam },
//       });
//     } catch (err) {
//       console.error("❌ requestOtp error:", err?.message || err);

//       let errorMessage = "We couldn't send the OTP. Please try again.";

//       if (err?.message?.includes("Network request failed")) {
//         errorMessage =
//           "Network error: Please check your internet connection and try again.";
//       } else if (err?.message?.includes("HTTP error")) {
//         errorMessage = "Server error: Please try again later.";
//       }

//       Alert.alert("OTP not sent", errorMessage);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const cycleCountry = () => {
//     const list = [{ code: "+91", flag: "🇮🇳" }];
//     const curIndex = list.findIndex((c) => c.code === countryCode);
//     const next = list[(curIndex + 1) % list.length];
//     setCountryCode(next.code);
//     setCountryFlag(next.flag);
//   };

//   // Test API connection (optional - you can call this somewhere)
//   const testApiConnection = async () => {
//     try {
//       console.log("Testing API connection...");
//       const testResponse = await sendOtp({ phone: "+918851015113" });
//       console.log("✅ API test successful:", testResponse);
//       return true;
//     } catch (error) {
//       console.error("❌ API test failed:", error.message);
//       return false;
//     }
//   };

//   return (
//     <SafeAreaView style={styles.safe}>
//       <KeyboardAvoidingView
//         behavior={Platform.OS === "ios" ? "padding" : "height"}
//         style={{ flex: 1 }}
//       >
//         <View style={[styles.top, { backgroundColor: Colors.PRIME }]}>
//           <Image
//             source={require("../../assets/images/image.png")}
//             style={styles.logoImage}
//             resizeMode="contain"
//           />
//         </View>

//         <View style={styles.bottom}>
//           <Text style={[styles.title, { color: Colors.TEXT }]}>
//             Let's get something
//           </Text>
//           <Text style={[styles.subtitle, { color: Colors.MUTED }]}>
//             Good to see you back
//           </Text>

//           <Text style={[styles.label, { color: Colors.MUTED }]}>
//             Phone Number
//           </Text>
//           <View style={styles.phoneRow}>
//             <TouchableOpacity
//               style={styles.countryBtn}
//               activeOpacity={0.8}
//               onPress={cycleCountry}
//             >
//               <Text style={styles.countryFlag}>{countryFlag}</Text>
//               <Text style={styles.countryCode}>{countryCode}</Text>
//             </TouchableOpacity>

//             <TextInput
//               style={styles.phoneInput}
//               placeholder="Enter phone number"
//               placeholderTextColor="#c7c7cc"
//               keyboardType="phone-pad"
//               value={phone}
//               onChangeText={setPhone}
//               maxLength={18}
//             />
//           </View>

//           <TouchableOpacity
//             style={[styles.cta, { backgroundColor: Colors.PRIME }]}
//             onPress={requestOtp}
//             disabled={loading}
//           >
//             <Text style={[styles.ctaText, { color: Colors.WHITE }]}>
//               {loading ? "Requesting…" : "Request OTP"}
//             </Text>
//           </TouchableOpacity>

//           <View style={styles.footerRow}>
//             <Text style={{ color: Colors.MUTED, fontSize: 12 }}>
//               By continuing you may receive an OTP for verification.
//             </Text>
//           </View>

//           <View style={styles.footerRow}>
//             <Text style={{ color: Colors.MUTED, fontSize: 12 }}>
//               Don't have an account?{" "}
//               <Text
//                 style={{ color: Colors.PRIME, fontWeight: "700" }}
//                 onPress={() => router.push("/auth/register")}
//               >
//                 Sign Up
//               </Text>
//             </Text>
//           </View>
//         </View>
//       </KeyboardAvoidingView>
//     </SafeAreaView>
//   );
// }

// const styles = StyleSheet.create({
//   safe: { flex: 1, backgroundColor: "#fff" },
//   top: {
//     flex: 1,
//     justifyContent: "center",
//     alignItems: "center",
//     paddingTop: 40,
//   },
//   logoImage: { width: 320, height: 320, marginBottom: 10 },
//   bottom: {
//     flex: 1,
//     backgroundColor: "#fff",
//     borderTopLeftRadius: 30,
//     borderTopRightRadius: 30,
//     padding: 24,
//     marginTop: -20,
//   },
//   title: { fontSize: 22, fontWeight: "700" },
//   subtitle: { fontSize: 14, marginTop: 6 },
//   label: { marginTop: 20, fontSize: 13, fontWeight: "600" },
//   phoneRow: { flexDirection: "row", marginTop: 8, alignItems: "center" },
//   countryBtn: {
//     flexDirection: "row",
//     alignItems: "center",
//     paddingHorizontal: 12,
//     paddingVertical: 10,
//     borderRadius: 10,
//     borderWidth: 1,
//     borderColor: "#eee",
//     backgroundColor: "#fafafa",
//     marginRight: 10,
//     minWidth: 100,
//   },
//   countryFlag: { fontSize: 18, marginRight: 8 },
//   countryCode: { fontSize: 14, fontWeight: "600" },
//   phoneInput: {
//     flex: 1,
//     paddingVertical: 10,
//     paddingHorizontal: 12,
//     borderRadius: 10,
//     backgroundColor: "#f6f6f8",
//     fontSize: 16,
//   },
//   cta: {
//     marginTop: 24,
//     paddingVertical: 14,
//     borderRadius: 12,
//     alignItems: "center",
//   },
//   ctaText: { fontSize: 16, fontWeight: "800" },
//   footerRow: { marginTop: 16, alignItems: "center" },
// });

import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Colors from "../../constant/Colors";

export default function Login() {
  const router = useRouter();
  const [countryCode, setCountryCode] = useState("+91");
  const [countryFlag, setCountryFlag] = useState("🇮🇳");
  const [phone, setPhone] = useState("");

  // Simplified for UI Testing: Moves to OTP screen directly
  const handleRequestOtp = () => {
    const trimmed = phone.trim();

    // Basic UI Validation
    if (trimmed.length < 10) {
      Alert.alert(
        "Invalid number",
        "Please enter a valid 10-digit phone number.",
      );
      return;
    }

    const fullPhone = `${countryCode}${trimmed}`;

    // Skip API and navigate immediately
    router.push({
      pathname: "/auth/verify-otp",
      params: {
        phone: fullPhone,
        otp: "1234", // Mock OTP for testing UI logic
      },
    });
  };

  const cycleCountry = () => {
    const list = [{ code: "+91", flag: "🇮🇳" }];
    const curIndex = list.findIndex((c) => c.code === countryCode);
    const next = list[(curIndex + 1) % list.length];
    setCountryCode(next.code);
    setCountryFlag(next.flag);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <View style={[styles.top, { backgroundColor: Colors.PRIME }]}>
          <Image
            source={require("../../assets/images/image.png")}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </View>

        <View style={styles.bottom}>
          <View>
            <Text style={[styles.title, { color: Colors.TEXT }]}>
              Let's get started
            </Text>
            <Text style={[styles.subtitle, { color: Colors.MUTED }]}>
              Good to see you back
            </Text>

            <Text style={[styles.label, { color: Colors.MUTED }]}>
              Phone Number
            </Text>

            <View style={styles.phoneRow}>
              <TouchableOpacity
                style={styles.countryBtn}
                activeOpacity={0.8}
                onPress={cycleCountry}
              >
                <Text style={styles.countryFlag}>{countryFlag}</Text>
                <Text style={styles.countryCode}>{countryCode}</Text>
              </TouchableOpacity>

              <TextInput
                style={styles.phoneInput}
                placeholder="Enter phone number"
                placeholderTextColor="#c7c7cc"
                keyboardType="phone-pad"
                value={phone}
                onChangeText={(text) => setPhone(text.replace(/\D/g, ""))}
                maxLength={10}
              />
            </View>

            <TouchableOpacity
              style={[styles.cta, { backgroundColor: Colors.PRIME }]}
              onPress={handleRequestOtp}
            >
              <Text style={[styles.ctaText, { color: Colors.WHITE }]}>
                Request OTP
              </Text>
            </TouchableOpacity>

            <View style={styles.footerRow}>
              <Text style={[styles.footerText, { color: Colors.MUTED }]}>
                By continuing you may receive an OTP for verification.
              </Text>
            </View>
          </View>

          {/* Signup Link Section */}
          <View style={styles.signupContainer}>
            <Text style={[styles.signupText, { color: Colors.MUTED }]}>
              Don't have an account?{" "}
            </Text>
            <TouchableOpacity onPress={() => router.push("/auth/register")}>
              <Text style={[styles.signupLink, { color: Colors.PRIME }]}>
                Sign up
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  top: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: -60,
  },
  logoImage: {
    width: 320,
    height: 320,
    marginBottom: 10,
  },
  bottom: {
    flex: 1,
    backgroundColor: "#fff",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 24,
    marginTop: -20,
    justifyContent: "space-between",
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 32,
  },
  label: {
    marginBottom: 8,
    fontSize: 14,
    fontWeight: "600",
  },
  phoneRow: {
    flexDirection: "row",
    marginBottom: 24,
    alignItems: "center",
  },
  countryBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    backgroundColor: "#f8fafc",
    marginRight: 12,
    minWidth: 100,
  },
  countryFlag: {
    fontSize: 18,
    marginRight: 8,
  },
  countryCode: {
    fontSize: 14,
    fontWeight: "600",
  },
  phoneInput: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    fontSize: 16,
    color: "#1e293b",
  },
  cta: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 16,
  },
  ctaText: {
    fontSize: 16,
    fontWeight: "700",
  },
  footerRow: {
    alignItems: "center",
    marginBottom: 24,
  },
  footerText: {
    fontSize: 12,
    textAlign: "center",
    lineHeight: 16,
  },
  signupContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
  },
  signupText: {
    fontSize: 14,
  },
  signupLink: {
    fontSize: 14,
    fontWeight: "700",
  },
});
