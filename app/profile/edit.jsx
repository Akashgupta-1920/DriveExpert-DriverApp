// import { Ionicons } from "@expo/vector-icons";
// import * as DocumentPicker from "expo-document-picker";
// import * as FileSystem from "expo-file-system";
// import * as ImagePicker from "expo-image-picker";
// import * as Location from "expo-location";
// import { useRouter } from "expo-router";
// import { useEffect, useState } from "react";
// import {
//   ActivityIndicator,
//   Alert,
//   Image,
//   KeyboardAvoidingView,
//   Platform,
//   SafeAreaView,
//   ScrollView,
//   StyleSheet,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   View,
// } from "react-native";
// import Colors from "../../constant/Colors";
// import useAuth from "../../src/hooks/useAuth";
// import api from "../../src/services/api";
// import { getAuth } from "../../src/storage/authStorage"; // ✅ import at top

// // Optional: add your Google API key for reverse geocoding (address autofill)
// const GOOGLE_API_KEY = ""; // put your key here or leave empty

// export default function EditProfile() {
//   const router = useRouter();
//   const { user, updateUser } = useAuth();

//   // User fields
//   const [name, setName] = useState(user?.name ?? "");
//   const [phone, setPhone] = useState(user?.phone ?? "");
//   const [email, setEmail] = useState(user?.email ?? "");
//   const [address, setAddress] = useState(user?.address ?? "");

//   // Coordinates (manual or auto)
//   const [currentLat, setCurrentLat] = useState("");
//   const [currentLng, setCurrentLng] = useState("");
//   // keep legacy variations if needed by other code/backends
//   const [currentLet, setCurrentLet] = useState("");
//   const [currentLong, setCurrentLong] = useState("");

//   // Profile photo (string url or local file object)
//   const [profilePhoto, setProfilePhoto] = useState(user?.photo ?? null);

//   // Vehicle fields
//   const [vehicleNumber, setVehicleNumber] = useState(
//     user?.vehicle_number ?? ""
//   );
//   const [vehicleModel, setVehicleModel] = useState(user?.vehicle_model ?? "");
//   const [rcNumber, setRcNumber] = useState(user?.rc_number ?? "");
//   const [vehicleCapacity, setVehicleCapacity] = useState(
//     user?.vehicle_capacity ?? ""
//   );

//   // Documents
//   const [license, setLicense] = useState(null);
//   const [rc, setRc] = useState(null);
//   const [insurance, setInsurance] = useState(null);
//   const [otherDoc, setOtherDoc] = useState(null);

//   const [submitting, setSubmitting] = useState(false);
//   const [activeField, setActiveField] = useState(null);
//   const [locating, setLocating] = useState(false);

//   // Helpers
//   const inferMimeFromName = (name) => {
//     const ext = (name || "").split(".").pop()?.toLowerCase();
//     if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
//     if (ext === "png") return "image/png";
//     if (ext === "pdf") return "application/pdf";
//     return "application/octet-stream";
//   };

//   const ensureFileIsAccessible = async (file) => {
//     if (!file || !file.uri) return null;
//     let uri = file.uri;

//     // On Android content:// URIs, copy to cache for FormData usage
//     if (Platform.OS === "android" && uri.startsWith("content://")) {
//       try {
//         const fileName =
//           file.name || uri.split("/").pop() || `file_${Date.now()}`;
//         const dest = `${FileSystem.cacheDirectory}${fileName}`;
//         await FileSystem.copyAsync({ from: uri, to: dest });
//         return { ...file, uri: dest, name: fileName };
//       } catch (e) {
//         console.warn("Could not copy content uri to cache:", e);
//         return file; // fallback
//       }
//     }

//     return file;
//   };

//   // Pick image from gallery
//   const pickImage = async (setter) => {
//     try {
//       const { status } =
//         await ImagePicker.requestMediaLibraryPermissionsAsync();
//       if (status !== "granted") {
//         Alert.alert(
//           "Permission required",
//           "Permission to access photos is required."
//         );
//         return;
//       }

//       const res = await ImagePicker.launchImageLibraryAsync({
//         mediaTypes: ImagePicker.MediaTypeOptions.Images,
//         quality: 0.9,
//         allowsEditing: true,
//         aspect: [1, 1],
//       });

//       const asset = res.assets ? res.assets[0] : res;
//       if (!asset) return;

//       const name =
//         asset.fileName ||
//         asset.uri.split("/").pop() ||
//         `image_${Date.now()}.jpg`;
//       const mime =
//         asset.type || asset.mimeType || inferMimeFromName(name) || "image/jpeg";
//       const file = { uri: asset.uri, name, mimeType: mime };
//       setter(file);
//     } catch (err) {
//       console.error("pickImage error:", err);
//       Alert.alert("Error", "Could not pick image.");
//     }
//   };

//   // Pick a document (pdf/image/other)
//   const pickDoc = async (setter) => {
//     try {
//       const res = await DocumentPicker.getDocumentAsync({
//         type: "*/*",
//         copyToCacheDirectory: true,
//       });
//       const asset = res.assets ? res.assets[0] : res;
//       if (!asset) return;
//       const file = {
//         uri: asset.uri,
//         name: asset.name,
//         mimeType: asset.mimeType || inferMimeFromName(asset.name),
//       };
//       setter(file);
//     } catch (err) {
//       console.error("pickDoc error:", err);
//       Alert.alert("Error", "Could not pick document.");
//     }
//   };

