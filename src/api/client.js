// src/api/client.js - TEMPORARY FIX WITH FETCH
import AsyncStorage from "@react-native-async-storage/async-storage";

const API_BASE_URL = 'https://drivexpert.in/api';

export const STORAGE_KEY = "authToken";

// Simple fetch-based client
export const apiFetch = async (endpoint, options = {}) => {
  const token = await AsyncStorage.getItem(STORAGE_KEY);
  
  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json();
};

// For compatibility with existing code
const client = {
  post: (endpoint, data) => apiFetch(endpoint, {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  get: (endpoint) => apiFetch(endpoint),
  put: (endpoint, data) => apiFetch(endpoint, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  delete: (endpoint) => apiFetch(endpoint, {
    method: 'DELETE',
  }),
};

export default client;

export async function setAuthToken(token, { persist = false } = {}) {
  try {
    if (persist && token) {
      await AsyncStorage.setItem(STORAGE_KEY, String(token));
    } else if (persist) {
      await AsyncStorage.removeItem(STORAGE_KEY);
    }
    console.log("setAuthToken:", !!token, { persist });
  } catch (e) {
    console.warn("setAuthToken error:", e);
  }
}

export async function loadAuthTokenFromStorage() {
  try {
    const token = await AsyncStorage.getItem(STORAGE_KEY);
    if (token) {
      console.log("loadAuthTokenFromStorage: token loaded from storage");
      return token;
    }
    return null;
  } catch (e) {
    console.warn("loadAuthTokenFromStorage error:", e);
    return null;
  }
}

export async function initAuth() {
  return loadAuthTokenFromStorage();
}