// import { useRouter } from "expo-router";
// import React, { useEffect, useRef } from "react";
// import {
//   ActivityIndicator,
//   Alert,
//   Image,
//   StyleSheet,
//   Text,
//   TouchableOpacity,
//   View,
// } from "react-native";
// import Colors from "../constant/Colors";
// import useAuth from "../src/hooks/useAuth";
// import messaging from "@react-native-firebase/messaging";

// export default function Index() {
//   const router = useRouter();
//   const { user, token, loading } = useAuth();
//   const authStatus = useRef(messaging().hasPermission());

//   const requestPermissions = async () => {
//     const authStatus = await messaging().requestPermission();
//     const enabled =
//       authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
//       authStatus === messaging.AuthorizationStatus.PROVISIONAL;

//     if (enabled) {
//       console.log("Authorization status:", authStatus);
//     }
//   };

//   useEffect(() => {
//     if (requestPermissions()) {
//       // Return fcm token for the divice
//       messaging()
//         .getToken()
//         .then((token) => {
//           console.log("FCM Token:", token);
//         });
//     } else {
//       console.log("faild to get fcm token not.", authStatus);
//     }
//     messaging();
//     getInitialNotification().then((remoteMessage) => {
//       console.log(
//         "Notification caused app to open from quit state:",
//         remoteMessage.notification
//       );
//     });

//     // Assume a message-notification contains a "type" property in the data payload of the screen to open
//     messaging().onNotificationOpenedApp(async (remoteMessage) => {
//       console.log(
//         "Notification caused app to open from background state:",
//         remoteMessage.notification
//       );
//     });

//     // Register background handler
//     messaging().setBackgroundMessageHandler(async (remoteMessage) => {
//       console.log("Message handled in the background!", remoteMessage);
//     });

//     const unsubscribe = messaging().onMessage(async (remoteMessage) => {
//       Alert.alert("A new FCM message arrived!", JSON.stringify(remoteMessage));
//     });

//     return unsubscribe;
//   }, []);

//   if (loading) {
//     return (
//       <View
//         style={[
//           styles.screen,
//           { alignItems: "center", justifyContent: "center" },
//         ]}
//       >
//         <ActivityIndicator size="large" color={Colors?.PRIME || "#b7c440e7"} />
//       </View>
//     );
//   }

//   return (
//     <View style={styles.screen}>
//       <View style={styles.headerContainer}>
//         <Text style={styles.headerTitle}>
//           Drive<Text style={styles.headerTitleAccent}>Xpert</Text>
//         </Text>
//       </View>

//       <View style={styles.imageWrapper}>
//         <Image
//           source={require("../assets/images/image.png")}
//           style={styles.mainImage}
//           resizeMode="contain"
//         />
//       </View>

//       <View style={styles.bottomSheet}>
//         <Text style={styles.title}>Welcome to DriveXpert</Text>
//         <Text style={styles.subtitle}>
//           Your all-in-one platform for drivers. Manage your profile, update
//           vehicle details, track rides, and keep documents in one place.
//         </Text>

//         <TouchableOpacity
//           style={styles.button}
//           onPress={() => router.push("/auth/register")}
//         >
//           <Text style={[styles.buttonText, { color: "#0ea5a4" }]}>
//             Get Started
//           </Text>
//         </TouchableOpacity>

//         <TouchableOpacity
//           onPress={() => router.push("/driver/home")}
//           style={styles.buttonOutline}
//         >
//           <Text style={[styles.buttonText, { color: "#000" }]}>
//             Continue as Guest
//           </Text>
//         </TouchableOpacity>
//       </View>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   screen: { flex: 1, backgroundColor: "#ffffff" },
//   headerContainer: {
//     width: "100%",
//     height: 200,
//     alignItems: "center",
//     justifyContent: "flex-start",
//   },
//   headerTitle: { fontSize: 30, color: "#0ea5a4", marginTop: 40 },
//   headerTitleAccent: { color: "#000" },
//   imageWrapper: {
//     alignItems: "center",
//     marginTop: -80,
//     zIndex: 5,
//     backgroundColor: "#fff",
//     padding: 10,
//     borderRadius: 20,
//     marginHorizontal: 30,
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 6 },
//     shadowOpacity: 0.05,
//     shadowRadius: 4,
//   },
//   mainImage: { width: "100%", height: 200, borderRadius: 16 },
//   bottomSheet: {
//     padding: 20,
//     marginTop: 10,
//     backgroundColor: "#0ea5a4",
//     flex: 1,
//     borderTopLeftRadius: 20,
//     borderTopRightRadius: 20,
//   },
//   title: { color: "#000", fontSize: 26, textAlign: "center", marginTop: 8 },
//   subtitle: { color: "#000", fontSize: 16, textAlign: "center", marginTop: 10 },
//   button: {
//     padding: 14,
//     backgroundColor: "#000",
//     marginTop: 18,
//     borderRadius: 10,
//   },
//   buttonOutline: {
//     padding: 14,
//     marginTop: 14,
//     borderRadius: 10,
//     borderWidth: 1,
//     borderColor: "#fff",
//   },
//   buttonText: { textAlign: "center", fontSize: 16 },
// });