//   const removeFile = (setter) => {
//     Alert.alert("Remove file", "Are you sure you want to remove this file?", [
//       { text: "Cancel", style: "cancel" },
//       { text: "Remove", onPress: () => setter(null), style: "destructive" },
//     ]);
//   };

//   const FilePreview = ({ file, onRemove }) => {
//     if (!file) {
//       return (
//         <View style={styles.noFileContainer}>
//           <Text style={styles.noFileText}>No file selected</Text>
//         </View>
//       );
//     }

//     const uri = typeof file === "string" ? file : file.uri;
//     const name =
//       typeof file === "string" ? file.split("/").pop() || "file" : file.name;
//     const mime =
//       typeof file === "string"
//         ? inferMimeFromName(name)
//         : file.mimeType || inferMimeFromName(name);

//     return (
//       <View style={styles.filePreviewContainer}>
//         {mime?.startsWith?.("image") ? (
//           <Image source={{ uri }} style={styles.fileImagePreview} />
//         ) : (
//           <View style={styles.fileDocPreview}>
//             <Ionicons name="document-text" size={24} color={Colors.PRIME} />
//           </View>
//         )}

//         <View style={styles.fileInfo}>
//           <Text style={styles.fileName} numberOfLines={1}>
//             {name}
//           </Text>
//           <TouchableOpacity onPress={onRemove} style={styles.removeBtn}>
//             <Ionicons name="close-circle" size={20} color="#ff3b30" />
//           </TouchableOpacity>
//         </View>
//       </View>
//     );
//   };

//   const looksNumeric = (s) => {
//     if (s === null || s === undefined) return false;
//     const n = Number(String(s).trim());
//     return !Number.isNaN(n) && isFinite(n);
//   };

//   // Fill coordinates from device GPS and optionally reverse-geocode address
//   const fillLocationFromDevice = async () => {
//     setLocating(true);
//     try {
//       const { status } = await Location.requestForegroundPermissionsAsync();
//       if (status !== "granted") {
//         Alert.alert(
//           "Permission required",
//           "Location permission is required to get your current coordinates."
//         );
//         setLocating(false);
//         return;
//       }

//       const pos = await Location.getCurrentPositionAsync({
//         accuracy: Location.Accuracy.Highest,
//       });
//       const lat = pos.coords.latitude;
//       const lng = pos.coords.longitude;

//       // Fill both naming variants
//       setCurrentLat(String(lat));
//       setCurrentLng(String(lng));
//       setCurrentLet(String(lat));
//       setCurrentLong(String(lng));

//       // Reverse geocode to get address if key provided and address is empty
//       if (
//         GOOGLE_API_KEY &&
//         GOOGLE_API_KEY.length > 5 &&
//         (!address || address.trim() === "")
//       ) {
//         try {
//           const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${GOOGLE_API_KEY}`;
//           const r = await fetch(url);
//           const data = await r.json();
//           if (data.status === "OK" && data.results?.length) {
//             setAddress(data.results[0].formatted_address);
//           } else {
//             console.warn(
//               "Reverse geocode failed:",
//               data.status,
//               data.error_message
//             );
//           }
//         } catch (e) {
//           console.warn("Reverse geocode error:", e);
//         }
//       }

//       Alert.alert("Location set", `Latitude: ${lat}\nLongitude: ${lng}`);
//     } catch (err) {
//       console.error("fillLocationFromDevice error:", err);
//       Alert.alert("Error", "Could not get current location.");
//     } finally {
//       setLocating(false);
//     }
//   };

//   const addFileToFormData = async (file, fieldName, formData) => {
//     if (!file) return;
//     if (typeof file === "string") return; // already a URL
//     const accessible = await ensureFileIsAccessible(file);
//     const fileExt =
//       accessible.name?.split(".").pop() ||
//       accessible.uri?.split(".").pop() ||
//       "jpg";
//     const fileName =
//       accessible.name || `file_${Date.now()}.${fileExt}`.replace(/\?.*$/, "");
//     const mimeType = accessible.mimeType || inferMimeFromName(fileName);
//     formData.append(fieldName, {
//       uri: accessible.uri,
//       name: fileName,
//       type: mimeType,
//     });
//   };

//   const handleSave = async () => {
//     if (!name.trim() || !phone.trim()) {
//       Alert.alert("Validation", "Name and phone are required.");
//       return;
//     }

//     const auth = await getAuth();
//     const token = auth?.token;
//     if (!token) {
//       Alert.alert("Not signed in", "You must be signed in to update profile.", [
//         { text: "OK", onPress: () => router.push("/auth/login") },
//       ]);
//       return;
//     }

//     setSubmitting(true);

//     try {
//       const formData = new FormData();

//       // text fields
//       formData.append("name", name.trim());
//       formData.append("phone", phone.trim());
//       formData.append("email", email.trim());
//       formData.append("address", address.trim());
//       formData.append("vehicle_number", vehicleNumber.trim());
//       formData.append("vehicle_model", vehicleModel.trim());
//       formData.append("rc_number", rcNumber.trim());
//       formData.append("capacity", vehicleCapacity.trim());

//       // append coordinates using backend expected keys
//       if (looksNumeric(currentLat))
//         formData.append("current_lat", String(currentLat).trim());
//       if (looksNumeric(currentLng))
//         formData.append("current_lng", String(currentLng).trim());

//       // also append legacy keys for redundancy (if your backend previously used them)
//       if (looksNumeric(currentLet))
//         formData.append("current_let", String(currentLet).trim());
//       if (looksNumeric(currentLong))
//         formData.append("current_long", String(currentLong).trim());

