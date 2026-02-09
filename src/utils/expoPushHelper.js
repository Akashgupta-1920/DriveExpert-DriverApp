// src/utils/expoPushHelper.js
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import api from "../services/api";
import { getAuth } from "../storage/authStorage";

/**
 * Register for Expo push notifications and optionally send to backend.
 * Returns the token string (or null).
 *
 * Notes:
 * - Expo Go (Android) doesn't support remote push. Use dev-client or production build.
 * - New Expo push flow requires projectId in app.json extra.eas.projectId or EXPO_PROJECT_ID env.
 */
export async function registerForExpoPushNotificationsAsync(sendToBackend = true) {
  try {
    // don't crash on Expo Go Android
    if (Constants.appOwnership === "expo" && Platform.OS === "android") {
      console.warn("Expo Go on Android: remote push not supported. Use dev client or production build.");
      return null;
    }

    // Request permissions
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== "granted") {
      console.warn("Push notification permission not granted");
      return null;
    }

    // projectId required in new flow
    const projectId =
      Constants.manifest?.extra?.eas?.projectId ||
      Constants.expoConfig?.extra?.eas?.projectId ||
      process.env.EXPO_PROJECT_ID ||
      null;

    if (!projectId) {
      console.warn('No "projectId" found for Expo push. Add extra.eas.projectId to app.json or set EXPO_PROJECT_ID env.');
      // we still try to call getExpoPushTokenAsync but it may fail on new SDKs
    }

    const tokenObj = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : {});
    const expoToken = tokenObj?.data ?? tokenObj ?? null;
    console.log("Expo push token:", expoToken);

    if (expoToken && sendToBackend) {
      try {
        const auth = await getAuth();
        const bearer = auth?.token ?? null;
        const headers = bearer ? { Authorization: `Bearer ${bearer}` } : {};
        await api.post("/driver/update-token", { fcm_token: expoToken }, { headers });
        console.log("Expo token sent to backend");
      } catch (e) {
        console.warn("Failed to send expo token to backend:", e?.response ?? e);
      }
    }

    // Setup token refresh listener if available (some SDKs)
    try {
      if (Notifications.addPushTokenListener) {
        Notifications.addPushTokenListener(async (info) => {
          const newToken = info?.data ?? info;
          console.log("Expo push token refreshed:", newToken);
          if (newToken && sendToBackend) {
            const auth = await getAuth();
            const bearer = auth?.token ?? null;
            const headers = bearer ? { Authorization: `Bearer ${bearer}` } : {};
            try {
              await api.post("/driver/update-token", { fcm_token: newToken }, { headers });
              console.log("Refreshed expo token sent to backend");
            } catch (e) {
              console.warn("Failed to send refreshed expo token:", e?.response ?? e);
            }
          }
        });
      }
    } catch (e) {
      // not fatal
      console.warn("Expo push token listener setup failed:", e);
    }

    return expoToken;
  } catch (e) {
    console.warn("registerForExpoPushNotificationsAsync error:", e);
    return null;
  }
}
