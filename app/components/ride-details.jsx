// app/driver/ride-details.jsx
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Button,
  StyleSheet,
  Alert,
  ScrollView,
} from "react-native";
import { useSearchParams, useRouter } from "expo-router";
import api from "../../src/services/api";

export default function RideDetails() {
  const { id, data } = useSearchParams();
  const router = useRouter();
  const [ride, setRide] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // If the caller passed full ride data (stringified), use it immediately
    if (data) {
      try {
        const parsed = JSON.parse(data);
        setRide(parsed);
        return;
      } catch (e) {
        // fallthrough to fetch by id if parsing fails
        console.warn("failed to parse ride data param", e);
      }
    }

    // otherwise fetch from server
    if (id) {
      (async () => {
        setLoading(true);
        try {
          const res = await api.get(`/rides/${id}`);
          setRide(res.data);
        } catch (err) {
          console.error("ride fetch error", err);
          Alert.alert("Error", "Unable to load ride details.");
        } finally {
          setLoading(false);
        }
      })();
    }
  }, [id, data]);

  if (loading)
    return (
      <View style={styles.center}>
        <Text>Loading...</Text>
      </View>
    );

  if (!ride)
    return (
      <View style={styles.center}>
        <Text>No details</Text>
      </View>
    );

  const goToAcceptFlow = () => {
    // Example: navigate to an accept confirmation page or do some accept action
    // router.push(`/driver/accept?id=${ride.id}`)
    Alert.alert("Accept", `You accepted ride ${ride.id}`);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Ride #{ride.id ?? "—"}</Text>

      <View style={{ marginVertical: 8 }}>
        <Text style={styles.label}>Passenger</Text>
        <Text style={styles.value}>
          {ride.passenger_name ?? ride.customer_name ?? "-"}
        </Text>
      </View>

      <View style={{ marginVertical: 8 }}>
        <Text style={styles.label}>Pickup</Text>
        <Text style={styles.value}>
          {ride.pickup_address ??
            (ride.pickup_lat && ride.pickup_lng
              ? `${ride.pickup_lat}, ${ride.pickup_lng}`
              : "-")}
        </Text>
      </View>

      <View style={{ marginVertical: 8 }}>
        <Text style={styles.label}>Drop</Text>
        <Text style={styles.value}>
          {ride.drop_address ??
            (ride.drop_lat && ride.drop_lng
              ? `${ride.drop_lat}, ${ride.drop_lng}`
              : "-")}
        </Text>
      </View>

      <View style={{ marginVertical: 8 }}>
        <Text style={styles.label}>Fare</Text>
        <Text style={styles.value}>₹{ride.fare ?? "-"}</Text>
      </View>

      <View style={{ marginTop: 20 }}>
        <Button title="Accept ride" onPress={goToAcceptFlow} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
    backgroundColor: "#fff",
    minHeight: "100%",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  title: { fontSize: 20, fontWeight: "700", marginBottom: 12 },
  label: { fontSize: 12, color: "#666", fontWeight: "700" },
  value: { fontSize: 16, color: "#111", marginTop: 6 },
});