//       // files
//       await addFileToFormData(profilePhoto, "avatar", formData);
//       await addFileToFormData(license, "license_file", formData);
//       await addFileToFormData(rc, "rc_file", formData);
//       await addFileToFormData(insurance, "insurance_file", formData);
//       await addFileToFormData(otherDoc, "other", formData);

//       const headers = {
//         Accept: "application/json",
//         "Content-Type": "multipart/form-data",
//         Authorization: `Bearer ${token}`,
//       };

//       console.log("Sending profile update (includes coords):", {
//         current_lat: currentLat,
//         current_lng: currentLng,
//       });

//       const res = await api.post("/driver/profile/update", formData, {
//         headers,
//       });

//       if (res?.data?.driver_profile && typeof updateUser === "function") {
//         updateUser(res.data.driver_profile);
//       }

//       Alert.alert("Success", "Profile updated successfully!");
//       router.back();
//     } catch (err) {
//       console.error("Profile update error:", err?.response || err);
//       const msg =
//         err?.response?.data?.message ||
//         (err?.response?.data?.errors &&
//           Object.values(err.response.data.errors).flat().join("\n")) ||
//         err.message ||
//         "Something went wrong.";
//       Alert.alert("Update failed", msg);
//     } finally {
//       setSubmitting(false);
//     }
//   };

//   // Initialize local state from user object
//   useEffect(() => {
//     if (!user) return;
//     setName(user.name ?? "");
//     setPhone(user.phone ?? "");
//     setEmail(user.email ?? "");
//     setAddress(user.address ?? "");
//     setVehicleNumber(user.vehicle_number ?? "");
//     setVehicleModel(user.vehicle_model ?? "");
//     setRcNumber(user.rc_number ?? "");
//     setVehicleCapacity(user.vehicle_capacity ?? "");
//     setProfilePhoto(user.photo ?? null);

//     // accept various possible key names returned from backend
//     if (user.current_lat) setCurrentLat(String(user.current_lat));
//     if (user.current_lng) setCurrentLng(String(user.current_lng));
//     if (user.current_let && !user.current_lat)
//       setCurrentLat(String(user.current_let));
//     if (user.current_long && !user.current_lng)
//       setCurrentLng(String(user.current_long));
//     if (user.current_lat && !currentLet)
//       setCurrentLet(String(user.current_lat));
//     if (user.current_lng && !currentLong)
//       setCurrentLong(String(user.current_lng));
//   }, [user]);

//   return (
//     <SafeAreaView style={styles.safe}>
//       <KeyboardAvoidingView
//         style={styles.container}
//         behavior={Platform.OS === "ios" ? "padding" : "height"}
//         keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
//       >
//         <View style={styles.header}>
//           <TouchableOpacity
//             onPress={() => router.back()}
//             style={styles.backButton}
//           >
//             <Ionicons name="arrow-back" size={24} color={Colors.PRIME} />
//           </TouchableOpacity>
//           <Text style={styles.title}>Edit Profile</Text>
//           <View style={styles.headerRight} />
//         </View>

//         <ScrollView
//           contentContainerStyle={styles.scrollContent}
//           showsVerticalScrollIndicator={false}
//           keyboardShouldPersistTaps="handled"
//         >
//           {/* Profile photo */}
//           <View style={styles.photoSection}>
//             <TouchableOpacity onPress={() => pickImage(setProfilePhoto)}>
//               {profilePhoto ? (
//                 <Image
//                   source={{
//                     uri:
//                       typeof profilePhoto === "string"
//                         ? profilePhoto
//                         : profilePhoto.uri,
//                   }}
//                   style={styles.profilePhoto}
//                 />
//               ) : (
//                 <View style={styles.photoPlaceholder}>
//                   <Ionicons name="camera" size={32} color={Colors.PRIME} />
//                   <Text style={styles.photoPlaceholderText}>Upload Photo</Text>
//                 </View>
//               )}
//             </TouchableOpacity>
//             {profilePhoto && typeof profilePhoto !== "string" && (
//               <TouchableOpacity
//                 onPress={() => removeFile(setProfilePhoto)}
//                 style={{ marginTop: 6 }}
//               >
//                 <Text style={{ color: "#ff3b30", fontWeight: "600" }}>
//                   Remove
//                 </Text>
//               </TouchableOpacity>
//             )}
//           </View>

//           {/* Coordinates block */}
//           <View style={[styles.card, { marginBottom: 12 }]}>
//             <Text
//               style={{ fontWeight: "700", marginBottom: 8, color: "#34495e" }}
//             >
//               Driver Coordinates (optional)
//             </Text>

//             <View style={{ flexDirection: "row", gap: 8 }}>
//               <TextInput
//                 placeholder="current_lat"
//                 value={currentLat}
//                 onChangeText={setCurrentLat}
//                 keyboardType="numeric"
//                 style={[
//                   styles.input,
//                   { flex: 1, marginRight: 8 },
//                   activeField === "currentLat" && styles.inputFocused,
//                 ]}
//                 onFocus={() => setActiveField("currentLat")}
//                 onBlur={() => setActiveField(null)}
//               />
//               <TextInput
//                 placeholder="current_lng"
//                 value={currentLng}
//                 onChangeText={setCurrentLng}
//                 keyboardType="numeric"
//                 style={[
//                   styles.input,
//                   { flex: 1 },
//                   activeField === "currentLng" && styles.inputFocused,
//                 ]}
//                 onFocus={() => setActiveField("currentLng")}
//                 onBlur={() => setActiveField(null)}
//               />
//             </View>

