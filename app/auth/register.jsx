// app/(auth)/register.jsx
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Colors from "../../constant/Colors";
import api from "../../src/services/api";

const FALLBACK = {
  PRIMARY_BG: "#4A90E2",
  CARD_BG: "#FFFFFF",
  CTA: "#2D85F0",
  TEXT_DARK: "#111111",
  MUTED: "#8A8A8F",
};

export default function Register() {
  const router = useRouter();

  const [countryCode, setCountryCode] = useState("+91");
  const [countryFlag, setCountryFlag] = useState("🇮🇳");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const COLORS = {
    PRIMARY_BG: (Colors && Colors.PRIME) || FALLBACK.PRIMARY_BG,
    CARD_BG: (Colors && Colors.WHITE) || FALLBACK.CARD_BG,
    CTA: (Colors && Colors.PRIME) || FALLBACK.CTA,
    TEXT_DARK: (Colors && Colors.BLACK) || FALLBACK.TEXT_DARK,
    MUTED: FALLBACK.MUTED,
  };

  const cycleCountry = () => {
    const list = [
      { code: "+91", flag: "🇮🇳" },
      { code: "+1", flag: "🇺🇸" },
    ];
    const curIndex = list.findIndex((c) => c.code === countryCode);
    const next = list[(curIndex + 1) % list.length];
    setCountryCode(next.code);
    setCountryFlag(next.flag);
  };

  const handleRegister = async () => {
    const trimmedPhone = phone.trim().replace(/\D/g, "");

    if (!name.trim()) {
      Alert.alert("Validation", "Please enter your full name.");
      return;
    }
    if (!trimmedPhone || trimmedPhone.length < 6) {
      Alert.alert("Validation", "Please enter a valid phone number.");
      return;
    }
    if (!password || password.length < 6) {
      Alert.alert("Validation", "Password must be at least 6 characters.");
      return;
    }
    if (!vehicleNumber.trim()) {
      Alert.alert("Validation", "Vehicle number is required.");
      return;
    }

    const fullPhone = `${countryCode}${trimmedPhone}`;
    setLoading(true);

    try {
      console.log("🚀 Register API URL:", `${api.defaults.baseURL}/register`);

      // NOTE: Backend must not require `password_confirmation`. If your backend still enforces
      // Laravel's 'confirmed' validation rule, you will get a 422 and must either re-enable
      // confirm password on the frontend or change backend validation.
      const res = await api.post("/register", {
        name: name.trim(),
        phone: fullPhone,
        password,
        vehicle_number: vehicleNumber.trim(),
        role: "driver", // send the role as driver
      });

      console.log("✅ register res:", res.data);

      Alert.alert("Success", "Account created. Please login.");
      router.replace("/auth/login");
    } catch (err) {
      console.error("❌ register err:", err?.response || err);
      // show backend message if exists
      const serverMessage = err?.response?.data?.message;
      const validationErrors =
        err?.response?.data?.errors &&
        Object.values(err.response.data.errors).flat().join("\n");

      Alert.alert(
        "Register failed",
        serverMessage ||
          validationErrors ||
          "Something went wrong. Please try again."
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
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <View style={[styles.top, { backgroundColor: COLORS.PRIMARY_BG }]}>
          <Text style={styles.logo}>DriveXpert</Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.bottom}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={[styles.title, { color: COLORS.TEXT_DARK }]}>
            Create driver account
          </Text>
          <Text style={[styles.subtitle, { color: COLORS.MUTED }]}>
            Join us — it only takes a minute
          </Text>

          <Text style={[styles.label, { color: COLORS.MUTED }]}>Full name</Text>
          <TextInput
            style={styles.input}
            placeholder="John Doe"
            value={name}
            onChangeText={setName}
          />

          <Text style={[styles.label, { color: COLORS.MUTED }]}>Phone</Text>
          <View style={styles.phoneRow}>
            <TouchableOpacity
              style={styles.countryBtn}
              activeOpacity={0.8}
              onPress={cycleCountry}
            >
              <Text style={styles.countryFlag}>{countryFlag}</Text>
              <Text style={styles.countryCode}>{countryCode}</Text>
            </TouchableOpacity>

            <TextInput
              style={styles.phoneInput}
              placeholder="Enter phone number"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              maxLength={18}
            />
          </View>

          <Text style={[styles.label, { color: COLORS.MUTED }]}>
            Vehicle number
          </Text>
          <TextInput
            style={styles.input}
            placeholder="AB12CD3456"
            value={vehicleNumber}
            onChangeText={setVehicleNumber}
            autoCapitalize="characters"
          />

          <Text style={[styles.label, { color: COLORS.MUTED }]}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Choose a password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <TouchableOpacity
            style={[styles.cta, { backgroundColor: COLORS.PRIMARY_BG }]}
            onPress={handleRegister}
            disabled={loading}
          >
            <Text style={[styles.ctaText, { color: COLORS.CARD_BG }]}>
              {loading ? "Creating…" : "Create account"}
            </Text>
          </TouchableOpacity>

          <View style={styles.footerRow}>
            <Text style={{ color: COLORS.MUTED, fontSize: 12 }}>
              Already have an account?{" "}
              <Text
                style={{ color: COLORS.PRIMARY_BG, fontWeight: "700" }}
                onPress={() => router.push("/auth/login")}
              >
                Login
              </Text>
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  top: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  logo: {
    fontSize: 36,
    fontWeight: "800",
    color: "#fff",
  },
  bottom: {
    flexGrow: 2,
    backgroundColor: "#fff",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 24,
    marginTop: -20,
  },
  title: { fontSize: 22, fontWeight: "700" },
  subtitle: { fontSize: 14, marginTop: 6 },
  label: { marginTop: 18, fontSize: 13, fontWeight: "600" },
  input: {
    borderWidth: 1,
    borderColor: "#eee",
    padding: 12,
    marginTop: 8,
    borderRadius: 10,
    backgroundColor: "#fafafa",
  },
  phoneRow: {
    flexDirection: "row",
    marginTop: 8,
    alignItems: "center",
  },
  countryBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#eee",
    backgroundColor: "#fafafa",
    marginRight: 10,
    minWidth: 100,
  },
  countryFlag: { fontSize: 18, marginRight: 8 },
  countryCode: { fontSize: 14, fontWeight: "600" },
  phoneInput: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: "#f6f6f8",
    fontSize: 16,
  },
  cta: {
    marginTop: 26,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  ctaText: { fontSize: 16, fontWeight: "800" },
  footerRow: { marginTop: 18, alignItems: "center" },
});
