// // app/profile.jsx
// import { Ionicons, MaterialIcons } from "@expo/vector-icons";
// import { useRouter } from "expo-router";
// import { useCallback, useEffect, useState } from "react";
// import {
//   ActivityIndicator,
//   Alert,
//   Image,
//   RefreshControl,
//   SafeAreaView,
//   ScrollView,
//   StyleSheet,
//   Text,
//   TouchableOpacity,
//   View,
// } from "react-native";
// import Colors from "../../constant/Colors";
// import useAuth from "../../src/hooks/useAuth";

// const FALLBACK = {
//   PRIMARY_BG: "#4A90E2",
//   CARD_BG: "#FFFFFF",
//   CTA: "#2D85F0",
//   TEXT_DARK: "#111111",
//   MUTED: "#8A8A8F",
// };

// export default function Profile() {
//   const router = useRouter();
//   const { user, logout, reloadUser, loading: authLoading } = useAuth();

//   const [refreshing, setRefreshing] = useState(false);

//   const COLORS = {
//     PRIMARY_BG: (Colors && Colors.PRIME) || FALLBACK.PRIMARY_BG,
//     CARD_BG: (Colors && Colors.WHITE) || FALLBACK.CARD_BG,
//     CTA: (Colors && Colors.PRIME) || FALLBACK.CTA,
//     TEXT_DARK: (Colors && Colors.BLACK) || FALLBACK.TEXT_DARK,
//     MUTED: FALLBACK.MUTED,
//   };

//   // Debug log the user object so you can inspect what arrived from AuthProvider
//   useEffect(() => {
//     console.log("Profile mounted. user:", user);
//   }, [user]);

//   // If user is missing on mount, try to reload from server
//   useEffect(() => {
//     if (!user && typeof reloadUser === "function") {
//       (async () => {
//         try {
//           console.log("Profile: calling reloadUser on mount");
//           await reloadUser();
//         } catch (e) {
//           console.warn("Profile initial reloadUser error:", e?.message ?? e);
//         }
//       })();
//     }
//   }, [reloadUser, user]);

//   const onRefresh = useCallback(async () => {
//     if (!reloadUser) return;
//     setRefreshing(true);
//     try {
//       console.log("Profile: manual reloadUser()");
//       await reloadUser();
//     } catch (e) {
//       console.warn("Profile onRefresh error:", e?.message ?? e);
//       Alert.alert("Failed", "Could not refresh profile. Try again.");
//     } finally {
//       setRefreshing(false);
//     }
//   }, [reloadUser]);

//   const handleEdit = (screen) => router.push(screen);

//   const handleLogout = () => {
//     Alert.alert("Logout", "Are you sure you want to sign out?", [
//       { text: "Cancel", style: "cancel" },
//       {
//         text: "Logout",
//         style: "destructive",
//         onPress: () => {
//           logout?.();
//           router.replace("/auth/login");
//         },
//       },
//     ]);
//   };

//   if (authLoading) {
//     return (
//       <SafeAreaView style={[styles.safe, { justifyContent: "center" }]}>
//         <ActivityIndicator size="large" color={COLORS.PRIMARY_BG} />
//       </SafeAreaView>
//     );
//   }

//   // Friendly display values reading from merged user object
//   const display = {
//     name: user?.name ?? user?.driver_profile?.name ?? "Unknown driver",
//     phone: user?.phone ?? user?.driver_profile?.phone ?? "-",
//     email: user?.email ?? "-",
//     credits: user?.credits ?? 0,
//     updated_at: user?.updated_at ?? user?.driver_profile?.updated_at ?? null,
//     created_at: user?.created_at ?? user?.driver_profile?.joined_at ?? null,
//     vehicle_number:
//       user?.vehicle_number ??
//       user?.rc_number ??
//       user?.driver_profile?.vehicle_number ??
//       "-",
//     vehicle_model:
//       user?.vehicle_model ?? user?.driver_profile?.vehicle_model ?? "-",
//     rc_number: user?.rc_number ?? user?.driver_profile?.rc_number ?? "-",
//     vehicle_capacity:
//       user?.vehicle_capacity ?? user?.driver_profile?.capacity ?? "-",
//     is_active:
//       user?.is_active ??
//       (user?.account_status ? user.account_status === "active" : false),
//     documents: user?.documents ?? user?.driver_profile?.documents ?? {},
//     avatar: user?.avatar ?? user?.avatar_url ?? null,
//     address: user?.address ?? user?.driver_profile?.address ?? "-",
//   };