//             <View style={{ flexDirection: "row", marginTop: 10, gap: 8 }}>
//               <TouchableOpacity
//                 style={[
//                   styles.documentButton,
//                   { flex: 0.6, backgroundColor: Colors.PRIME },
//                 ]}
//                 onPress={fillLocationFromDevice}
//                 disabled={locating}
//               >
//                 {locating ? (
//                   <ActivityIndicator color="#fff" />
//                 ) : (
//                   <>
//                     <Ionicons name="location" size={16} color="#fff" />
//                     <Text
//                       style={[
//                         styles.documentButtonText,
//                         { color: "#fff", marginLeft: 8 },
//                       ]}
//                     >
//                       Use my location
//                     </Text>
//                   </>
//                 )}
//               </TouchableOpacity>

//               <TouchableOpacity
//                 style={[
//                   styles.documentButtonOutline,
//                   { flex: 0.4, justifyContent: "center", alignItems: "center" },
//                 ]}
//                 onPress={() => {
//                   setCurrentLat("");
//                   setCurrentLng("");
//                   setCurrentLet("");
//                   setCurrentLong("");
//                 }}
//               >
//                 <Text style={styles.documentButtonOutlineText}>Clear</Text>
//               </TouchableOpacity>
//             </View>

//             <Text style={{ marginTop: 8, color: "#777", fontSize: 12 }}>
//               Tap <Text style={{ fontWeight: "700" }}>Use my location</Text> to
//               automatically fill lat & lng (address autofill requires Google API
//               key).
//             </Text>
//           </View>

//           {/* Driver info */}
//           <View style={styles.card}>
//             <View style={styles.cardHeader}>
//               <Ionicons name="person" size={20} color={Colors.PRIME} />
//               <Text style={styles.sectionTitle}>Driver Information</Text>
//             </View>

//             <View style={styles.inputContainer}>
//               <Text style={styles.inputLabel}>Full Name *</Text>
//               <TextInput
//                 style={[
//                   styles.input,
//                   activeField === "name" && styles.inputFocused,
//                 ]}
//                 placeholder="Enter your full name"
//                 value={name}
//                 onChangeText={setName}
//                 onFocus={() => setActiveField("name")}
//                 onBlur={() => setActiveField(null)}
//               />
//             </View>

//             <View style={styles.inputContainer}>
//               <Text style={styles.inputLabel}>Phone Number *</Text>
//               <TextInput
//                 style={[
//                   styles.input,
//                   activeField === "phone" && styles.inputFocused,
//                 ]}
//                 placeholder="Enter your phone number"
//                 value={phone}
//                 onChangeText={setPhone}
//                 keyboardType="phone-pad"
//                 onFocus={() => setActiveField("phone")}
//                 onBlur={() => setActiveField(null)}
//               />
//             </View>

//             <View style={styles.inputContainer}>
//               <Text style={styles.inputLabel}>Email Address</Text>
//               <TextInput
//                 style={[
//                   styles.input,
//                   activeField === "email" && styles.inputFocused,
//                 ]}
//                 placeholder="Enter your email address"
//                 value={email}
//                 onChangeText={setEmail}
//                 keyboardType="email-address"
//                 autoCapitalize="none"
//                 onFocus={() => setActiveField("email")}
//                 onBlur={() => setActiveField(null)}
//               />
//             </View>

//             <View style={styles.inputContainer}>
//               <Text style={styles.inputLabel}>Address</Text>
//               <TextInput
//                 style={[
//                   styles.input,
//                   styles.textArea,
//                   activeField === "address" && styles.inputFocused,
//                 ]}
//                 placeholder="Enter your address"
//                 value={address}
//                 onChangeText={setAddress}
//                 multiline
//                 numberOfLines={3}
//                 textAlignVertical="top"
//                 onFocus={() => setActiveField("address")}
//                 onBlur={() => setActiveField(null)}
//               />
//             </View>
//           </View>

//           {/* Vehicle and document cards (unchanged UI) */}
//           <View style={styles.card}>
//             <View style={styles.cardHeader}>
//               <Ionicons name="car" size={20} color={Colors.PRIME} />
//               <Text style={styles.sectionTitle}>Vehicle Information</Text>
//             </View>

//             <View style={styles.inputContainer}>
//               <Text style={styles.inputLabel}>Vehicle Number</Text>
//               <TextInput
//                 style={[
//                   styles.input,
//                   activeField === "vehicleNumber" && styles.inputFocused,
//                 ]}
//                 placeholder="Enter vehicle registration number"
//                 value={vehicleNumber}
//                 onChangeText={setVehicleNumber}
//                 autoCapitalize="characters"
//                 onFocus={() => setActiveField("vehicleNumber")}
//                 onBlur={() => setActiveField(null)}
//               />
//             </View>

//             <View style={styles.inputContainer}>
//               <Text style={styles.inputLabel}>Vehicle Model</Text>
//               <TextInput
//                 style={[
//                   styles.input,
//                   activeField === "vehicleModel" && styles.inputFocused,
//                 ]}
//                 placeholder="Enter vehicle model"
//                 value={vehicleModel}
//                 onChangeText={setVehicleModel}
//                 onFocus={() => setActiveField("vehicleModel")}
//                 onBlur={() => setActiveField(null)}
//               />
//             </View>