// import messaging from "@react-native-firebase/messaging";
// import { useRouter } from "expo-router";
// import React, { useEffect, useRef } from "react";
// import {
//   ActivityIndicator,
//   Alert,
//   Image,
//   StyleSheet,
//   Text,
//   TouchableOpacity,
//   View,
// } from "react-native";
// import Colors from "../constant/Colors";
// import useAuth from "../src/hooks/useAuth";

// export default function Index() {
//   const router = useRouter();
//   const { user, token, loading } = useAuth();
//   const authStatusRef = useRef(null); // store resolved permission status here

//   const requestPermissions = async () => {
//     try {
//       const status = await messaging().requestPermission();
//       const enabled =
//         status === messaging.AuthorizationStatus.AUTHORIZED ||
//         status === messaging.AuthorizationStatus.PROVISIONAL;
//       authStatusRef.current = status;
//       if (enabled) {
//         console.log("Authorization status:", status);
//         return true;
//       }
//       return false;
//     } catch (err) {
//       console.log("Permission request error:", err);
//       return false;
//     }
//   };

//   useEffect(() => {
//     // use an async IIFE so we can await permission and token logic
//     (async () => {
//       const hasPermission = await requestPermissions();

//       if (hasPermission) {
//         try {
//           const fcmToken = await messaging().getToken();
//           console.log("FCM Token:", fcmToken);
//         } catch (err) {
//           console.log("Failed to get FCM token:", err);
//         }
//       } else {
//         console.log(
//           "Failed to get FCM token because permission not granted. authStatus:",
//           authStatusRef.current
//         );
//       }

//       // initial notification if app was opened from quit state
//       try {
//         const remoteMessage = await messaging().getInitialNotification();
//         if (remoteMessage) {
//           console.log(
//             "Notification caused app to open from quit state:",
//             remoteMessage.notification
//           );
//         }
//       } catch (err) {
//         console.log("getInitialNotification error:", err);
//       }

//       // Notification opened when app in background
//       messaging().onNotificationOpenedApp(async (remoteMessage) => {
//         console.log(
//           "Notification caused app to open from background state:",
//           remoteMessage?.notification
//         );
//       });

//       // Register background handler (keeps your original)
//       messaging().setBackgroundMessageHandler(async (remoteMessage) => {
//         console.log("Message handled in the background!", remoteMessage);
//       });
//     })();

//     // foreground messages: show alert and return unsubscribe
//     const unsubscribe = messaging().onMessage(async (remoteMessage) => {
//       Alert.alert("A new FCM message arrived!", JSON.stringify(remoteMessage));
//     });

//     return () => {
//       // cleanup foreground listener
//       unsubscribe();
//     };
//   }, []);

//   if (loading) {
//     return (
//       <View
//         style={[
//           styles.screen,
//           { alignItems: "center", justifyContent: "center" },
//         ]}
//       >
//         <ActivityIndicator size="large" color={Colors?.PRIME || "#b7c440e7"} />
//       </View>
//     );
//   }

//   return (
//     <View style={styles.screen}>
//       <View style={styles.headerContainer}>
//         <Text style={styles.headerTitle}>
//           Drive<Text style={styles.headerTitleAccent}>Xpert</Text>
//         </Text>
//       </View>

//       <View style={styles.imageWrapper}>
//         <Image
//           source={require("../assets/images/image.png")}
//           style={styles.mainImage}
//           resizeMode="contain"
//         />
//       </View>

