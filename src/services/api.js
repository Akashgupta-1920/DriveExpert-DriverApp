import axios from "axios";

const api = axios.create({
  baseURL: "https://drivexpert.in/api", 
  timeout: 10000,
});

export const setAuthToken = (token) => {
  if (token) api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
  else delete api.defaults.headers.common["Authorization"];
};

export default api;
