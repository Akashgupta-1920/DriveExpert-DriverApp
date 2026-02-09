import client from "./client";


export const createRazorpayOrder = (payload) => client.post("/payments/create-order", payload);

export const verifyPayment = (payload) => client.post("/payments/verify", payload);