//   return (
//     <SafeAreaView style={styles.safe}>
//       <View style={[styles.top, { backgroundColor: COLORS.PRIMARY_BG }]}>
//         <Text style={styles.logo}>Profile</Text>
//       </View>

//       <ScrollView
//         contentContainerStyle={styles.bottom}
//         refreshControl={
//           <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
//         }
//       >
//         {/* Avatar + Basic */}
//         <View style={styles.avatarRow}>
//           <TouchableOpacity
//             onPress={() => router.push("/profile/edit")}
//             activeOpacity={0.8}
//             style={styles.avatarWrapper}
//           >
//             {display.avatar ? (
//               <Image
//                 source={{ uri: display.avatar }}
//                 style={styles.avatarImg}
//               />
//             ) : (
//               <View style={styles.avatar}>
//                 <Ionicons name="person-circle" size={72} color="#aaa" />
//               </View>
//             )}
//             <View style={styles.editAvatarBadge}>
//               <Ionicons name="pencil" size={14} color="#fff" />
//             </View>
//           </TouchableOpacity>

//           <View style={{ flex: 1, marginLeft: 12 }}>
//             <Text style={[styles.name, { color: COLORS.TEXT_DARK }]}>
//               {display.name}
//             </Text>
//             <Text style={[styles.muted, { color: COLORS.MUTED }]}>
//               {display.phone}
//             </Text>
//             <TouchableOpacity
//               onPress={() => handleEdit("/profile/edit")}
//               style={styles.smallEditBtn}
//             >
//               <Text style={{ color: COLORS.PRIMARY_BG, fontWeight: "700" }}>
//                 Edit profile
//               </Text>
//             </TouchableOpacity>
//           </View>
//         </View>

//         {/* Wallet Card */}
//         <View style={styles.card}>
//           <View style={styles.cardHeader}>
//             <View style={styles.headerLeft}>
//               <Ionicons name="wallet-outline" size={20} color="#2D85F0" />
//               <Text style={styles.cardTitle}> Wallet</Text>
//             </View>
//             <TouchableOpacity
//               onPress={() => Alert.alert("Info", "Top-up coming soon!")}
//             >
//               <Text style={styles.editText}>Top Up</Text>
//             </TouchableOpacity>
//           </View>

//           <View style={styles.row}>
//             <Text style={styles.label}>Available Balance</Text>
//             <Text style={[styles.value, { color: "#2D85F0", fontSize: 16 }]}>
//               ₹{display.credits}
//             </Text>
//           </View>

//           <View style={styles.row}>
//             <Text style={styles.label}>Last Updated</Text>
//             <Text style={styles.value}>
//               {display.updated_at
//                 ? new Date(display.updated_at).toLocaleDateString()
//                 : "-"}
//             </Text>
//           </View>
//         </View>

//         {/* Driver details card */}
//         <View style={styles.card}>
//           <View style={styles.cardHeader}>
//             <View style={styles.headerLeft}>
//               <Ionicons name="person" size={18} color="#2D85F0" />
//               <Text style={styles.cardTitle}> Driver details</Text>
//             </View>
//             <TouchableOpacity onPress={() => handleEdit("/profile/edit")}>
//               <Text style={styles.editText}>Edit</Text>
//             </TouchableOpacity>
//           </View>

//           <View style={styles.row}>
//             <Text style={styles.label}>Name</Text>
//             <Text style={styles.value}>{display.name || "-"}</Text>
//           </View>

//           <View style={styles.row}>
//             <Text style={styles.label}>Phone</Text>
//             <Text style={styles.value}>{display.phone}</Text>
//           </View>

//           <View style={styles.row}>
//             <Text style={styles.label}>Email</Text>
//             <Text style={styles.value}>{display.email}</Text>
//           </View>

//           <View style={styles.row}>
//             <Text style={styles.label}>Address</Text>
//             <Text style={styles.value}>{display.address}</Text>
//           </View>
//         </View>