//             <View style={styles.inputContainer}>
//               <Text style={styles.inputLabel}>RC Number</Text>
//               <TextInput
//                 style={[
//                   styles.input,
//                   activeField === "rcNumber" && styles.inputFocused,
//                 ]}
//                 placeholder="Enter RC number"
//                 value={rcNumber}
//                 onChangeText={setRcNumber}
//                 onFocus={() => setActiveField("rcNumber")}
//                 onBlur={() => setActiveField(null)}
//               />
//             </View>

//             <View style={styles.inputContainer}>
//               <Text style={styles.inputLabel}>Vehicle Capacity</Text>
//               <TextInput
//                 style={[
//                   styles.input,
//                   activeField === "vehicleCapacity" && styles.inputFocused,
//                 ]}
//                 placeholder="Enter seating capacity"
//                 value={vehicleCapacity}
//                 onChangeText={setVehicleCapacity}
//                 keyboardType="numeric"
//                 onFocus={() => setActiveField("vehicleCapacity")}
//                 onBlur={() => setActiveField(null)}
//               />
//             </View>
//           </View>

//           {/* Documents */}
//           <View style={styles.card}>
//             <View style={styles.cardHeader}>
//               <Ionicons name="folder-open" size={20} color={Colors.PRIME} />
//               <Text style={styles.sectionTitle}>Documents</Text>
//             </View>

//             {/* License */}
//             <View style={styles.documentSection}>
//               <Text style={styles.documentLabel}>Driver's License</Text>
//               <FilePreview
//                 file={license}
//                 onRemove={() => removeFile(setLicense)}
//               />
//               <View style={styles.documentButtons}>
//                 <TouchableOpacity
//                   style={styles.documentButton}
//                   onPress={() => pickImage(setLicense)}
//                 >
//                   <Ionicons name="image" size={16} color="#fff" />
//                   <Text style={styles.documentButtonText}>Upload Photo</Text>
//                 </TouchableOpacity>
//                 <TouchableOpacity
//                   style={[styles.documentButton, styles.documentButtonOutline]}
//                   onPress={() => pickDoc(setLicense)}
//                 >
//                   <Ionicons name="document" size={16} color={Colors.PRIME} />
//                   <Text style={styles.documentButtonOutlineText}>
//                     Choose File
//                   </Text>
//                 </TouchableOpacity>
//               </View>
//             </View>

//             {/* RC */}
//             <View style={styles.documentSection}>
//               <Text style={styles.documentLabel}>RC / Registration</Text>
//               <FilePreview file={rc} onRemove={() => removeFile(setRc)} />
//               <View style={styles.documentButtons}>
//                 <TouchableOpacity
//                   style={styles.documentButton}
//                   onPress={() => pickImage(setRc)}
//                 >
//                   <Ionicons name="image" size={16} color="#fff" />
//                   <Text style={styles.documentButtonText}>Upload Photo</Text>
//                 </TouchableOpacity>
//                 <TouchableOpacity
//                   style={[styles.documentButton, styles.documentButtonOutline]}
//                   onPress={() => pickDoc(setRc)}
//                 >
//                   <Ionicons name="document" size={16} color={Colors.PRIME} />
//                   <Text style={styles.documentButtonOutlineText}>
//                     Choose File
//                   </Text>
//                 </TouchableOpacity>
//               </View>
//             </View>

//             {/* Insurance */}
//             <View style={styles.documentSection}>
//               <Text style={styles.documentLabel}>Insurance</Text>
//               <FilePreview
//                 file={insurance}
//                 onRemove={() => removeFile(setInsurance)}
//               />
//               <View style={styles.documentButtons}>
//                 <TouchableOpacity
//                   style={styles.documentButton}
//                   onPress={() => pickImage(setInsurance)}
//                 >
//                   <Ionicons name="image" size={16} color="#fff" />
//                   <Text style={styles.documentButtonText}>Upload Photo</Text>
//                 </TouchableOpacity>
//                 <TouchableOpacity
//                   style={[styles.documentButton, styles.documentButtonOutline]}
//                   onPress={() => pickDoc(setInsurance)}
//                 >
//                   <Ionicons name="document" size={16} color={Colors.PRIME} />
//                   <Text style={styles.documentButtonOutlineText}>
//                     Choose File
//                   </Text>
//                 </TouchableOpacity>
//               </View>
//             </View>

//             {/* Other */}
//             <View style={styles.documentSection}>
//               <Text style={styles.documentLabel}>Other Document</Text>
//               <FilePreview
//                 file={otherDoc}
//                 onRemove={() => removeFile(setOtherDoc)}
//               />
//               <View style={styles.documentButtons}>
//                 <TouchableOpacity
//                   style={styles.documentButton}
//                   onPress={() => pickImage(setOtherDoc)}
//                 >
//                   <Ionicons name="image" size={16} color="#fff" />
//                   <Text style={styles.documentButtonText}>Upload Photo</Text>
//                 </TouchableOpacity>
//                 <TouchableOpacity
//                   style={[styles.documentButton, styles.documentButtonOutline]}
//                   onPress={() => pickDoc(setOtherDoc)}
//                 >
//                   <Ionicons name="document" size={16} color={Colors.PRIME} />
//                   <Text style={styles.documentButtonOutlineText}>
//                     Choose File
//                   </Text>
//                 </TouchableOpacity>
//               </View>
//             </View>
//           </View>

