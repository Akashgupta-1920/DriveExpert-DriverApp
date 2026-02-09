// src/api/auth.js - UPDATED VERSION WITH FETCH
const API_BASE_URL = 'https://drivexpert.in/api';

export const sendOtp = async (payload) => {
  try {
    console.log("sendOtp: calling API with payload:", payload);
    
    const response = await fetch(`${API_BASE_URL}/send-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    console.log("Response status:", response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error("Response error text:", errorText);
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    console.log("sendOtp response:", data);
    return data;
    
  } catch (err) {
    console.error("sendOtp error - message:", err?.message);
    console.error("sendOtp error - full error:", err);
    throw err;
  }
};

export const verifyOtp = async (payload) => {
  try {
    const response = await fetch(`${API_BASE_URL}/verify-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    console.log("verifyOtp response:", data);
    return data;
  } catch (err) {
    console.error("verifyOtp error - message:", err?.message);
    throw err;
  }
};

export const register = async (payload) => {
  try {
    const response = await fetch(`${API_BASE_URL}/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    console.log("register response:", data);
    return data;
  } catch (err) {
    console.error("register error - message:", err?.message);
    throw err;
  }
};