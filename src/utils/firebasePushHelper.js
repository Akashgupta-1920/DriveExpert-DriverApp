// src/utils/firebasePushHelper.js
import * as Device from "expo-device";
import * as SecureStore from "expo-secure-store";

let Notifications;
try {
  // lazy import (works in dev-client or native builds)
  Notifications = require("expo-notifications");
} catch (e) {
  Notifications = null;
}

import client from "../api/client";
const PUSH_KEY = "push_token_saved";

export async function registerForPushNotificationsAsync() {
  try {
    if (!Notifications || !Device.isDevice) {
      return { ok: false, reason: "Not available (Expo Go or non-physical device)" };
    }
    const { status: existing } = await Notifications.getPermissionsAsync();
    let final = existing;
    if (existing !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      final = status;
    }
    if (final !== "granted") return { ok: false, reason: "not granted" };

    const tokenResp = await Notifications.getDevicePushTokenAsync();
    const token = tokenResp?.data ?? tokenResp?.token ?? tokenResp;
    if (!token) return { ok: false, reason: "no token" };

    await SecureStore.setItemAsync(PUSH_KEY, String(token));
    return { ok: true, token: String(token) };
  } catch (e) {
    console.warn("registerForPushNotificationsAsync error:", e);
    return { ok: false, reason: e?.message ?? String(e) };
  }
}

export async function getSavedPushToken() {
  try {
    return await SecureStore.getItemAsync(PUSH_KEY);
  } catch (e) {
    console.warn(e);
    return null;
  }
}

export async function registerFcmTokenToServer({ token }) {
  try {
    if (!token) token = await getSavedPushToken();
    if (!token) return { ok: false, reason: "no token" };
    const resp = await client.post("/devices", { token });
    return { ok: true, data: resp };
  } catch (e) {
    console.warn("registerFcmTokenToServer error:", e);
    return { ok: false, reason: e?.message ?? String(e) };
  }
}

export async function flushSavedTokenToServerIfAny() {
  try {
    const token = await getSavedPushToken();
    if (!token) return { ok: false, reason: "no saved token" };
    return await registerFcmTokenToServer({ token });
  } catch (e) {
    console.warn(e);
    return { ok: false, reason: e?.message ?? String(e) };
  }
}

export async function clearSavedPushToken() {
  try {
    await SecureStore.deleteItemAsync(PUSH_KEY);
  } catch (e) {
    console.warn(e);
  }
}

export function listenForNotifications(cb) {
  if (!Notifications) return { remove: () => {} };
  const a = Notifications.addNotificationReceivedListener(cb);
  const b = Notifications.addNotificationResponseReceivedListener(cb);
  return { remove: () => { a.remove(); b.remove(); } };
}