//           {/* Save button */}
//           <TouchableOpacity
//             style={[styles.saveBtn, submitting && styles.saveBtnDisabled]}
//             onPress={handleSave}
//             disabled={submitting}
//           >
//             {submitting ? (
//               <ActivityIndicator color="#fff" />
//             ) : (
//               <>
//                 <Ionicons name="save" size={20} color="#fff" />
//                 <Text style={styles.saveText}>Save Changes</Text>
//               </>
//             )}
//           </TouchableOpacity>

//           <View style={{ height: 30 }} />
//         </ScrollView>
//       </KeyboardAvoidingView>
//     </SafeAreaView>
//   );
// }

// /* Styles (same as you had) */
// const styles = StyleSheet.create({
//   safe: { flex: 1, backgroundColor: "#f8f9fa" },
//   container: { flex: 1 },
//   header: {
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "space-between",
//     paddingHorizontal: 16,
//     paddingVertical: 12,
//     backgroundColor: "#fff",
//     borderBottomWidth: 1,
//     borderBottomColor: "#f0f0f0",
//   },
//   backButton: { padding: 4 },
//   headerRight: { width: 32 },
//   title: { fontSize: 18, fontWeight: "700", color: Colors.PRIME },

//   scrollContent: { padding: 16 },

//   photoSection: { alignItems: "center", marginBottom: 16 },
//   profilePhoto: {
//     width: 110,
//     height: 110,
//     borderRadius: 55,
//     backgroundColor: "#eee",
//   },
//   photoPlaceholder: {
//     width: 110,
//     height: 110,
//     borderRadius: 55,
//     borderWidth: 2,
//     borderColor: Colors.PRIME,
//     alignItems: "center",
//     justifyContent: "center",
//     backgroundColor: "#f5fffe",
//   },
//   photoPlaceholderText: {
//     fontSize: 12,
//     color: Colors.PRIME,
//     marginTop: 4,
//     textAlign: "center",
//   },

//   card: {
//     backgroundColor: "#fff",
//     borderRadius: 16,
//     marginBottom: 16,
//     padding: 16,
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.1,
//     shadowRadius: 4,
//     elevation: 3,
//   },
//   cardHeader: {
//     flexDirection: "row",
//     alignItems: "center",
//     marginBottom: 16,
//     paddingBottom: 12,
//     borderBottomWidth: 1,
//     borderBottomColor: "#f0f0f0",
//   },
//   sectionTitle: {
//     fontSize: 16,
//     fontWeight: "600",
//     marginLeft: 8,
//     color: "#2c3e50",
//   },

//   inputContainer: { marginBottom: 16 },
//   inputLabel: {
//     fontSize: 14,
//     fontWeight: "500",
//     marginBottom: 6,
//     color: "#34495e",
//   },
//   input: {
//     borderWidth: 1,
//     borderColor: "#e0e0e0",
//     borderRadius: 12,
//     padding: 14,
//     fontSize: 16,
//     backgroundColor: "#fafafa",
//     color: "#2c3e50",
//   },
//   inputFocused: {
//     borderColor: Colors.PRIME,
//     backgroundColor: "#fff",
//     shadowColor: Colors.PRIME,
//     shadowOffset: { width: 0, height: 0 },
//     shadowOpacity: 0.2,
//     shadowRadius: 4,
//     elevation: 2,
//   },
//   textArea: { height: 100, textAlignVertical: "top" },

//   documentSection: { marginBottom: 20 },
//   documentLabel: {
//     fontSize: 14,
//     fontWeight: "500",
//     marginBottom: 8,
//     color: "#34495e",
//   },
//   noFileContainer: {
//     padding: 12,
//     backgroundColor: "#f8f9fa",
//     borderRadius: 12,
//     borderWidth: 1,
//     borderColor: "#e9ecef",
//     borderStyle: "dashed",
//     marginBottom: 12,
//   },
//   noFileText: { color: "#999", fontStyle: "italic", textAlign: "center" },
//   filePreviewContainer: {
//     flexDirection: "row",
//     alignItems: "center",
//     marginBottom: 12,
//     padding: 12,
//     backgroundColor: "#f8f9fa",
//     borderRadius: 12,
//     borderWidth: 1,
//     borderColor: "#e9ecef",
//   },
//   fileImagePreview: { width: 60, height: 60, borderRadius: 8, marginRight: 12 },
//   fileDocPreview: {
//     width: 60,
//     height: 60,
//     borderRadius: 8,
//     marginRight: 12,
//     backgroundColor: "#e3f2fd",
//     justifyContent: "center",
//     alignItems: "center",
//   },
//   fileInfo: {
//     flex: 1,
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "space-between",
//   },
//   fileName: { flex: 1, fontSize: 14, color: "#2c3e50", marginRight: 8 },
//   removeBtn: { padding: 4 },
//   documentButtons: { flexDirection: "row", justifyContent: "space-between" },
//   documentButton: {
//     flex: 1,
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "center",
//     backgroundColor: Colors.PRIME,
//     paddingVertical: 12,
//     paddingHorizontal: 16,
//     borderRadius: 10,
//     marginRight: 8,
//   },
//   documentButtonText: { color: "#fff", fontWeight: "600", marginLeft: 6 },
//   documentButtonOutline: {
//     backgroundColor: "transparent",
//     borderWidth: 1,
//     borderColor: Colors.PRIME,
//     marginRight: 0,
//     marginLeft: 8,
//   },
//   documentButtonOutlineText: {
//     color: Colors.PRIME,
//     fontWeight: "600",
//     marginLeft: 6,
//   },

