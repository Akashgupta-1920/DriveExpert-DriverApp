// app/driver/history.jsx
import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import useAuth from "../../src/hooks/useAuth";
import api from "../../src/services/api";
import Colors from "../../constant/Colors";

const STATUSES = [
  { key: "current", label: "Current" },
  { key: "completed", label: "Completed" },
  { key: "rejected", label: "Rejected" },
];

const DUMMY_REQUESTS = [
  {
    id: "req1",
    passenger_name: "Jane Doe",
    pickup_address: "123 Main St, Anytown",
    drop_address: "456 Oak Ave, Anytown",
    fare: 25.5,
    vehicle_model: "Toyota Camry",
    created_at: new Date().toISOString(),
    status: "pending",
    avatar: "https://randomuser.me/api/portraits/women/1.jpg",
    tags: ["New", "Premium"],
  },
  {
    id: "req2",
    passenger_name: "John Smith",
    pickup_address: "789 Pine Rd, Anytown",
    drop_address: "101 Maple Lane, Anytown",
    fare: 35.75,
    vehicle_model: "Honda CRV",
    created_at: new Date(Date.now() - 3600000).toISOString(),
    status: "pending",
    avatar: "https://randomuser.me/api/portraits/men/2.jpg",
    tags: ["Long distance"],
  },
  {
    id: "req3",
    passenger_name: "Emily White",
    pickup_address: "222 Birch St, Anytown",
    drop_address: "333 Cedar Ave, Anytown",
    fare: 15.0,
    vehicle_model: "Ford Focus",
    created_at: new Date(Date.now() - 7200000).toISOString(),
    status: "pending",
    avatar: "https://randomuser.me/api/portraits/women/3.jpg",
    tags: ["Short trip"],
  },
];

const DUMMY_RIDES = [
  {
    id: "ride1",
    passenger_name: "David Lee",
    pickup_address: "555 Market St, Anytown",
    drop_address: "666 Downtown Rd, Anytown",
    fare: 42.0,
    status: "ongoing",
    created_at: new Date(Date.now() - 10800000).toISOString(),
  },
  {
    id: "ride2",
    passenger_name: "Maria Garcia",
    pickup_address: "888 Lakefront, Anytown",
    drop_address: "999 Mountain View, Anytown",
    fare: 50.0,
    status: "completed",
    created_at: new Date(Date.now() - 259200000).toISOString(),
  },
  {
    id: "ride3",
    passenger_name: "Daniel Kim",
    pickup_address: "111 Commerce Blvd, Anytown",
    drop_address: "222 Industrial Pkwy, Anytown",
    fare: 18.25,
    status: "completed",
    created_at: new Date(Date.now() - 604800000).toISOString(),
  },
  {
    id: "ride4",
    passenger_name: "Olivia Chen",
    pickup_address: "444 River Rd, Anytown",
    drop_address: "555 Park Ave, Anytown",
    fare: 10.5,
    status: "rejected",
    created_at: new Date(Date.now() - 1209600000).toISOString(),
  },
];

const { width } = Dimensions.get("window");
const AVATAR_SIZE = 58;