//         {/* Vehicle details card */}
//         <View style={styles.card}>
//           <View style={styles.cardHeader}>
//             <View style={styles.headerLeft}>
//               <MaterialIcons name="directions-car" size={18} color="#2D85F0" />
//               <Text style={styles.cardTitle}> Vehicle details</Text>
//             </View>
//             <TouchableOpacity onPress={() => handleEdit("/profile/edit")}>
//               <Text style={styles.editText}>Edit</Text>
//             </TouchableOpacity>
//           </View>

//           <View style={styles.row}>
//             <Text style={styles.label}>Vehicle number</Text>
//             <Text style={styles.value}>{display.vehicle_number}</Text>
//           </View>

//           <View style={styles.row}>
//             <Text style={styles.label}>Vehicle model</Text>
//             <Text style={styles.value}>{display.vehicle_model}</Text>
//           </View>

//           <View style={styles.row}>
//             <Text style={styles.label}>RC number</Text>
//             <Text style={styles.value}>{display.rc_number}</Text>
//           </View>

//           <View style={styles.row}>
//             <Text style={styles.label}>Capacity</Text>
//             <Text style={styles.value}>{display.vehicle_capacity}</Text>
//           </View>
//         </View>

//         {/* Account & documents */}
//         <View style={styles.card}>
//           <View style={styles.cardHeader}>
//             <View style={styles.headerLeft}>
//               <Ionicons name="wallet" size={18} color="#2D85F0" />
//               <Text style={styles.cardTitle}> Account</Text>
//             </View>
//             <TouchableOpacity onPress={() => handleEdit("/profile/edit")}>
//               <Text style={styles.editText}>Edit</Text>
//             </TouchableOpacity>
//           </View>

//           <View style={styles.row}>
//             <Text style={styles.label}>Account status</Text>
//             <Text style={styles.value}>
//               {display.is_active ? "Active" : "Inactive"}
//             </Text>
//           </View>

//           <View style={styles.row}>
//             <Text style={styles.label}>Joined</Text>
//             <Text style={styles.value}>
//               {display.created_at
//                 ? new Date(display.created_at).toLocaleDateString()
//                 : "-"}
//             </Text>
//           </View>

//           <View style={[styles.section, { marginTop: 12 }]}>
//             <View style={[styles.cardHeader, { marginBottom: 8 }]}>
//               <View style={styles.headerLeft}>
//                 <MaterialIcons name="description" size={16} color="#2D85F0" />
//                 <Text style={styles.cardSubtitle}> Documents</Text>
//               </View>
//               <View />
//             </View>

//             <View style={styles.docRow}>
//               <View style={styles.docBox}>
//                 <Text style={styles.docTitle}>Driver's license</Text>
//                 <Text style={styles.docStatus}>
//                   {display.documents?.license ? "Uploaded" : "Not uploaded"}
//                 </Text>
//               </View>

//               <View style={styles.docBox}>
//                 <Text style={styles.docTitle}>RC / Registration</Text>
//                 <Text style={styles.docStatus}>
//                   {display.documents?.rc ? "Uploaded" : "Not uploaded"}
//                 </Text>
//               </View>
//             </View>

//             <View style={styles.docRow}>
//               <View style={styles.docBox}>
//                 <Text style={styles.docTitle}>Insurance</Text>
//                 <Text style={styles.docStatus}>
//                   {display.documents?.insurance ? "Uploaded" : "Not uploaded"}
//                 </Text>
//               </View>

//               <View style={styles.docBox}>
//                 <Text style={styles.docTitle}>Other</Text>
//                 <Text style={styles.docStatus}>
//                   {display.documents?.other ? "Uploaded" : "Not uploaded"}
//                 </Text>
//               </View>
//             </View>

//             <TouchableOpacity
//               style={styles.uploadBtn}
//               onPress={() => router.push("/profile/edit")}
//             >
//               <Text style={{ color: COLORS.CARD_BG, fontWeight: "700" }}>
//                 Manage documents
//               </Text>
//             </TouchableOpacity>
//           </View>
//         </View>

//         {/* Actions */}
//         <View style={{ marginTop: 20 }}>
//           <TouchableOpacity
//             style={[styles.actionBtn, { backgroundColor: COLORS.PRIMARY_BG }]}
//             onPress={() => router.push("/profile/edit")}
//           >
//             <Text style={styles.actionText}>Change password</Text>
//           </TouchableOpacity>

