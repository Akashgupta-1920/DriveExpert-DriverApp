// app/_layout.tsx
import React from "react";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Platform } from "react-native";

// Taxi app theme colors (adjust if you have Colors.js)
const COLORS = {
  ACTIVE: "#C8E600", // bright taxi green-yellow
  INACTIVE: "#888", // muted gray
  BG: "#fff", // white background for tab
};

export default function RootLayout() {
  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: COLORS.ACTIVE,
        tabBarInactiveTintColor: COLORS.INACTIVE,
        tabBarStyle: {
          position: "absolute",
          height: 70,
          left: 16,
          right: 16,
          bottom: 16,
          borderRadius: 18,
          backgroundColor: COLORS.BG,
          elevation: 6,
          shadowColor: "#000",
          shadowOpacity: 0.08,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 4 },
          paddingHorizontal: 12,
          paddingTop: 8,
        },
        tabBarIcon: ({ color, size, focused }) => {
          const name = route.name?.toLowerCase() ?? "";

          if (
            name.endsWith("/home") ||
            name === "driver/home" ||
            name === "home"
          ) {
            return (
              <Ionicons
                name={focused ? "car" : "car-outline"} // taxi-style
                size={28}
                color={color}
              />
            );
          }
          if (
            name.endsWith("/map") ||
            name === "driver/map" ||
            name === "map"
          ) {
            return (
              <Ionicons
                name={focused ? "map" : "map-outline"}
                size={28}
                color={color}
              />
            );
          }
          if (
            name.endsWith("/history") ||
            name === "driver/history" ||
            name === "history"
          ) {
            return (
              <Ionicons
                name={focused ? "time" : "time-outline"}
                size={28}
                color={color}
              />
            );
          }
          // default = profile
          return (
            <Ionicons
              name={focused ? "person" : "person-outline"}
              size={28}
              color={color}
            />
          );
        },
      })}
    >
      {/* Tab screens - names must match files/folders under app/ */}
      <Tabs.Screen name="driver/home" options={{ title: "Home" }} />
      <Tabs.Screen name="driver/map" options={{ title: "Map" }} />
      <Tabs.Screen name="driver/history" options={{ title: "History" }} />
      <Tabs.Screen name="driver/profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}