//       <View style={styles.bottomSheet}>
//         <Text style={styles.title}>Welcome to DriveXpert</Text>
//         <Text style={styles.subtitle}>
//           Your all-in-one platform for drivers. Manage your profile, update
//           vehicle details, track rides, and keep documents in one place.
//         </Text>

//         <TouchableOpacity
//           style={styles.button}
//           onPress={() => router.push("/auth/register")}
//         >
//           <Text style={[styles.buttonText, { color: "#0ea5a4" }]}>
//             Get Started
//           </Text>
//         </TouchableOpacity>

//         <TouchableOpacity
//           onPress={() => router.push("/driver/home")}
//           style={styles.buttonOutline}
//         >
//           <Text style={[styles.buttonText, { color: "#000" }]}>
//             Continue as Guest
//           </Text>
//         </TouchableOpacity>
//       </View>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   screen: { flex: 1, backgroundColor: "#ffffff" },
//   headerContainer: {
//     width: "100%",
//     height: 200,
//     alignItems: "center",
//     justifyContent: "flex-start",
//   },
//   headerTitle: { fontSize: 30, color: "#0ea5a4", marginTop: 40 },
//   headerTitleAccent: { color: "#000" },
//   imageWrapper: {
//     alignItems: "center",
//     marginTop: -80,
//     zIndex: 5,
//     backgroundColor: "#fff",
//     padding: 10,
//     borderRadius: 20,
//     marginHorizontal: 30,
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 6 },
//     shadowOpacity: 0.05,
//     shadowRadius: 4,
//   },
//   mainImage: { width: "100%", height: 200, borderRadius: 16 },
//   bottomSheet: {
//     padding: 20,
//     marginTop: 10,
//     backgroundColor: "#0ea5a4",
//     flex: 1,
//     borderTopLeftRadius: 20,
//     borderTopRightRadius: 20,
//   },
//   title: { color: "#000", fontSize: 26, textAlign: "center", marginTop: 8 },
//   subtitle: { color: "#000", fontSize: 16, textAlign: "center", marginTop: 10 },
//   button: {
//     padding: 14,
//     backgroundColor: "#000",
//     marginTop: 18,
//     borderRadius: 10,
//   },
//   buttonOutline: {
//     padding: 14,
//     marginTop: 14,
//     borderRadius: 10,
//     borderWidth: 1,
//     borderColor: "#fff",
//   },
//   buttonText: { textAlign: "center", fontSize: 16 },
// });

// app/index.tsx
import { useRouter } from "expo-router";
import React, { useEffect, useRef } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Colors from "../constant/Colors";
import useAuth from "../src/hooks/useAuth";
import {
  getStoredAuthToken,
  registerAndSendPushToken,
} from "../src/utils/pushToken";