//           <TouchableOpacity
//             style={[
//               styles.actionBtn,
//               {
//                 backgroundColor: "#fff",
//                 borderWidth: 1,
//                 borderColor: "#eee",
//                 marginTop: 12,
//               },
//             ]}
//             onPress={handleLogout}
//           >
//             <Text style={[styles.actionText, { color: "#111" }]}>Logout</Text>
//           </TouchableOpacity>
//         </View>

//         <View style={{ height: 40 }} />
//       </ScrollView>
//     </SafeAreaView>
//   );
// }

// const styles = StyleSheet.create({
//   safe: { flex: 1, backgroundColor: "#fff" },
//   top: {
//     height: 140,
//     justifyContent: "center",
//     alignItems: "center",
//   },
//   logo: {
//     fontSize: 28,
//     fontWeight: "800",
//     color: "#fff",
//   },

//   bottom: {
//     padding: 20,
//     paddingTop: 12,
//   },

//   avatarRow: {
//     flexDirection: "row",
//     alignItems: "center",
//     marginBottom: 14,
//   },

//   avatarWrapper: {
//     position: "relative",
//   },
//   avatar: {
//     width: 78,
//     height: 78,
//     borderRadius: 78 / 2,
//     backgroundColor: "#f6f6f8",
//     justifyContent: "center",
//     alignItems: "center",
//   },
//   avatarImg: {
//     width: 78,
//     height: 78,
//     borderRadius: 78 / 2,
//     backgroundColor: "#eee",
//   },
//   editAvatarBadge: {
//     position: "absolute",
//     right: -6,
//     bottom: -6,
//     backgroundColor: "#2D85F0",
//     width: 28,
//     height: 28,
//     borderRadius: 28 / 2,
//     justifyContent: "center",
//     alignItems: "center",
//     borderWidth: 2,
//     borderColor: "#fff",
//   },

//   name: { fontSize: 18, fontWeight: "700" },
//   muted: { color: "#888", marginTop: 4 },

//   card: {
//     backgroundColor: "#fff",
//     borderRadius: 12,
//     padding: 14,
//     marginTop: 12,
//     shadowColor: "#000",
//     shadowOpacity: 0.03,
//     shadowRadius: 8,
//     elevation: 1,
//   },
//   cardHeader: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//     marginBottom: 10,
//   },
//   headerLeft: { flexDirection: "row", alignItems: "center" },
//   cardTitle: { fontSize: 16, fontWeight: "700" },
//   editText: { color: "#2D85F0", fontWeight: "700" },
//   cardSubtitle: { fontSize: 14, fontWeight: "700", marginBottom: 8 },

//   row: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     paddingVertical: 8,
//     borderTopWidth: 0,
//   },
//   label: { color: "#666", fontSize: 13, width: "50%" },
//   value: {
//     color: "#111",
//     fontSize: 13,
//     fontWeight: "600",
//     textAlign: "right",
//     width: "50%",
//   },

//   section: { marginTop: 6 },

//   docRow: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     marginBottom: 8,
//   },
//   docBox: {
//     flex: 1,
//     padding: 10,
//     borderRadius: 8,
//     borderWidth: 1,
//     borderColor: "#f0f0f0",
//     marginRight: 8,
//     backgroundColor: "#fafafa",
//   },
//   docTitle: { fontSize: 12, fontWeight: "700" },
//   docStatus: { fontSize: 12, color: "#777", marginTop: 6 },

//   uploadBtn: {
//     marginTop: 10,
//     paddingVertical: 10,
//     borderRadius: 10,
//     alignItems: "center",
//     backgroundColor: "#2D85F0",
//   },

//   smallEditBtn: { marginTop: 10 },

