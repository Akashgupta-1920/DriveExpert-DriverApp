// src/utils/pushToken.js (FIXED IMPORT PATH)
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Device from "expo-device";
import { Platform } from "react-native";
// 💡 CORRECTED IMPORT: Use the correct relative path to src/api/client.js
import api from "../../src/api/client";

const PERSIST_KEY = "authToken";

/* ------------------ Storage helpers ------------------ */
export const getStoredAuthToken = async () => {
  const keys = ["authToken", "token", "accessToken", "apiToken", "token_v1"];
  try {
    for (const k of keys) {
      const v = await AsyncStorage.getItem(k);
      if (v) return v;
    }
  } catch (e) {
    console.warn("getStoredAuthToken error:", e);
  }
  return null;
};

/* ------------------ Backend send helper ------------------ */
export const sendTokenToBackend = async (token, isExpo = false, authToken = null) => {
  if (!token) {
    return { ok: false, error: "no_token" };
  }
  const payload = {
    fcm_token: token,
    platform: Platform.OS,
    is_expo: Boolean(isExpo),
  };

  const headers = authToken ? { Authorization: `Bearer ${authToken}` } : {};
  try {
    console.log("📤 Sending push token to backend", { payload, headersPreview: authToken ? "has auth" : "no auth" });
    const res = await api.post("/driver/profile/update", payload, { headers });
    console.log("📥 Backend response for token send:", res?.data ?? res);
    return { ok: true, status: res?.status ?? 200, body: res?.data ?? res };
  } catch (err) {
    const status = err?.response?.status;
    const body = err?.response?.data;
    console.warn("❗ sendTokenToBackend failed", { status, body, message: err.message });
    return { ok: false, status, body, error: err };
  }
};

/* ------------------ Push registration (FCM or Expo) ------------------ */
export const registerAndSendPushToken = async (authToken = null) => {
  if (!Device.isDevice) {
    console.warn("❌ Push tokens require a physical device (Device.isDevice === false).");
    return { token: null, type: null, sendResult: { ok: false, error: "device_required" } };
  }

  // Try raw FCM via RN Firebase messaging
  try {
    const messagingModule = require("@react-native-firebase/messaging");
    const messaging = messagingModule?.default || messagingModule;
    if (messaging) {
      const fcmToken = await messaging().getToken();
      if (fcmToken) {
        console.log("✅ Raw FCM token:", fcmToken);
        const res = await sendTokenToBackend(fcmToken, false, authToken);
        return { token: fcmToken, type: "fcm", sendResult: res };
      }
      console.log("react-native-firebase returned no token.");
    }
  } catch (e) {
    // Suppress minor import errors if the module isn't fully set up
  }

  // Fallback: expo-notifications
  try {
    const Notifications = require("expo-notifications");
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== "granted") {
      console.warn("❌ Notifications permission not granted:", finalStatus);
      return { token: null, type: "expo", sendResult: { ok: false, error: "permission_denied" } };
    }

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "default",
        importance: Notifications.AndroidImportance.MAX,
      });
    }

    const projectId = Constants.manifest2?.extra?.eas?.projectId;
    const tokenResponse = await Notifications.getExpoPushTokenAsync({ projectId });
    const expoToken = tokenResponse?.data;
    console.log("✅ Expo push token:", expoToken);
    const res = await sendTokenToBackend(expoToken, true, authToken);
    return { token: expoToken, type: "expo", sendResult: res };
  } catch (e) {
    console.warn("expo-notifications token error:", e?.message || e);
    return { token: null, type: null, sendResult: { ok: false, error: e?.message || e } };
  }
};