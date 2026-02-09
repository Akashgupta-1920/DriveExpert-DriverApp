// src/api/booking.js
import client from "./client";


export const searchCars = (query) => client.get("/cars/search", { params: query });


export const requestBooking = (payload) => client.post("/bookings/request", payload);


export const getBooking = (bookingId) => client.get(`/bookings/${bookingId}`);


export const confirmPayment = (payload) => client.post("/payments/confirm", payload);


export const cancelBooking = (payload) => client.post("/bookings/cancel", payload);