//   actionBtn: {
//     paddingVertical: 14,
//     borderRadius: 12,
//     alignItems: "center",
//     marginBottom: 35,
//   },
//   actionText: { color: "#fff", fontWeight: "700" },
//   walletBalanceRow: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//     paddingVertical: 12,
//     borderBottomWidth: 1,
//     borderColor: "#f0f0f0",
//   },
//   walletLabel: {
//     fontSize: 14,
//     fontWeight: "600",
//     color: "#555",
//   },
//   walletValue: {
//     fontSize: 18,
//     fontWeight: "800",
//     color: "#2D85F0",
//   },
//   topUpBtn: {
//     backgroundColor: "#2D85F0",
//     paddingVertical: 6,
//     paddingHorizontal: 14,
//     borderRadius: 8,
//   },
//   topUpText: {
//     color: "#fff",
//     fontSize: 13,
//     fontWeight: "600",
//   },
// });

// app/profile.jsx
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Colors from "../../constant/Colors";
import useAuth from "../../src/hooks/useAuth";
import api from "../../src/services/api"; // your axios instance

const FALLBACK = {
  PRIMARY_BG: "#4A90E2",
  CARD_BG: "#FFFFFF",
  CTA: "#2D85F0",
  TEXT_DARK: "#111111",
  MUTED: "#8A8A8F",
};

