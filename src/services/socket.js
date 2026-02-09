import { io } from "socket.io-client";

let socket = null;

export const connectSocket = (token) => {
  if (!token) return null;
  if (socket && socket.connected) return socket;

  socket = io("https://your-server.com", {
    auth: { token },
    transports: ["websocket"],
  });

  socket.on("connect", () => {
    console.log("socket connected", socket.id);
  });

  socket.on("disconnect", () => {
    console.log("socket disconnected");
  });

  return socket;
};

export const getSocket = () => socket;
