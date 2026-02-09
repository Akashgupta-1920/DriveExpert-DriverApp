// src/api/chat.js
import { io } from "socket.io-client";
import AsyncStorage from "@react-native-async-storage/async-storage";

const SOCKET_URL = "https://drivexpert.in/api"; // change

let socket = null;


export const initSocket = async (options = {}) => {
  try {
    const token = await AsyncStorage.getItem("authToken");
    if (!token) throw new Error("No auth token for socket");

    socket = io(SOCKET_URL, {
      auth: { token },
      transports: ["websocket"],
      reconnectionAttempts: 5,
    });

    socket.on("connect", () => {
      options.onConnect && options.onConnect(socket.id);
    });

    socket.on("message", (msg) => {
      options.onMessage && options.onMessage(msg);
    });

    socket.on("connect_error", (err) => {
      options.onError && options.onError(err);
    });

    socket.on("disconnect", (reason) => {
      options.onDisconnect && options.onDisconnect(reason);
    });

    return socket;
  } catch (e) {
    console.warn("initSocket error", e.message);
    throw e;
  }
};


export const joinBookingRoom = (bookingId) => {
  if (!socket) return;
  socket.emit("joinBookingRoom", { bookingId });
};

export const sendMessage = (payload) => {
  // payload: { bookingId, text }
  if (!socket) return;
  socket.emit("sendMessage", payload);
};

/**
 * disconnect socket
 */
export const closeSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
