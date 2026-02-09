// // src/contexts/AuthContext.js
// import PropTypes from "prop-types";
// import React, { createContext, useCallback, useEffect, useState } from "react";
// import client, { loadAuthTokenFromStorage, setAuthToken } from "../api/client"; // adjust path if needed
// import { clearAuth, getAuth, saveAuth } from "../storage/authStorage";

// export const AuthContext = createContext({
//   user: null,
//   token: null,
//   loading: true,
//   signIn: async () => {},
//   signOut: async () => {},
//   updateUser: async () => {},
//   reloadUser: async () => {},
// });

// export const AuthProvider = ({ children }) => {
//   const [user, setUser] = useState(null);
//   const [token, setToken] = useState(null);
//   const [loading, setLoading] = useState(true);

//   /**
//    * Normalize a candidate user object into the keys the UI expects.
//    * Accepts server shapes like { user, driver_profile } merged together.
//    */
//   const mapUser = (candidate = null) => {
//     if (!candidate) return null;

//     // helper to safely parse numbers
//     const toNumber = (v) => {
//       if (v === null || v === undefined) return 0;
//       const n = Number(v);
//       return Number.isNaN(n) ? 0 : n;
//     };

//     return {
//       id: candidate.id ?? candidate.user_id ?? null,
//       name: candidate.name ?? candidate.full_name ?? null,
//       email: candidate.email ?? null,
//       phone: candidate.phone ?? candidate.phone_number ?? null,
//       credits:
//         candidate.credits !== undefined
//           ? toNumber(candidate.credits)
//           : toNumber(candidate.wallet?.balance),
//       status: candidate.status ?? null,
//       role: candidate.role ?? null,
//       avatar:
//         candidate.avatar_url ?? candidate.photo ?? candidate.avatar ?? null,
//       vehicle_number:
//         candidate.vehicle_number ??
//         candidate.vehicle_no ??
//         candidate.rc_number ??
//         null,
//       vehicle_model: candidate.vehicle_model ?? candidate.vehicle_type ?? null,
//       rc_number: candidate.rc_number ?? candidate.rc_no ?? null,
//       vehicle_capacity:
//         candidate.vehicle_capacity ?? candidate.capacity ?? null,
//       documents: candidate.documents ?? {},
//       is_active:
//         candidate.is_active !== undefined
//           ? candidate.is_active
//           : candidate.status === "active",
//       created_at: candidate.created_at ?? candidate.joined_at ?? null,
//       updated_at: candidate.updated_at ?? null,
//       address: candidate.address ?? null,
//       // include driver_profile fields if present
//       driver_profile: candidate.driver_profile ?? null,
//       // add any other fields your UI expects
//     };
//   };

//   /**
//    * Reload user/profile from server using the authenticated client.
//    * Uses POST /driver/profile/me because your backend returns profile on POST (per Postman).
//    * Merges `user` and `driver_profile` shapes when present.
//    */
//   const reloadUser = useCallback(async () => {
//     try {
//       if (!token) {
//         console.log("reloadUser: no token, skipping server fetch");
//         return null;
//       }

//       console.log("reloadUser: calling POST /driver/profile/me");
//       const resp = await client.post("/driver/profile/me");
//       const raw = resp?.data ?? resp;

//       // server might return { user: {...}, driver_profile: {...} }
//       const apiUser = raw?.user ?? raw;
//       const driverProfile = raw?.driver_profile ?? null;
//       const combined = { ...(apiUser || {}), ...(driverProfile || {}) };

//       const mapped = mapUser(combined);
//       setUser(mapped);
//       await saveAuth(token, mapped);
//       console.log("reloadUser: fetched user from API", mapped);
//       return mapped;
//     } catch (e) {
//       const status = e?.response?.status;
//       if (status === 404) {
//         console.warn(
//           "reloadUser: endpoint returned 404 — keeping stored user (if any)."
//         );
//         return user;
//       }
//       console.warn("reloadUser error:", e?.response?.data ?? e?.message ?? e);
//       return null;
//     }
//   }, [token, user]);

//   /**
//    * Restore token + cached user from storage on app start.
//    * If token exists, sets token into axios defaults and attempts to refresh canonical profile.
//    */
//   useEffect(() => {
//     (async () => {
//       try {
//         // load token into axios defaults (from AsyncStorage)
//         const t = await loadAuthTokenFromStorage();
//         // get previously saved token + user from our storage helper
//         const { token: storedToken, user: storedUser } = await getAuth();

