import Constants from "expo-constants";
import * as Linking from "expo-linking";
import * as Notifications from "expo-notifications";
import { useEffect, useRef, useState } from "react";
import { Alert, Button, Platform, Text, View } from "react-native";
import api from "../../src/services/api";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export default function DebugPushToken() {
  const [token, setToken] = useState(null);
  const [status, setStatus] = useState("idle");
  const listenerRef = useRef();

  const show = (t) => {
    console.log(t);
    // small in-app visible alert for quick debugging
    Alert.alert("Debug", String(t));
  };

  const sendTokenToServer = async (appToken, pushToken) => {
    try {
      console.log("sendTokenToServer (...) pushToken:", pushToken);
      // change endpoint / payload to match your backend
      const headers = appToken ? { Authorization: `Bearer ${appToken}` } : {};
      const res = await api.post(
        "/driver/update-token",
        { fcm_token: pushToken },
        { headers }
      );
      console.log("sendTokenToServer response:", res?.data ?? res);
      Alert.alert("Sent", "Token sent to backend (check console)");
      return res;
    } catch (e) {
      console.warn("sendTokenToServer error:", e?.response ?? e);
      Alert.alert("Send error", String(e?.message ?? e));
      return null;
    }
  };

  const register = async () => {
    setStatus("registering");
    try {
      // Quick environment note:
      if (Constants.appOwnership === "expo" && Platform.OS === "android") {
        console.warn(
          "Expo Go (Android) does not provide remote push tokens. Use a dev client or build a standalone app."
        );
      }

      // ask permission
      const { status: existingStatus } =
        await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== "granted") {
        show("Permission not granted for notifications.");
        setStatus("failed");
        return;
      }

      // optional: pass projectId if using EAS/new flow
      const projectId =
        Constants.manifest?.extra?.eas?.projectId ||
        Constants.expoConfig?.extra?.eas?.projectId ||
        process.env.EXPO_PROJECT_ID;
      if (!projectId) {
        console.log(
          "No EXPO_PROJECT_ID found (okay unless your flow requires it)."
        );
      } else {
        console.log("Using projectId:", projectId);
      }

      // attempt to get expo push token
      const tokenObj = await Notifications.getExpoPushTokenAsync(
        projectId ? { projectId } : {}
      );
      const pushToken = tokenObj?.data ?? tokenObj;
      console.log("getExpoPushTokenAsync result:", tokenObj);
      setToken(pushToken);
      show(`Obtained token:\n${String(pushToken)}`);
      setStatus("got-token");

      // send to server (use your auth token if needed)
      // const auth = await getAuth(); // uncomment & import getAuth if desired
      // const appToken = auth?.token;
      await sendTokenToServer(/* appToken */ null, pushToken);

      // add refresh listener if available
      try {
        const sub = Notifications.addPushTokenListener?.((info) => {
          console.log("token refreshed listener info:", info);
          const newToken = info?.data || info;
          setToken(newToken);
          sendTokenToServer(null, newToken);
        });
        listenerRef.current = sub;
      } catch (e) {
        console.warn("addPushTokenListener error:", e);
      }
    } catch (e) {
      console.error("register error:", e);
      Alert.alert("Register error", String(e?.message ?? e));
      setStatus("failed");
    }
  };

  useEffect(() => {
    return () => {
      try {
        if (listenerRef.current?.remove) listenerRef.current.remove();
      } catch (e) {}
    };
  }, []);

  return (
    <View style={{ padding: 16 }}>
      <Text style={{ marginBottom: 12 }}>Push token debugging</Text>
      <Text>Token: {token ?? "none"}</Text>
      <Text>Status: {status}</Text>
      <View style={{ height: 12 }} />
      <Button title="Get & Send Push Token" onPress={register} />
      <View style={{ height: 8 }} />
      <Button
        title="Open Expo docs on Push Notifications"
        onPress={() =>
          Linking.openURL("https://docs.expo.dev/push-notifications/overview/")
        }
      />
    </View>
  );
}