export default function Profile() {
  const router = useRouter();
  const { user, logout, reloadUser, loading: authLoading } = useAuth();

  const [refreshing, setRefreshing] = useState(false);
  const [uploading, setUploading] = useState(false);

  const COLORS = {
    PRIMARY_BG: (Colors && Colors.PRIME) || FALLBACK.PRIMARY_BG,
    CARD_BG: (Colors && Colors.WHITE) || FALLBACK.CARD_BG,
    CTA: (Colors && Colors.PRIME) || FALLBACK.CTA,
    TEXT_DARK: (Colors && Colors.BLACK) || FALLBACK.TEXT_DARK,
    MUTED: FALLBACK.MUTED,
  };

  useEffect(() => {
    console.log("Profile mounted. user:", user);
  }, [user]);

  useEffect(() => {
    if (!user && typeof reloadUser === "function") {
      (async () => {
        try {
          console.log("Profile: calling reloadUser on mount");
          await reloadUser();
        } catch (e) {
          console.warn("Profile initial reloadUser error:", e?.message ?? e);
        }
      })();
    }
  }, [reloadUser, user]);

  const onRefresh = useCallback(async () => {
    if (!reloadUser) return;
    setRefreshing(true);
    try {
      console.log("Profile: manual reloadUser()");
      await reloadUser();
    } catch (e) {
      console.warn("Profile onRefresh error:", e?.message ?? e);
      Alert.alert("Failed", "Could not refresh profile. Try again.");
    } finally {
      setRefreshing(false);
    }
  }, [reloadUser]);

  const handleEdit = (screen) => router.push(screen);

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: () => {
          logout?.();
          router.replace("/auth/login");
        },
      },
    ]);
  };

  if (authLoading) {
    return (
      <SafeAreaView style={[styles.safe, { justifyContent: "center" }]}>
        <ActivityIndicator size="large" color={COLORS.PRIMARY_BG} />
      </SafeAreaView>
    );
  }

  // Friendly display values reading from merged user object
  const display = {
    name: user?.name ?? user?.driver_profile?.name ?? "Unknown driver",
    phone: user?.phone ?? user?.driver_profile?.phone ?? "-",
    email: user?.email ?? "-",
    credits: user?.credits ?? 0,
    updated_at: user?.updated_at ?? user?.driver_profile?.updated_at ?? null,
    created_at: user?.created_at ?? user?.driver_profile?.joined_at ?? null,
    vehicle_number:
      user?.vehicle_number ??
      user?.rc_number ??
      user?.driver_profile?.vehicle_number ??
      "-",
    vehicle_model:
      user?.vehicle_model ?? user?.driver_profile?.vehicle_model ?? "-",
    rc_number: user?.rc_number ?? user?.driver_profile?.rc_number ?? "-",
    vehicle_capacity:
      user?.vehicle_capacity ?? user?.driver_profile?.capacity ?? "-",
    is_active:
      user?.is_active ??
      (user?.account_status ? user.account_status === "active" : false),
    documents: user?.documents ?? user?.driver_profile?.documents ?? {},
    avatar: user?.avatar ?? user?.avatar_url ?? null,
    address: user?.address ?? user?.driver_profile?.address ?? "-",
  };

  // ---------- Upload helpers ----------
  // Build FormData entry from local file object
  const makeFileForFormData = (uri, mimeType = null, name = null) => {
    // RN on Android expects uri starting with file:// ; expo returns correct uri.
    // Use fallback name & mime if missing
    const _name =
      name ||
      uri.split("/").pop() ||
      `file_${Date.now()}.${mimeType?.split("/")?.pop() ?? "jpg"}`;
    const _type =
      mimeType || (name?.includes(".pdf") ? "application/pdf" : "image/jpeg");
    return { uri, name: _name, type: _type };
  };

  const uploadFormData = async (formData, uploadPath = "/profile/upload") => {
    setUploading(true);
    try {
      // axios instance - ensure it sends credentials/token as configured in your api file
      const res = await api.post(uploadPath, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      // refresh user data if provider supports it
      if (typeof reloadUser === "function") {
        try {
          await reloadUser();
        } catch (e) {
          console.warn("reloadUser after upload failed:", e);
        }
      }
      Alert.alert("Upload successful");
      return res;
    } catch (err) {
      console.error("uploadFormData error:", err);
      const srv = err?.response?.data ?? err?.message ?? String(err);
      Alert.alert("Upload failed", String(srv));
      throw err;
    } finally {
      setUploading(false);
    }
  };

  // Pick avatar from camera or gallery
  const pickAvatar = async () => {
    try {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permission required",
          "Camera roll permission is required to pick an image."
        );
        return;
      }

      const pickResult = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
        allowsEditing: true,
        aspect: [1, 1],
      });

      if (pickResult.cancelled) return;

      // on expo, pickResult has uri; in SDK 48+ it may be { assets: [{ uri, type, fileName }] }
      const asset = pickResult.assets ? pickResult.assets[0] : pickResult;
      const file = makeFileForFormData(
        asset.uri,
        asset.type ?? "image/jpeg",
        asset.fileName
      );

      const formData = new FormData();
      formData.append("avatar", file); // server should accept field 'avatar'
      // optionally include user id or other fields
      // formData.append("user_id", String(user?.id ?? ""));

      await uploadFormData(formData, "/profile/upload-avatar"); // adjust endpoint to your API
    } catch (err) {
      console.error("pickAvatar error:", err);
      Alert.alert("Error", "Could not pick or upload avatar.");
    }
  };

  // Take picture with camera (optional)
  const takeAvatarPhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permission required",
          "Camera permission is required to take a photo."
        );
        return;
      }
      const res = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
        allowsEditing: true,
        aspect: [1, 1],
      });
      if (res.cancelled) return;
      const asset = res.assets ? res.assets[0] : res;
      const file = makeFileForFormData(
        asset.uri,
        asset.type ?? "image/jpeg",
        asset.fileName
      );
      const formData = new FormData();
      formData.append("avatar", file);
      await uploadFormData(formData, "/profile/upload-avatar");
    } catch (err) {
      console.error("takeAvatarPhoto error:", err);
      Alert.alert("Error", "Could not take or upload photo.");
    }
  };

  // Pick a document (PDF, image, etc.) and upload
  const pickDocumentAndUpload = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: "*/*",
        copyToCacheDirectory: false,
      });

      if (res.type === "cancel") return;
      // res has { name, size, uri, mimeType } depending on platform
      const uri = res.uri;
      // guess mime type if not present
      const mime =
        res.mimeType ||
        (res.name && res.name.endsWith(".pdf")
          ? "application/pdf"
          : "application/octet-stream");
      const file = makeFileForFormData(uri, mime, res.name);

      const formData = new FormData();
      // server expects fields like documents[] or named keys, adapt as needed
      // Example: append as 'document' (single) or 'documents[]' for multiple
      formData.append("document", file);

      // optionally add doc type
      // formData.append('doc_type', 'rc');

      await uploadFormData(formData, "/profile/upload-document"); // adjust endpoint
    } catch (err) {
      console.error("pickDocumentAndUpload error:", err);
      Alert.alert("Error", "Could not pick or upload document.");
    }
  };

  // remove a request by id locally (kept from your previous code - not used here)
  const handleManageDocuments = () => {
    // For quick flow we open document picker
    pickDocumentAndUpload();
  };

  // ---------- JSX (mostly unchanged, small wiring added) ----------
  return (
    <SafeAreaView style={styles.safe}>
      <View style={[styles.top, { backgroundColor: COLORS.PRIMARY_BG }]}>
        <Text style={styles.logo}>Profile</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.bottom}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Avatar + Basic */}
        <View style={styles.avatarRow}>
          <TouchableOpacity
            onPress={() =>
              Alert.alert("Upload avatar", "Choose source", [
                { text: "Cancel", style: "cancel" },
                { text: "Pick from gallery", onPress: pickAvatar },
                { text: "Take photo", onPress: takeAvatarPhoto },
              ])
            }
            activeOpacity={0.8}
            style={styles.avatarWrapper}
            disabled={uploading}
          >
            {display.avatar ? (
              <Image
                source={{ uri: display.avatar }}
                style={styles.avatarImg}
              />
            ) : (
              <View style={styles.avatar}>
                <Ionicons name="person-circle" size={72} color="#aaa" />
              </View>
            )}
            <View style={styles.editAvatarBadge}>
              {uploading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Ionicons name="pencil" size={14} color="#fff" />
              )}
            </View>
          </TouchableOpacity>

          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={[styles.name, { color: COLORS.TEXT_DARK }]}>
              {display.name}
            </Text>
            <Text style={[styles.muted, { color: COLORS.MUTED }]}>
              {display.phone}
            </Text>
            <TouchableOpacity
              onPress={() => handleEdit("/profile/edit")}
              style={styles.smallEditBtn}
            >
              <Text style={{ color: COLORS.PRIMARY_BG, fontWeight: "700" }}>
                Edit profile
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Wallet Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.headerLeft}>
              <Ionicons name="wallet-outline" size={20} color="#2D85F0" />
              <Text style={styles.cardTitle}> Wallet</Text>
            </View>
            <TouchableOpacity
              onPress={() => Alert.alert("Info", "Top-up coming soon!")}
            >
              <Text style={styles.editText}>Top Up</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Available Balance</Text>
            <Text style={[styles.value, { color: "#2D85F0", fontSize: 16 }]}>
              ₹{display.credits}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Last Updated</Text>
            <Text style={styles.value}>
              {display.updated_at
                ? new Date(display.updated_at).toLocaleDateString()
                : "-"}
            </Text>
          </View>
        </View>

        {/* Driver details, vehicle details, account & documents (unchanged) */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.headerLeft}>
              <Ionicons name="person" size={18} color="#2D85F0" />
              <Text style={styles.cardTitle}> Driver details</Text>
            </View>
            <TouchableOpacity onPress={() => handleEdit("/profile/edit")}>
              <Text style={styles.editText}>Edit</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Name</Text>
            <Text style={styles.value}>{display.name || "-"}</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Phone</Text>
            <Text style={styles.value}>{display.phone}</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Email</Text>
            <Text style={styles.value}>{display.email}</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Address</Text>
            <Text style={styles.value}>{display.address}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.headerLeft}>
              <MaterialIcons name="directions-car" size={18} color="#2D85F0" />
              <Text style={styles.cardTitle}> Vehicle details</Text>
            </View>
            <TouchableOpacity onPress={() => handleEdit("/profile/edit")}>
              <Text style={styles.editText}>Edit</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Vehicle number</Text>
            <Text style={styles.value}>{display.vehicle_number}</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Vehicle model</Text>
            <Text style={styles.value}>{display.vehicle_model}</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>RC number</Text>
            <Text style={styles.value}>{display.rc_number}</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Capacity</Text>
            <Text style={styles.value}>{display.vehicle_capacity}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.headerLeft}>
              <Ionicons name="wallet" size={18} color="#2D85F0" />
              <Text style={styles.cardTitle}> Account</Text>
            </View>
            <TouchableOpacity onPress={() => handleEdit("/profile/edit")}>
              <Text style={styles.editText}>Edit</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Account status</Text>
            <Text style={styles.value}>
              {display.is_active ? "Active" : "Inactive"}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Joined</Text>
            <Text style={styles.value}>
              {display.created_at
                ? new Date(display.created_at).toLocaleDateString()
                : "-"}
            </Text>
          </View>

          <View style={[styles.section, { marginTop: 12 }]}>
            <View style={[styles.cardHeader, { marginBottom: 8 }]}>
              <View style={styles.headerLeft}>
                <MaterialIcons name="description" size={16} color="#2D85F0" />
                <Text style={styles.cardSubtitle}> Documents</Text>
              </View>
              <View />
            </View>

            <View style={styles.docRow}>
              <View style={styles.docBox}>
                <Text style={styles.docTitle}>Driver's license</Text>
                <Text style={styles.docStatus}>
                  {display.documents?.license ? "Uploaded" : "Not uploaded"}
                </Text>
              </View>

              <View style={styles.docBox}>
                <Text style={styles.docTitle}>RC / Registration</Text>
                <Text style={styles.docStatus}>
                  {display.documents?.rc ? "Uploaded" : "Not uploaded"}
                </Text>
              </View>
            </View>

            <View style={styles.docRow}>
              <View style={styles.docBox}>
                <Text style={styles.docTitle}>Insurance</Text>
                <Text style={styles.docStatus}>
                  {display.documents?.insurance ? "Uploaded" : "Not uploaded"}
                </Text>
              </View>

              <View style={styles.docBox}>
                <Text style={styles.docTitle}>Other</Text>
                <Text style={styles.docStatus}>
                  {display.documents?.other ? "Uploaded" : "Not uploaded"}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.uploadBtn}
              onPress={handleManageDocuments}
              disabled={uploading}
            >
              {uploading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={{ color: COLORS.CARD_BG, fontWeight: "700" }}>
                  Manage documents
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Actions */}
        <View style={{ marginTop: 20 }}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: COLORS.PRIMARY_BG }]}
            onPress={() => router.push("/profile/edit")}
          >
            <Text style={styles.actionText}>Change password</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.actionBtn,
              {
                backgroundColor: "#fff",
                borderWidth: 1,
                borderColor: "#eee",
                marginTop: 12,
              },
            ]}
            onPress={handleLogout}
          >
            <Text style={[styles.actionText, { color: "#111" }]}>Logout</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// styles (unchanged)
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  top: {
    height: 140,
    justifyContent: "center",
    alignItems: "center",
  },
  logo: {
    fontSize: 28,
    fontWeight: "800",
    color: "#fff",
  },

  bottom: {
    padding: 20,
    paddingTop: 12,
  },

  avatarRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },

  avatarWrapper: {
    position: "relative",
  },
  avatar: {
    width: 78,
    height: 78,
    borderRadius: 78 / 2,
    backgroundColor: "#f6f6f8",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarImg: {
    width: 78,
    height: 78,
    borderRadius: 78 / 2,
    backgroundColor: "#eee",
  },
  editAvatarBadge: {
    position: "absolute",
    right: -6,
    bottom: -6,
    backgroundColor: "#2D85F0",
    width: 28,
    height: 28,
    borderRadius: 28 / 2,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },

  name: { fontSize: 18, fontWeight: "700" },
  muted: { color: "#888", marginTop: 4 },

  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    marginTop: 12,
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  headerLeft: { flexDirection: "row", alignItems: "center" },
  cardTitle: { fontSize: 16, fontWeight: "700" },
  editText: { color: "#2D85F0", fontWeight: "700" },
  cardSubtitle: { fontSize: 14, fontWeight: "700", marginBottom: 8 },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderTopWidth: 0,
  },
  label: { color: "#666", fontSize: 13, width: "50%" },
  value: {
    color: "#111",
    fontSize: 13,
    fontWeight: "600",
    textAlign: "right",
    width: "50%",
  },

  section: { marginTop: 6 },

  docRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  docBox: {
    flex: 1,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#f0f0f0",
    marginRight: 8,
    backgroundColor: "#fafafa",
  },
  docTitle: { fontSize: 12, fontWeight: "700" },
  docStatus: { fontSize: 12, color: "#777", marginTop: 6 },

  uploadBtn: {
    marginTop: 10,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
    backgroundColor: "#2D85F0",
  },

  smallEditBtn: { marginTop: 10 },

  actionBtn: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 35,
  },
  actionText: { color: "#fff", fontWeight: "700" },
  walletBalanceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: "#f0f0f0",
  },
  walletLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#555",
  },
  walletValue: {
    fontSize: 18,
    fontWeight: "800",
    color: "#2D85F0",
  },
  topUpBtn: {
    backgroundColor: "#2D85F0",
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  topUpText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
  },
});