//         if (storedToken) {
//           setToken(storedToken);
//           // ensure axios header is set; persist=false so we don't overwrite storage
//           await setAuthToken(storedToken, { persist: false });
//         }

//         if (storedUser) {
//           // set cached user immediately so UI shows something quickly
//           setUser(storedUser);
//         }

//         console.log("AuthProvider restore:", {
//           hasInMemoryToken: !!t,
//           hasStoredToken: !!storedToken,
//           hasStoredUser: !!storedUser,
//         });

//         // If token exists, attempt to revalidate / fetch canonical profile
//         if (storedToken || t) {
//           await reloadUser();
//         }
//       } catch (e) {
//         console.warn("AuthProvider restore error:", e);
//         setUser(null);
//         setToken(null);
//       } finally {
//         setLoading(false);
//       }
//     })();
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, []);

//   /**
//    * signIn accepts:
//    * - an axios response (resp) containing resp.data = { token, user, driver_profile? }
//    * - or an object { token, user, driver_profile? }
//    * - or explicit params (payload + incomingToken)
//    *
//    * It will persist token and normalized user.
//    */
//   const signIn = useCallback(async (payload = null, incomingToken = null) => {
//     try {
//       const raw = payload?.data ?? payload ?? null;

//       const resolvedToken =
//         incomingToken ||
//         raw?.token ||
//         raw?.api_token ||
//         raw?.access_token ||
//         null;

//       // payload may have user + driver_profile, or be the user itself
//       const apiUser = raw?.user ?? raw;
//       const driverProfile = raw?.driver_profile ?? null;
//       const candidateUser = apiUser
//         ? { ...apiUser, ...(driverProfile || {}) }
//         : null;

//       // If token present, set it (and persist)
//       if (resolvedToken) {
//         setToken(resolvedToken);
//         await setAuthToken(resolvedToken, { persist: true });
//       }

//       const mappedUser = candidateUser ? mapUser(candidateUser) : null;

//       // If no user in payload but token exists, try to fetch canonical profile
//       if (!mappedUser && resolvedToken) {
//         try {
//           console.log(
//             "signIn: fetching canonical profile POST /driver/profile/me"
//           );
//           const resp = await client.post("/driver/profile/me");
//           const rawMe = resp?.data ?? resp;
//           const apiUser2 = rawMe?.user ?? rawMe;
//           const driverProfile2 = rawMe?.driver_profile ?? null;
//           const combined2 = { ...(apiUser2 || {}), ...(driverProfile2 || {}) };
//           const mapped2 = mapUser(combined2);
//           setUser(mapped2);
//           await saveAuth(resolvedToken, mapped2);
//           console.log("signIn: fetched canonical profile", mapped2);
//           return;
//         } catch (err) {
//           console.warn(
//             "signIn: failed to fetch /driver/profile/me:",
//             err?.response?.data ?? err?.message
//           );
//         }
//       }

//       setUser(mappedUser);
//       await saveAuth(resolvedToken, mappedUser);
//       console.log("AuthProvider.signIn: saved", {
//         token: !!resolvedToken,
//         hasUser: !!mappedUser,
//       });
//     } catch (e) {
//       console.warn("AuthProvider.signIn error:", e);
//       throw e;
//     }
//   }, []);

//   /**
//    * updateUser: replacement for local user updates (e.g., profile edit)
//    */
//   const updateUser = useCallback(
//     async (newUser) => {
//       try {
//         const mapped = mapUser(newUser);
//         setUser(mapped);
//         await saveAuth(token, mapped);
//         console.log("AuthProvider.updateUser: saved", mapped);
//       } catch (e) {
//         console.warn("AuthProvider.updateUser error:", e);
//       }
//     },
//     [token]
//   );

//   /**
//    * signOut: clear token + user
//    */
//   const signOut = useCallback(async () => {
//     try {
//       setUser(null);
//       setToken(null);
//       await setAuthToken(null, { persist: true });
//       await clearAuth();
//       console.log("AuthProvider.signOut: cleared");
//     } catch (e) {
//       console.warn("AuthProvider.signOut error:", e);
//     }
//   }, []);

//   return (
//     <AuthContext.Provider
//       value={{
//         user,
//         token,
//         loading,
//         signIn,
//         signOut,
//         updateUser,
//         reloadUser,
//       }}
//     >
//       {children}
//     </AuthContext.Provider>
//   );
// };

// AuthProvider.propTypes = {
//   children: PropTypes.node,
// };

// export default AuthProvider;