export default function DriverHistory() {
  const { token } = useAuth();
  const router = useRouter();

  const [status, setStatus] = useState("current"); // active tab
  const [rides, setRides] = useState([]); // accepted / completed / rejected rides
  const [requests, setRequests] = useState([]); // incoming pending requests
  const [loading, setLoading] = useState(false);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch requests and rides from server (wire these to your real endpoints)
  useEffect(() => {
    fetchRequests();
    fetchRides();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchRequests = useCallback(async () => {
    setRequestsLoading(true);
    try {
      // Simulate API call delay
      await new Promise((resolve) => setTimeout(resolve, 1000));
      setRequests(DUMMY_REQUESTS.slice().reverse());
    } catch (err) {
      console.warn("fetchRequests failed:", err?.message || err);
    } finally {
      setRequestsLoading(false);
    }
  }, []);

  const fetchRides = useCallback(async () => {
    setLoading(true);
    try {
      // Simulate API call delay
      await new Promise((resolve) => setTimeout(resolve, 1000));
      setRides(DUMMY_RIDES);
    } catch (err) {
      console.warn("fetchRides failed:", err?.message || err);
      setRides([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // map server status to our keys
  const mapStatusKey = (s) => {
    if (!s) return "completed";
    const st = String(s).toLowerCase();
    if (
      ["ongoing", "active", "current", "in_progress", "accepted"].includes(st)
    )
      return "current";
    if (["cancelled", "rejected"].includes(st)) return "rejected";
    return "completed";
  };

  // derived counts from rides
  const counts = useMemo(() => {
    const c = { current: 0, completed: 0, rejected: 0 };
    rides.forEach((r) => {
      const k = mapStatusKey(r.status);
      if (c[k] !== undefined) c[k] += 1;
    });
    return c;
  }, [rides]);

  // latest five requests shown in horizontal list
  const latestFiveRequests = Array.isArray(requests)
    ? requests.slice(0, 5)
    : [];

  // Pull-to-refresh
  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchRequests(), fetchRides()]);
    setRefreshing(false);
  };

  // navigate to ride-request screen with full data encoded in `data` param
  const openRequest = (req) => {
    try {
      const encoded = encodeURIComponent(JSON.stringify(req));
      router.push(`/driver/ride-request?data=${encoded}`);
    } catch (e) {
      // fallback to id route
      router.push(`/driver/ride-request?id=${req.id}`);
    }
  };

  // Accept a request (optimistic)
  const acceptRequest = async (req) => {
    // optimistic update: remove from requests and add to rides as ongoing/current
    setRequests((prev) => prev.filter((r) => r.id !== req.id));

    const optimisticRide = {
      id: `local_ride_${req.id}_${Date.now()}`,
      passenger_name: req.passenger_name || req.customer_name,
      pickup_address: req.pickup_address || req.pickup,
      drop_address: req.drop_address || req.drop,
      fare: req.fare ?? req.price ?? 0,
      vehicle_model: req.vehicle_model,
      vehicle_number: req.vehicle_number,
      status: "ongoing", // maps to current
      created_at: new Date().toISOString(),
      _optimistic: true,
      source_request_id: req.id,
    };

    setRides((prev) => [optimisticRide, ...prev]);

    // push to ride-request details page (so driver can see full request before final accept or manage)
    try {
      const encoded = encodeURIComponent(JSON.stringify(req));
      router.push(`/driver/ride-request?data=${encoded}`);
    } catch (e) {
      router.push(`/driver/ride-request?id=${req.id}`);
    }

    // call backend accept endpoint (optional). If it fails, revert optimistic changes.
    try {
      // use your actual endpoint here
      // await api.post(`/driver/requests/${req.id}/accept`);
      // Ideally server returns ride object, so you should replace optimistic ride with server ride:
      // const serverRide = res.data.ride;
      // setRides(prev => prev.map(r => r.id === optimisticRide.id ? serverRide : r));
    } catch (err) {
      // revert optimistic if backend fails
      setRides((prev) => prev.filter((r) => r.id !== optimisticRide.id));
      setRequests((prev) => [req, ...prev]);
      Alert.alert(
        "Accept failed",
        err?.response?.data?.message || "Could not accept request. Try again."
      );
    }
  };

  // Reject a request (optimistic)
  const rejectRequest = (req) => {
    Alert.alert(
      "Reject ride",
      "Are you sure you want to reject this request?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reject",
          style: "destructive",
          onPress: async () => {
            // optimistic remove from requests and add a rejected ride so it shows in rejected tab
            setRequests((prev) => prev.filter((r) => r.id !== req.id));
            const rejectedRide = {
              id: `local_rej_${req.id}_${Date.now()}`,
              passenger_name: req.passenger_name || req.customer_name,
              pickup_address: req.pickup_address || req.pickup,
              drop_address: req.drop_address || req.drop,
              fare: req.fare ?? req.price ?? 0,
              status: "rejected",
              created_at: new Date().toISOString(),
              _optimistic: true,
              source_request_id: req.id,
            };
            setRides((prev) => [rejectedRide, ...prev]);

            try {
              // await api.post(`/driver/requests/${req.id}/reject`);
            } catch (err) {
              // revert if backend fails
              setRides((prev) => prev.filter((r) => r.id !== rejectedRide.id));
              setRequests((prev) => [req, ...prev]);
              Alert.alert(
                "Reject failed",
                err?.response?.data?.message ||
                  "Could not reject request. Try again."
              );
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  // Render single request horizontal card
  const renderRequestItem = ({ item }) => {
    const local = item._localStatus;
    const statusLabel =
      local === "accepted"
        ? "Confirmed"
        : local === "rejected"
        ? "Rejected"
        : item.status
        ? String(item.status)
        : "Requested";

    const passenger = item.passenger_name || item.customer_name || "Passenger";
    const vehicle = item.vehicle_model || item.vehicle || "";
    const vehicleNumber = item.vehicle_number || item.v_number || "";
    const pickup = item.pickup_address || item.pickup || "Pickup";
    const drop = item.drop_address || item.drop || "Drop";
    const fare = item.fare ?? item.price ?? "-";
    const date = item.created_at || item.datetime || item.scheduled_at || "";

    return (
      <TouchableOpacity
        style={styles.requestCard}
        activeOpacity={0.85}
        onPress={() => openRequest(item)}
      >
        <View style={styles.requestLeft}>
          {item.avatar ? (
            <Image source={{ uri: item.avatar }} style={styles.avatar} />
          ) : (
            <View
              style={[
                styles.avatar,
                { alignItems: "center", justifyContent: "center" },
              ]}
            >
              <Ionicons name="person" size={28} color="#bbb" />
            </View>
          )}
        </View>

        <View style={styles.requestMiddle}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flexShrink: 1 }}>
              <Text
                style={[styles.reqName, { color: Colors.TEXT_DARK || "#111" }]}
                numberOfLines={1}
              >
                {passenger}
              </Text>
              {vehicle ? (
                <Text style={styles.reqSub} numberOfLines={1}>
                  {vehicle}
                </Text>
              ) : null}
              {vehicleNumber ? (
                <Text style={styles.reqSub}>{vehicleNumber}</Text>
              ) : null}
            </View>

            <View
              style={[
                styles.statusBadge,
                statusLabel === "Confirmed" && {
                  backgroundColor: Colors.PRIME || Colors.PRIMARY_BG,
                },
                statusLabel === "Rejected" && { backgroundColor: "#e74c3c" },
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  (statusLabel === "Confirmed" ||
                    statusLabel === "Rejected") && { color: "#fff" },
                ]}
              >
                {statusLabel}
              </Text>
            </View>
          </View>

          <View style={styles.sep} />

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 6,
            }}
          >
            <Ionicons
              name="ellipse"
              size={12}
              color={Colors.PRIME || Colors.PRIMARY_BG || "#4A90E2"}
              style={{ marginRight: 8 }}
            />
            <Text style={styles.locationText} numberOfLines={1}>
              {pickup}
            </Text>
            <Text style={{ marginHorizontal: 8, color: "#999" }}>→</Text>
            <Text style={[styles.locationText, { flex: 1 }]} numberOfLines={1}>
              {drop}
            </Text>
          </View>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Ionicons name="calendar" size={14} color="#999" />
              <Text style={styles.metaText}>
                {date ? ` ${new Date(date).toLocaleDateString()}` : ""}
              </Text>
              <Ionicons
                name="time"
                size={14}
                color="#999"
                style={{ marginLeft: 10 }}
              />
              <Text style={styles.metaText}>
                {date
                  ? ` ${new Date(date).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}`
                  : ""}
              </Text>
            </View>

            <View style={{ alignItems: "flex-end" }}>
              <Text style={styles.fareLabel}>TOTAL FARE</Text>
              <Text style={styles.fareValue}>₹{fare}</Text>
            </View>
          </View>
        </View>

        <View style={styles.requestRight}>
          {(item.tags || []).slice?.(0, 2).map((t, i) => (
            <View key={String(i)} style={styles.tag}>
              <Text style={styles.tagText}>{t}</Text>
            </View>
          ))}

          <View style={{ marginTop: 12, alignItems: "center" }}>
            {/* show local optimistic status or actionable buttons */}
            {item._localStatus === "accepted" ? (
              <View
                style={[
                  styles.acceptedPill,
                  { backgroundColor: Colors.PRIME || Colors.PRIMARY_BG },
                ]}
              >
                <Text style={{ color: "#fff", fontWeight: "700" }}>
                  Accepted
                </Text>
              </View>
            ) : item._localStatus === "rejected" ? (
              <View style={styles.rejectedPill}>
                <Text style={{ color: "#fff", fontWeight: "700" }}>
                  Rejected
                </Text>
              </View>
            ) : (
              <>
                <TouchableOpacity
                  style={[styles.acceptBtn]}
                  onPress={() => acceptRequest(item)}
                  activeOpacity={0.8}
                >
                  <Text style={{ color: "#fff", fontWeight: "800" }}>
                    Accept
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.rejectBtn]}
                  onPress={() => rejectRequest(item)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={{
                      color: Colors.TEXT_DARK || "#111",
                      fontWeight: "700",
                    }}
                  >
                    Reject
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  // ride item renderer for rides list (current/completed/rejected)
  const renderRideItem = ({ item }) => {
    const sKey = mapStatusKey(item.status);
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() =>
          openRequest({ id: item.source_request_id ?? item.id, ...item })
        }
      >
        <View style={styles.cardRow}>
          <View style={{ flex: 1 }}>
            <Text
              style={[styles.riderName, { color: Colors.TEXT_DARK || "#111" }]}
              numberOfLines={1}
            >
              {item.passenger_name || item.customer_name || "Passenger"}
            </Text>
            <Text style={styles.addressText} numberOfLines={1}>
              {item.pickup_address || item.pickup || ""} {" → "}{" "}
              {item.drop_address || item.drop || ""}
            </Text>
          </View>

          <View style={{ alignItems: "flex-end" }}>
            <Text
              style={[styles.priceText, { color: Colors.TEXT_DARK || "#111" }]}
            >{`₹${item.fare ?? "-"}`}</Text>
            <View
              style={{
                marginTop: 8,
                paddingHorizontal: 8,
                paddingVertical: 4,
                borderRadius: 8,
                backgroundColor:
                  sKey === "current"
                    ? "#fff6d9"
                    : sKey === "completed"
                    ? "#e9f8ef"
                    : "#fdecea",
              }}
            >
              <Text style={{ fontWeight: "700", fontSize: 11 }}>
                {sKey.toUpperCase()}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <Text style={styles.smallText}>
            {item.created_at ? new Date(item.created_at).toLocaleString() : ""}
          </Text>
          <Ionicons
            name="chevron-forward"
            size={18}
            color={Colors.MUTED || "#777"}
          />
        </View>
      </TouchableOpacity>
    );
  };

  // rides filtered by active tab
  const filteredRides = rides.filter((r) => mapStatusKey(r.status) === status);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: Colors.BG_GRAY || "#f7f7f8" },
      ]}
    >
      <View style={styles.header} />

      {/* Requests top carousel (latest 5) */}
      <View style={styles.requestsSection}>
        <View style={styles.requestsHeader}>
          <Text
            style={[
              styles.requestsTitle,
              { color: Colors.TEXT_DARK || "#111" },
            ]}
          >
            Ride Requests
          </Text>
          <TouchableOpacity
            onPress={() => router.push("/driver/ride-requests")}
          >
            <Text
              style={{
                color: Colors.PRIME || Colors.PRIMARY_BG || "#0075FF",
                fontWeight: "700",
              }}
            >
              View all
            </Text>
          </TouchableOpacity>
        </View>

        {requestsLoading ? (
          <ActivityIndicator color={Colors.PRIME || "#0075FF"} />
        ) : latestFiveRequests.length === 0 ? (
          <View style={styles.noRequests}>
            <Text style={{ color: Colors.MUTED || "#777" }}>
              No new requests
            </Text>
          </View>
        ) : (
          <FlatList
            horizontal
            data={latestFiveRequests}
            keyExtractor={(it) => String(it.id ?? Math.random())}
            renderItem={renderRequestItem}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 12 }}
            ItemSeparatorComponent={() => <View style={{ width: 12 }} />}
          />
        )}
      </View>

      {/* segmented control */}
      <View style={styles.segment}>
        {STATUSES.map((s) => {
          const active = s.key === status;
          const count = counts[s.key] ?? 0;
          return (
            <TouchableOpacity
              key={s.key}
              style={[
                styles.segmentBtn,
                active && {
                  backgroundColor: Colors.PRIME || Colors.PRIMARY_BG,
                },
              ]}
              onPress={() => setStatus(s.key)}
              activeOpacity={0.85}
            >
              <Text
                style={[
                  styles.segmentLabel,
                  active && { color: Colors.WHITE || "#fff" },
                ]}
              >
                {s.label}
              </Text>
              <View
                style={[
                  styles.countBubble,
                  active && {
                    backgroundColor: Colors.PRIME || Colors.PRIMARY_BG,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.countText,
                    active && { color: Colors.WHITE || "#fff" },
                  ]}
                >
                  {count}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* rides list */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.PRIME || "#0075FF"} />
        </View>
      ) : (
        <FlatList
          data={filteredRides}
          keyExtractor={(item) => String(item.id ?? item._id ?? Math.random())}
          renderItem={renderRideItem}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Colors.PRIME || "#0075FF"}
            />
          }
          contentContainerStyle={
            filteredRides.length === 0 ? { flex: 1 } : { paddingBottom: 24 }
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>
                {status === "current"
                  ? "No current rides"
                  : status === "completed"
                  ? "No completed rides"
                  : "No rejected rides"}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingTop: 18,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: Colors.WHITE || "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
    marginTop: 30,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  // requests area
  requestsSection: {
    paddingVertical: 12,
    backgroundColor: Colors.WHITE || "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#f2f2f2",
  },
  requestsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 4,
    alignItems: "center",
    marginBottom: 8,
  },
  requestsTitle: { fontSize: 16, fontWeight: "800" },
  noRequests: { paddingHorizontal: 16, paddingVertical: 12 },

  // request card (horizontal)
  requestCard: {
    width: Math.min(360, width * 0.85),
    backgroundColor: Colors.WHITE || "#fff",
    borderRadius: 12,
    padding: 12,
    flexDirection: "row",
    alignItems: "flex-start",
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 8,
    elevation: 3,
  },
  requestLeft: { width: AVATAR_SIZE, marginRight: 12 },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    backgroundColor: "#eee",
  },
  requestMiddle: { flex: 1 },
  reqName: { fontSize: 15, fontWeight: "800" },
  reqSub: { fontSize: 12, color: Colors.MUTED || "#777", marginTop: 2 },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 18,
    backgroundColor: "#eee",
  },
  statusBadgeText: {
    fontWeight: "800",
    fontSize: 12,
    color: Colors.TEXT_DARK || "#111",
  },
  sep: {
    height: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#efefef",
    marginVertical: 8,
  },

  locationText: { color: Colors.MUTED || "#777", fontSize: 13 },
  metaText: { color: "#999", marginLeft: 6, fontSize: 12 },

  fareLabel: { fontSize: 11, color: "#999", fontWeight: "700" },
  fareValue: {
    fontSize: 18,
    fontWeight: "900",
    color: Colors.PRIME || Colors.PRIMARY_BG || "#4A90E2",
  },

  requestRight: {
    width: 96,
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginLeft: 8,
  },
  tag: {
    backgroundColor: Colors.PRIMARY_BG ? `${Colors.PRIMARY_BG}20` : "#f2f2f2",
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 16,
    marginBottom: 6,
  },
  tagText: {
    fontSize: 11,
    color: Colors.PRIME || Colors.PRIMARY_BG || "#4A90E2",
    fontWeight: "700",
  },

  acceptBtn: {
    backgroundColor: Colors.PRIME || Colors.PRIMARY_BG || "#4A90E2",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 8,
  },
  rejectBtn: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#eee",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    alignItems: "center",
  },
  acceptedPill: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 },
  rejectedPill: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: "#e74c3c",
  },

  // segmented control
  segment: {
    flexDirection: "row",
    padding: 12,
    paddingHorizontal: 16,
    backgroundColor: Colors.WHITE || "#fff",
    justifyContent: "space-between",
    alignItems: "center",
  },
  segmentBtn: {
    flex: 1,
    backgroundColor: Colors.WHITE || "#fff",
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#eee",
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 4,
    flexDirection: "row",
  },
  segmentLabel: {
    fontWeight: "900",
    color: Colors.MUTED || "#766",
    flex: 1,
    fontSize: 12,
    textAlign: "left",
  },
  countBubble: {
    backgroundColor: "#f1f1f1",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    marginLeft: 8,
  },
  countText: { fontSize: 12, color: Colors.TEXT_DARK || "#333" },

  // rides list card (existing)
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  card: {
    backgroundColor: Colors.WHITE || "#fff",
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    padding: 12,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 2,
  },
  cardRow: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  riderName: { fontSize: 16, fontWeight: "700" },
  addressText: { color: "#666", marginTop: 4, maxWidth: "85%" },
  priceText: { fontWeight: "800" },
  statusPill: (s) => ({
    marginTop: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor:
      s && String(s).toLowerCase().includes("reject")
        ? "#fdecea"
        : s && String(s).toLowerCase().includes("complet")
        ? "#e9f8ef"
        : "#fff6d9",
    color: "#111",
    fontWeight: "700",
    fontSize: 11,
  }),
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  smallText: { color: "#999", fontSize: 12 },
  emptyBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 50,
  },
  emptyText: { color: "#999", fontSize: 16 },

  btnAllRequests: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
  },
});