//   saveBtn: {
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "center",
//     backgroundColor: Colors.PRIME,
//     padding: 16,
//     borderRadius: 14,
//     marginTop: 8,
//     shadowColor: Colors.PRIME,
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.3,
//     shadowRadius: 6,
//     elevation: 4,
//   },
//   saveBtnDisabled: { opacity: 0.7 },
//   saveText: { color: "#fff", fontWeight: "700", fontSize: 16, marginLeft: 8 },
// });

// app/driver/EditProfile.jsx
import { Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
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
import useAuth from "../../src/hooks/useAuth";
import api from "../../src/services/api";
import { getAuth } from "../../src/storage/authStorage";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export default function EditProfile() {
  const router = useRouter();
  const { user, updateUser } = useAuth();

  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [address, setAddress] = useState(user?.address ?? "");
  const [profilePhoto, setProfilePhoto] = useState(user?.photo ?? null);

  const [submitting, setSubmitting] = useState(false);
  const [devicePushToken, setDevicePushToken] = useState(null);
  const [pushStatus, setPushStatus] = useState("idle");
  const pushTokenListenerRef = useRef(null);

  const sendTokenToProfileUpdate = async (appAuthToken, pushToken) => {
    try {
      if (!pushToken) {
        console.warn("sendTokenToProfileUpdate: no push token provided");
        return null;
      }
      setPushStatus("sending");
      const headers = appAuthToken
        ? { Authorization: `Bearer ${appAuthToken}` }
        : {};
      const payload = {
        fcm_token: pushToken,
        platform: Platform.OS === "android" ? "android" : "ios",
        is_expo: String(pushToken).startsWith("ExponentPushToken"),
      };

      console.log("POST /driver/profile/update (token payload) ->", payload);

      const res = await api.post("/driver/profile/update", payload, {
        headers,
      });

      console.log("POST /driver/profile/update response:", res?.data ?? res);
      setPushStatus("sent");
      return res;
    } catch (e) {
      console.warn("sendTokenToProfileUpdate error:", e?.response ?? e);
      setPushStatus("failed");
      return null;
    }
  };

  const registerExpoPushTokenToServer = async (appAuthToken) => {
    try {
      setPushStatus("registering");

      // Expo Go on Android does not return remote tokens — must use dev-client or standalone.
      if (Constants.appOwnership === "expo" && Platform.OS === "android") {
        console.warn(
          "Expo Go (Android) cannot get remote push token. Use dev-client or standalone build."
        );
        setPushStatus("failed");
        return null;
      }

      const { status: existingStatus } =
        await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== "granted") {
        console.warn("Push permission not granted:", finalStatus);
        setPushStatus("failed");
        return null;
      }

      if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync("default", {
          name: "default",
          importance: Notifications.AndroidImportance.MAX,
        });
      }

      const projectId = Constants.manifest2?.extra?.eas?.projectId;
      const tokenObj = await Notifications.getExpoPushTokenAsync(
        projectId ? { projectId } : {}
      );
      const expoToken = tokenObj?.data ?? tokenObj ?? null;

      if (!expoToken) {
        console.warn("No expo token returned.");
        setPushStatus("failed");
        setDevicePushToken(null);
        return null;
      }

      // ----------------------------------------------------------------------------------
      // THIS IS THE KEY LOG: IT WILL SHOW YOUR TOKEN IN THE CONSOLE
      // ----------------------------------------------------------------------------------
      console.log("✅ F-C-M TOKEN GENERATED:", expoToken);

      setDevicePushToken(expoToken);
      await sendTokenToProfileUpdate(appAuthToken, expoToken);

      try {
        if (Notifications.addPushTokenListener) {
          const sub = Notifications.addPushTokenListener((info) => {
            const newToken = info?.data ?? info;
            console.log("✅ F-C-M TOKEN REFRESHED:", newToken);
            setDevicePushToken(newToken);
            sendTokenToProfileUpdate(appAuthToken, newToken);
          });
          pushTokenListenerRef.current = sub;
        }
      } catch (e) {
        console.warn("Failed to add push token listener:", e);
      }

      setPushStatus("sent");
      return expoToken;
    } catch (e) {
      console.warn("registerExpoPushTokenToServer error:", e);
      setPushStatus("failed");
      return null;
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const auth = await getAuth();
        const appToken = auth?.token;
        if (appToken) {
          await registerExpoPushTokenToServer(appToken);
        }
      } catch (e) {
        console.warn("Error registering push token on mount:", e);
      }
    })();

    return () => {
      try {
        if (pushTokenListenerRef.current?.remove)
          pushTokenListenerRef.current.remove();
      } catch (e) {
        console.warn("Failed to remove push token listener on unmount:", e);
      }
    };
  }, []);

  const handleManualSendPushToken = async () => {
    try {
      const auth = await getAuth();
      const appToken = auth?.token;
      if (!appToken) {
        Alert.alert(
          "Not signed in",
          "You must be signed in to send the token."
        );
        return;
      }
      if (!devicePushToken) {
        Alert.alert("No token", "No device push token available to send.");
        return;
      }
      setPushStatus("sending");
      await sendTokenToProfileUpdate(appToken, devicePushToken);
      Alert.alert("Done", "Token sent to backend.");
    } catch (e) {
      console.warn("Manual send token error:", e);
      Alert.alert("Error", "Could not send token.");
      setPushStatus("failed");
    }
  };

  const handleSave = async () => {
    if (!name.trim() || !phone.trim()) {
      Alert.alert("Validation", "Name and phone are required.");
      return;
    }

    const auth = await getAuth();
    const token = auth?.token;
    if (!token) {
      Alert.alert("Not signed in", "You must be signed in to update profile.");
      return;
    }

    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("phone", phone.trim());
      formData.append("email", email.trim());
      formData.append("address", address.trim());

      if (devicePushToken) {
        formData.append("fcm_token", devicePushToken);
      }

      const headers = {
        Accept: "application/json",
        "Content-Type": "multipart/form-data",
        Authorization: `Bearer ${token}`,
      };

      const res = await api.post("/driver/profile/update", formData, {
        headers,
      });

      if (res?.data?.driver_profile && typeof updateUser === "function") {
        updateUser(res.data.driver_profile);
      }

      Alert.alert("Success", "Profile updated successfully!");
      router.back();
    } catch (err) {
      console.error("Profile update error:", err?.response || err);
      const msg =
        err?.response?.data?.message || err?.message || "Something went wrong.";
      Alert.alert("Update failed", msg);
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    setName(user.name ?? "");
    setPhone(user.phone ?? "");
    setEmail(user.email ?? "");
    setAddress(user.address ?? "");
  }, [user]);

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
      >
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color={Colors.PRIME} />
          </TouchableOpacity>
          <Text style={styles.title}>Edit Profile</Text>
          <View style={styles.headerRight} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.photoSection}>
            <TouchableOpacity>
              {profilePhoto ? (
                <Image
                  source={{
                    uri:
                      typeof profilePhoto === "string"
                        ? profilePhoto
                        : profilePhoto.uri,
                  }}
                  style={styles.profilePhoto}
                />
              ) : (
                <View style={styles.photoPlaceholder}>
                  <Ionicons name="camera" size={32} color={Colors.PRIME} />
                  <Text style={styles.photoPlaceholderText}>Upload Photo</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          <View style={[styles.card, { marginBottom: 12 }]}>
            <Text
              style={{ fontWeight: "700", marginBottom: 8, color: "#34495e" }}
            >
              Push Token (device)
            </Text>
            <View
              style={{
                backgroundColor: "#fff",
                padding: 10,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: "#eee",
              }}
            >
              <Text
                numberOfLines={3}
                style={{ color: "#333", marginBottom: 8 }}
              >
                {devicePushToken ?? "No push token available yet."}
              </Text>

              <View style={{ flexDirection: "row", gap: 8 }}>
                <TouchableOpacity
                  style={[styles.documentButton, { flex: 0.6 }]}
                  onPress={handleManualSendPushToken}
                >
                  <Ionicons name="send" size={16} color="#fff" />
                  <Text
                    style={[
                      styles.documentButtonText,
                      { color: "#fff", marginLeft: 8 },
                    ]}
                  >
                    {pushStatus === "sending" ? "Sending..." : "Send token now"}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.documentButtonOutline,
                    {
                      flex: 0.4,
                      justifyContent: "center",
                      alignItems: "center",
                    },
                  ]}
                  onPress={() => {
                    setDevicePushToken(null);
                    setPushStatus("idle");
                  }}
                >
                  <Text style={styles.documentButtonOutlineText}>Clear</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={{ fontWeight: "700", marginBottom: 8 }}>
              Driver Info
            </Text>
            <TextInput
              placeholder="Full name"
              value={name}
              onChangeText={setName}
              style={styles.input}
            />
            <View style={{ height: 10 }} />
            <TextInput
              placeholder="Phone"
              value={phone}
              onChangeText={setPhone}
              style={styles.input}
              keyboardType="phone-pad"
            />
            <View style={{ height: 10 }} />
            <TextInput
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              style={styles.input}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <TouchableOpacity
            style={[styles.saveBtn, submitting && styles.saveBtnDisabled]}
            onPress={handleSave}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="save" size={20} color="#fff" />
                <Text style={styles.saveText}>Save Changes</Text>
              </>
            )}
          </TouchableOpacity>

          <View style={{ height: 30 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#f8f9fa" },
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  backButton: { padding: 4 },
  headerRight: { width: 32 },
  title: { fontSize: 18, fontWeight: "700", color: Colors.PRIME },
  scrollContent: { padding: 16 },
  photoSection: { alignItems: "center", marginBottom: 16 },
  profilePhoto: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "#eee",
  },
  photoPlaceholder: {
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 2,
    borderColor: Colors.PRIME,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f5fffe",
  },
  photoPlaceholderText: {
    fontSize: 12,
    color: Colors.PRIME,
    marginTop: 4,
    textAlign: "center",
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    marginBottom: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  input: {
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    backgroundColor: "#fafafa",
    color: "#2c3e50",
  },
  documentButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.PRIME,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginRight: 8,
  },
  documentButtonText: { color: "#fff", fontWeight: "600", marginLeft: 6 },
  documentButtonOutline: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: Colors.PRIME,
    marginRight: 0,
    marginLeft: 8,
  },
  documentButtonOutlineText: {
    color: Colors.PRIME,
    fontWeight: "600",
    marginLeft: 6,
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.PRIME,
    padding: 16,
    borderRadius: 14,
    marginTop: 8,
    shadowColor: Colors.PRIME,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  saveBtnDisabled: { opacity: 0.7 },
  saveText: { color: "#fff", fontWeight: "700", fontSize: 16, marginLeft: 8 },
});