export default function Index() {
  const router = useRouter();
  const { user, token, loading } = useAuth();

  // keep refs for notification listeners so we can remove on unmount
  const notifReceivedListener = useRef<any>(null);
  const notifResponseListener = useRef<any>(null);

  // 1) On mount: try to refresh / register push token if we already have an auth token
  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        // try to get stored auth token and register token (no-op on simulator/Expo Go)
        const stored = await getStoredAuthToken();
        if (!isMounted) return;
        if (stored) {
          console.log(
            "Found stored auth token on startup — registering push token."
          );
          const res = await registerAndSendPushToken(stored);
          console.log("Startup push registration result:", res);
        } else {
          console.log(
            "No stored auth token found on startup — skipping push registration."
          );
        }
      } catch (e) {
        console.warn("Startup push registration failed:", e);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, []);

  // 2) When user logs in (token + user available), ensure push token is sent to backend with auth
  useEffect(() => {
    if (token && user) {
      (async () => {
        try {
          console.log(
            "User logged in — registering/sending push token with auth."
          );
          const res = await registerAndSendPushToken(token);
          console.log("Push registration after login:", res);
        } catch (e) {
          console.warn("Push registration after login failed:", e);
        }
      })();
    }
  }, [token, user]);

  // 3) Attach notification listeners (lazy import expo-notifications so Expo Go/dev doesn't crash)
  useEffect(() => {
    let Notifications: any = null;
    let isMounted = true;

    (async () => {
      try {
        Notifications = await import("expo-notifications");
      } catch (e) {
        console.warn(
          "expo-notifications import failed — notifications disabled for dev.",
          e
        );
        return;
      }

      if (!isMounted) return;

      // set display behavior
      if (typeof Notifications.setNotificationHandler === "function") {
        Notifications.setNotificationHandler({
          handleNotification: async () => ({
            shouldShowAlert: true,
            shouldPlaySound: true,
            shouldSetBadge: false,
          }),
        });
      }

      // received listener (foreground)
      try {
        notifReceivedListener.current =
          Notifications.addNotificationReceivedListener((notification: any) => {
            console.log("Notification received (foreground):", notification);
            const title = notification?.request?.content?.title;
            const body = notification?.request?.content?.body;
            if (title || body) {
              Alert.alert(title ?? "Notification", body ?? "");
            }
          });
      } catch (e) {
        console.warn("Failed to attach addNotificationReceivedListener:", e);
      }

      // response listener (user tapped a notification)
      try {
        notifResponseListener.current =
          Notifications.addNotificationResponseReceivedListener(
            (response: any) => {
              console.log("Notification response (user tapped):", response);
              // you can navigate based on response.actionIdentifier or data
              const data = response?.notification?.request?.content?.data;
              if (data?.route) {
                try {
                  router.push(data.route);
                } catch (err) {
                  console.warn(
                    "Failed to navigate from notification response:",
                    err
                  );
                }
              }
            }
          );
      } catch (e) {
        console.warn(
          "Failed to attach addNotificationResponseReceivedListener:",
          e
        );
      }
    })();

    return () => {
      try {
        notifReceivedListener.current?.remove?.();
      } catch (e) {}
      try {
        notifResponseListener.current?.remove?.();
      } catch (e) {}
      isMounted = false;
    };
  }, [router]);

  // redirect to driver home if already authenticated
  useEffect(() => {
    if (!loading && token && user) {
      router.replace("/driver/home");
    }
  }, [loading, token, user, router]);

  if (loading) {
    return (
      <View
        style={[
          styles.screen,
          { alignItems: "center", justifyContent: "center" },
        ]}
      >
        <ActivityIndicator size="large" color={Colors?.PRIME || "#0ea5a4"} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.headerContainer}>
        <Text style={styles.headerTitle}>
          Drive<Text style={styles.headerTitleAccent}>Xpert</Text>
        </Text>
      </View>

      <View style={styles.imageWrapper}>
        <Image
          source={require("../assets/images/image.png")}
          style={styles.mainImage}
          resizeMode="contain"
        />
      </View>

      <View style={styles.bottomSheet}>
        <Text style={styles.title}>Welcome to DriveXpert</Text>
        <Text style={styles.subtitle}>
          Your all-in-one platform for drivers. Manage your profile, update
          vehicle details, track rides, and keep documents in one place.
        </Text>

        <TouchableOpacity
          style={styles.button}
          onPress={() => router.push("/auth/register")}
        >
          <Text style={[styles.buttonText, { color: "#0ea5a4" }]}>
            Get Started
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push("/driver/home")}
          style={styles.buttonOutline}
        >
          <Text style={[styles.buttonText, { color: "#000" }]}>
            Continue as Guest
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// styles (unchanged)
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#ffffff" },
  headerContainer: {
    width: "100%",
    height: 200,
    alignItems: "center",
    justifyContent: "flex-start",
  },
  headerTitle: { fontSize: 30, color: "#0ea5a4", marginTop: 40 },
  headerTitleAccent: { color: "#000" },
  imageWrapper: {
    alignItems: "center",
    marginTop: -80,
    zIndex: 5,
    backgroundColor: "#fff",
    padding: 10,
    borderRadius: 20,
    marginHorizontal: 30,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  mainImage: { width: "100%", height: 200, borderRadius: 16 },
  bottomSheet: {
    padding: 20,
    marginTop: 10,
    backgroundColor: "#0ea5a4",
    flex: 1,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  title: { color: "#000", fontSize: 26, textAlign: "center", marginTop: 8 },
  subtitle: { color: "#000", fontSize: 16, textAlign: "center", marginTop: 10 },
  button: {
    padding: 14,
    backgroundColor: "#000",
    marginTop: 18,
    borderRadius: 10,
  },
  buttonOutline: {
    padding: 14,
    marginTop: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#fff",
  },
  buttonText: { textAlign: "center", fontSize: 16 },
});