// src/contexts/AuthContext.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import PropTypes from "prop-types";
import React, { createContext, useCallback, useEffect, useState } from "react";
import client, { loadAuthTokenFromStorage, setAuthToken } from "../api/client"; // adjust path if needed
import { clearAuth, getAuth, saveAuth } from "../storage/authStorage";

export const AuthContext = createContext({
  user: null,
  token: null,
  loading: true,
  signIn: async () => {},
  signOut: async () => {},
  updateUser: async () => {},
  reloadUser: async () => {},
});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  /**
   * Normalize a candidate user object into the keys the UI expects.
   * Accepts server shapes like { user, driver_profile } merged together.
   */
  const mapUser = (candidate = null) => {
    if (!candidate) return null;

    // helper to safely parse numbers
    const toNumber = (v) => {
      if (v === null || v === undefined) return 0;
      const n = Number(v);
      return Number.isNaN(n) ? 0 : n;
    };

    return {
      id: candidate.id ?? candidate.user_id ?? null,
      name: candidate.name ?? candidate.full_name ?? null,
      email: candidate.email ?? null,
      phone: candidate.phone ?? candidate.phone_number ?? null,
      credits:
        candidate.credits !== undefined
          ? toNumber(candidate.credits)
          : toNumber(candidate.wallet?.balance),
      status: candidate.status ?? null,
      role: candidate.role ?? null,
      avatar:
        candidate.avatar_url ?? candidate.photo ?? candidate.avatar ?? null,
      vehicle_number:
        candidate.vehicle_number ??
        candidate.vehicle_no ??
        candidate.rc_number ??
        null,
      vehicle_model: candidate.vehicle_model ?? candidate.vehicle_type ?? null,
      rc_number: candidate.rc_number ?? candidate.rc_no ?? null,
      vehicle_capacity:
        candidate.vehicle_capacity ?? candidate.capacity ?? null,
      documents: candidate.documents ?? {},
      is_active:
        candidate.is_active !== undefined
          ? candidate.is_active
          : candidate.status === "active",
      created_at: candidate.created_at ?? candidate.joined_at ?? null,
      updated_at: candidate.updated_at ?? null,
      address: candidate.address ?? null,
      // include driver_profile fields if present
      driver_profile: candidate.driver_profile ?? null,
      // add any other fields your UI expects
    };
  };

  /**
   * Reload user/profile from server using the authenticated client.
   * Uses POST /driver/profile/me because your backend returns profile on POST (per Postman).
   * Merges `user` and `driver_profile` shapes when present.
   */
  const reloadUser = useCallback(async () => {
    try {
      if (!token) {
        console.log("reloadUser: no token, skipping server fetch");
        return null;
      }

      console.log("reloadUser: calling POST /driver/profile/me");
      const resp = await client.post("/driver/profile/me");
      const raw = resp?.data ?? resp;

      // server might return { user: {...}, driver_profile: {...} }
      const apiUser = raw?.user ?? raw;
      const driverProfile = raw?.driver_profile ?? null;
      const combined = { ...(apiUser || {}), ...(driverProfile || {}) };

      const mapped = mapUser(combined);
      setUser(mapped);
      await saveAuth(token, mapped);
      console.log("reloadUser: fetched user from API", mapped);
      return mapped;
    } catch (e) {
      const status = e?.response?.status;
      if (status === 404) {
        console.warn(
          "reloadUser: endpoint returned 404 — keeping stored user (if any)."
        );
        return user;
      }
      console.warn("reloadUser error:", e?.response?.data ?? e?.message ?? e);
      return null;
    }
  }, [token, user]);

  /**
   * Restore token + cached user from storage on app start.
   * If token exists, sets token into axios defaults and attempts to refresh canonical profile.
   */
  useEffect(() => {
    (async () => {
      try {
        // load token into axios defaults (from AsyncStorage)
        const t = await loadAuthTokenFromStorage();
        // get previously saved token + user from our storage helper
        const { token: storedToken, user: storedUser } = await getAuth();

        if (storedToken) {
          setToken(storedToken);
          // ensure axios header is set; persist=false so we don't overwrite storage
          await setAuthToken(storedToken, { persist: false });

          // Defensive: ensure the exact AsyncStorage key "authToken" exists so push utilities find it
          try {
            const existing = await AsyncStorage.getItem("authToken");
            if (!existing) {
              await AsyncStorage.setItem("authToken", String(storedToken));
              console.log(
                "AuthProvider: ensured AsyncStorage key 'authToken' set from storedToken"
              );
            }
          } catch (e) {
            console.warn(
              "AuthProvider: could not ensure 'authToken' in AsyncStorage:",
              e
            );
          }
        }

        if (storedUser) {
          // set cached user immediately so UI shows something quickly
          setUser(storedUser);
        }

        console.log("AuthProvider restore:", {
          hasInMemoryToken: !!t,
          hasStoredToken: !!storedToken,
          hasStoredUser: !!storedUser,
        });

        // If token exists, attempt to revalidate / fetch canonical profile
        if (storedToken || t) {
          await reloadUser();
        }
      } catch (e) {
        console.warn("AuthProvider restore error:", e);
        setUser(null);
        setToken(null);
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * signIn accepts:
   * - an axios response (resp) containing resp.data = { token, user, driver_profile? }
   * - or an object { token, user, driver_profile? }
   * - or explicit params (payload + incomingToken)
   *
   * It will persist token and normalized user.
   */
  const signIn = useCallback(async (payload = null, incomingToken = null) => {
    try {
      const raw = payload?.data ?? payload ?? null;

      const resolvedToken =
        incomingToken ||
        raw?.token ||
        raw?.api_token ||
        raw?.access_token ||
        null;

      // payload may have user + driver_profile, or be the user itself
      const apiUser = raw?.user ?? raw;
      const driverProfile = raw?.driver_profile ?? null;
      const candidateUser = apiUser
        ? { ...apiUser, ...(driverProfile || {}) }
        : null;

      // If token present, set it (and persist)
      if (resolvedToken) {
        setToken(resolvedToken);
        await setAuthToken(resolvedToken, { persist: true });

        // ALSO persist under canonical AsyncStorage key used by push utils
        try {
          await AsyncStorage.setItem("authToken", String(resolvedToken));
          console.log("AuthProvider.signIn: saved 'authToken' in AsyncStorage");
        } catch (e) {
          console.warn(
            "AuthProvider.signIn: failed to persist 'authToken' to AsyncStorage:",
            e
          );
        }
      }

      const mappedUser = candidateUser ? mapUser(candidateUser) : null;

      // If no user in payload but token exists, try to fetch canonical profile
      if (!mappedUser && resolvedToken) {
        try {
          console.log(
            "signIn: fetching canonical profile POST /driver/profile/me"
          );
          const resp = await client.post("/driver/profile/me");
          const rawMe = resp?.data ?? resp;
          const apiUser2 = rawMe?.user ?? rawMe;
          const driverProfile2 = rawMe?.driver_profile ?? null;
          const combined2 = { ...(apiUser2 || {}), ...(driverProfile2 || {}) };
          const mapped2 = mapUser(combined2);
          setUser(mapped2);
          await saveAuth(resolvedToken, mapped2);
          console.log("signIn: fetched canonical profile", mapped2);
          return;
        } catch (err) {
          console.warn(
            "signIn: failed to fetch /driver/profile/me:",
            err?.response?.data ?? err?.message
          );
        }
      }

      setUser(mappedUser);
      await saveAuth(resolvedToken, mappedUser);
      console.log("AuthProvider.signIn: saved", {
        token: !!resolvedToken,
        hasUser: !!mappedUser,
      });
    } catch (e) {
      console.warn("AuthProvider.signIn error:", e);
      throw e;
    }
  }, []);

  /**
   * updateUser: replacement for local user updates (e.g., profile edit)
   */
  const updateUser = useCallback(
    async (newUser) => {
      try {
        const mapped = mapUser(newUser);
        setUser(mapped);
        await saveAuth(token, mapped);
        console.log("AuthProvider.updateUser: saved", mapped);
      } catch (e) {
        console.warn("AuthProvider.updateUser error:", e);
      }
    },
    [token]
  );

  /**
   * signOut: clear token + user
   */
  const signOut = useCallback(async () => {
    try {
      setUser(null);
      setToken(null);
      await setAuthToken(null, { persist: true });
      await clearAuth();
      // remove the canonical key used by push utils
      try {
        await AsyncStorage.removeItem("authToken");
        console.log(
          "AuthProvider.signOut: removed 'authToken' from AsyncStorage"
        );
      } catch (e) {
        console.warn(
          "AuthProvider.signOut: failed to remove 'authToken' from AsyncStorage:",
          e
        );
      }
      console.log("AuthProvider.signOut: cleared");
    } catch (e) {
      console.warn("AuthProvider.signOut error:", e);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        signIn,
        signOut,
        updateUser,
        reloadUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

AuthProvider.propTypes = {
  children: PropTypes.node,
};

export default AuthProvider;
