import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";

export default function RideCard({ ride, onPress }) {
  return (
    <TouchableOpacity style={styles.card} onPress={() => onPress?.(ride)}>
      <View>
        <Text style={styles.title}>
          #{ride.id} • {ride.fare || "—"}
        </Text>
        <Text>
          Pickup:{" "}
          {ride.pickup_address || `${ride.pickup_lat}, ${ride.pickup_lng}`}
        </Text>
        <Text>
          Drop: {ride.drop_address || `${ride.drop_lat}, ${ride.drop_lng}`}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#eee",
    marginBottom: 8,
    backgroundColor: "#fff",
  },
  title: { fontWeight: "700", marginBottom: 6 },
});
