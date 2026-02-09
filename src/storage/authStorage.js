// src/storage/authStorage.js
import AsyncStorage from "@react-native-async-storage/async-storage";

const TOKEN_KEY = "DRIVER_APP_TOKEN";
const USER_KEY = "DRIVER_APP_USER";

/**
 * Save token+user together for convenience.
 * token: string
 * user: object (will be JSON.stringified)
 */
export async function saveAuth(token, user) {
  try {
    if (token != null) await AsyncStorage.setItem(TOKEN_KEY, String(token));
    else await AsyncStorage.removeItem(TOKEN_KEY);

    if (user != null) await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
    else await AsyncStorage.removeItem(USER_KEY);
    return true;
  } catch (e) {
    console.warn("saveAuth error:", e);
    return false;
  }
}

export async function getAuth() {
  try {
    const token = await AsyncStorage.getItem(TOKEN_KEY);
    const userJson = await AsyncStorage.getItem(USER_KEY);
    const user = userJson ? JSON.parse(userJson) : null;
    return { token: token ?? null, user };
  } catch (e) {
    console.warn("getAuth error:", e);
    return { token: null, user: null };
  }
}

export async function clearAuth() {
  try {
    await AsyncStorage.removeItem(TOKEN_KEY);
    await AsyncStorage.removeItem(USER_KEY);
    return true;
  } catch (e) {
    console.warn("clearAuth error:", e);
    return false;
  }
}
