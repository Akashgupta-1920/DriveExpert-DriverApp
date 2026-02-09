import React, { useState, useEffect } from "react";
import { View, Text, Button, StyleSheet, Alert } from "react-native";
import api from "../../src/services/api";
import useAuth from "../../src/hooks/useAuth";
import { useRouter } from "expo-router";

export default function ActiveRide() {
  const [ride, setRide] = useState(null);
  const router = useRouter();
  const { user } = useAuth();

  useEffect(() => {
    // fetch current active ride; this is a stub — adapt to your API
    (async () => {
      try {
        const res = await api.get("/driver/active");
        setRide(res.data || null);
      } catch (err) {
        console.error(err);
      }
    })();
  }, []);

  const completeRide = async () => {
    try {
      await api.post("/driver/complete", { rideId: ride.id });
      Alert.alert("Ride completed");
      router.push("/driver/earnings");
    } catch (err) {
      console.error(err);
    }
  };

  if (!ride)
    return (
      <View style={styles.center}>
        <Text>No active ride</Text>
      </View>
    );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Active ride #{ride.id}</Text>
      <Text>Passenger: {ride.passenger_name}</Text>
      <Text>Pickup: {ride.pickup_address}</Text>
      <Text>Drop: {ride.drop_address}</Text>

      <Button title="Complete ride" onPress={completeRide} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 20, marginBottom: 12 },
});
