// app/profile/edit-driver.jsx
import React, { useState, useEffect } from "react";
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import useAuth from "../../src/hooks/useAuth";
import api from "../../src/services/api";
import Colors from "../../constant/Colors";

const FALLBACK = {
  PRIMARY_BG: "#4A90E2",
  MUTED: "#8A8A8F",
  CARD_BG: "#fff",
  TEXT_DARK: "#111",
};

export default function EditDriver() {
  const router = useRouter();
  const { user, token, signIn } = useAuth();

  const [name, setName] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");

  // vehicle
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [vehicleModel, setVehicleModel] = useState("");
  const [rcNumber, setRcNumber] = useState("");
  const [vehicleCapacity, setVehicleCapacity] = useState("");

  const [loading, setLoading] = useState(false);

  const COLORS = {
    PRIMARY_BG: (Colors && Colors.PRIME) || FALLBACK.PRIMARY_BG,
    CARD_BG: (Colors && Colors.WHITE) || FALLBACK.CARD_BG,
    TEXT_DARK: (Colors && Colors.BLACK) || FALLBACK.TEXT_DARK,
    MUTED: (Colors && Colors.MUTED) || FALLBACK.MUTED,
  };

  useEffect(() => {
    if (user) {
      // split phone if stored as "+91xxxxxxxx"
      if (user.phone && user.phone.startsWith("+")) {
        // naive split: country code up to first non-digit after plus (best-effort)
        const match = user.phone.match(/^(\+\d{1,4})(.*)$/);
        if (match) {
          setCountryCode(match[1]);
          setPhone(match[2] || "");
        } else {
          setPhone(user.phone);
        }
      } else {
        setPhone(user.phone || "");
      }

      setName(user.name || "");
      setEmail(user.email || "");
      setAddress(user.address || "");
      setVehicleNumber(user.vehicle_number || "");
      setVehicleModel(user.vehicle_model || "");
      setRcNumber(user.rc_number || "");
      setVehicleCapacity(
        user.vehicle_capacity ? String(user.vehicle_capacity) : ""
      );
    }
  }, [user]);

  const cycleCountry = () => {
    const list = [
      { code: "+91", flag: "🇮🇳" },
      { code: "+1", flag: "🇺🇸" },
      { code: "+44", flag: "🇬🇧" },
    ];
    const curIndex = list.findIndex((c) => c.code === countryCode);
    const next = list[(curIndex + 1) % list.length];
    setCountryCode(next.code);
  };

  const validate = () => {
    if (!name.trim()) {
      Alert.alert("Validation", "Please enter your full name.");
      return false;
    }
    const trimmedPhone = phone.trim().replace(/\D/g, "");
    if (!trimmedPhone || trimmedPhone.length < 6) {
      Alert.alert("Validation", "Please enter a valid phone number.");
      return false;
    }
    if (email && !/^\S+@\S+\.\S+$/.test(email)) {
      Alert.alert("Validation", "Please enter a valid email address.");
      return false;
    }
    return true;
  };

  const handleSave = async () => {
    if (!validate()) return;

    const payload = {
      name: name.trim(),
      phone: `${countryCode}${phone.trim().replace(/\D/g, "")}`,
      email: email.trim() || null,
      address: address.trim() || null,
      vehicle_number: vehicleNumber.trim() || null,
      vehicle_model: vehicleModel.trim() || null,
      rc_number: rcNumber.trim() || null,
      vehicle_capacity: vehicleCapacity ? Number(vehicleCapacity) : null,
    };

    setLoading(true);
    try {
      // <-- Adjust this endpoint to match your backend if needed -->
      const res = await api.put("/auth/profile", payload);

      // Assume API returns updated user object in res.data.user (adjust if different)
      const updatedUser = res?.data?.user || { ...user, ...payload };

      // Update stored user so rest of app sees updated data.
      // signIn expects (token, user) — we reuse existing token from hook.
      if (signIn && token) {
        await signIn(token, updatedUser);
      } else {
        // fallback: try to store to AsyncStorage directly (optional)
        // import AsyncStorage if you want to do this here.
      }

      Alert.alert("Success", "Profile updated.");
      router.replace("/profile"); // go back to profile
    } catch (err) {
      console.error("update profile err:", err);
      Alert.alert(
        "Update failed",
        err?.response?.data?.message || "Could not update profile. Try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <View style={[styles.top, { backgroundColor: COLORS.PRIMARY_BG }]}>
          <Text style={styles.logo}>Edit details</Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.bottom}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={[styles.sectionTitle, { color: COLORS.TEXT_DARK }]}>
            Driver details
          </Text>

          <Text style={styles.label}>Full name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            returnKeyType="next"
          />

          <Text style={[styles.label, { marginTop: 12 }]}>Phone</Text>
          <View style={styles.phoneRow}>
            <TouchableOpacity style={styles.countryBtn} onPress={cycleCountry}>
              <Text style={styles.countryCode}>{countryCode}</Text>
              <Ionicons name="chevron-down" size={14} color="#666" />
            </TouchableOpacity>
            <TextInput
              style={styles.phoneInput}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              placeholder="Enter phone number"
              maxLength={18}
            />
          </View>

          <Text style={styles.label}>Email (optional)</Text>
          <TextInput
            style={styles.input}
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />

          <Text style={styles.label}>Address</Text>
          <TextInput
            style={[styles.input, { minHeight: 80 }]}
            multiline
            value={address}
            onChangeText={setAddress}
          />

          <Text
            style={[
              styles.sectionTitle,
              { marginTop: 18, color: COLORS.TEXT_DARK },
            ]}
          >
            Vehicle details
          </Text>

          <Text style={styles.label}>Vehicle number</Text>
          <TextInput
            style={styles.input}
            value={vehicleNumber}
            onChangeText={setVehicleNumber}
            autoCapitalize="characters"
          />

          <Text style={styles.label}>Vehicle model</Text>
          <TextInput
            style={styles.input}
            value={vehicleModel}
            onChangeText={setVehicleModel}
          />

          <Text style={styles.label}>RC number</Text>
          <TextInput
            style={styles.input}
            value={rcNumber}
            onChangeText={setRcNumber}
          />

          <Text style={styles.label}>Capacity (optional)</Text>
          <TextInput
            style={styles.input}
            value={vehicleCapacity}
            onChangeText={(t) => setVehicleCapacity(t.replace(/[^0-9]/g, ""))}
            keyboardType="numeric"
            placeholder="e.g. 1000 (kg)"
          />

          <TouchableOpacity
            style={[styles.cta, { backgroundColor: COLORS.PRIMARY_BG }]}
            onPress={handleSave}
            disabled={loading}
          >
            <Text style={styles.ctaText}>
              {loading ? "Saving…" : "Save changes"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.secondaryBtn]}
            onPress={() => router.push("/profile/documents")}
          >
            <Text style={{ color: COLORS.PRIMARY_BG, fontWeight: "700" }}>
              Manage documents
            </Text>
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  top: { height: 120, justifyContent: "center", alignItems: "center" },
  logo: { fontSize: 22, fontWeight: "800", color: "#fff" },

  bottom: { padding: 20 },

  sectionTitle: { fontSize: 16, fontWeight: "700", marginBottom: 8 },

  label: { fontSize: 13, color: "#666", marginTop: 8, marginBottom: 6 },

  input: {
    borderWidth: 1,
    borderColor: "#eee",
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#fafafa",
  },

  phoneRow: { flexDirection: "row", alignItems: "center" },
  countryBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#eee",
    backgroundColor: "#fafafa",
    marginRight: 10,
    minWidth: 90,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  countryCode: { fontWeight: "700" },
  phoneInput: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: "#f6f6f8",
    fontSize: 16,
  },

  cta: {
    marginTop: 20,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  ctaText: { color: "#fff", fontWeight: "800", fontSize: 16 },

  secondaryBtn: {
    marginTop: 12,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#eee",
    backgroundColor: "#fff",
  },
});
