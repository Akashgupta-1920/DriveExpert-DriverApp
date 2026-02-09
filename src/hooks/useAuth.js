// src/hooks/useAuth.js
import { useCallback, useEffect, useState } from "react";
import client, { loadAuthTokenFromStorage, setAuthToken } from "../api/client";
import { clearAuth, getAuth, saveAuth } from "../storage/authStorage";

/**
 * map server user shape to UI-friendly shape
 * adjust mapping to match your API response
 */
function mapUser(candidate = null) {
  if (!candidate) return null;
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
    credits: candidate.credits !== undefined ? toNumber(candidate.credits) : toNumber(candidate.wallet?.balance),
    status: candidate.status ?? null,
    role: candidate.role ?? null,
    avatar: candidate.avatar_url ?? candidate.photo ?? candidate.avatar ?? null,
    vehicle_number: candidate.vehicle_number ?? candidate.vehicle_no ?? candidate.rc_number ?? null,
    vehicle_model: candidate.vehicle_model ?? candidate.vehicle_type ?? null,
    rc_number: candidate.rc_number ?? candidate.rc_no ?? null,
    vehicle_capacity: candidate.vehicle_capacity ?? candidate.capacity ?? null,
    documents: candidate.kyc_documents ?? candidate.documents ?? {},
    is_active: candidate.is_active !== undefined ? candidate.is_active : candidate.account_status === "active" || candidate.status === "active",
    created_at: candidate.created_at ?? candidate.joined_at ?? null,
    updated_at: candidate.updated_at ?? null,
    address: candidate.address ?? null,
    driver_profile: candidate.driver_profile ?? candidate,
  };
}

export default function useAuth() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // restore token + user on mount
  useEffect(() => {
    (async () => {
      try {
        const t = await loadAuthTokenFromStorage(); // sets axios header if found
        const stored = await getAuth();
        if (stored?.token) {
          setToken(stored.token);
          await setAuthToken(stored.token, { persist: false });
        }
        if (stored?.user) {
          setUser(stored.user);
        }

        // if we now have a token, try reloading canonical profile
        if (stored?.token || t) {
          await reloadUserInternal(stored?.token ?? t);
        }
      } catch (e) {
        console.warn("useAuth restore error:", e);
        setUser(null);
        setToken(null);
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // internal reload function
  const reloadUserInternal = useCallback(async (useToken = null) => {
    try {
      if (!useToken && !token) {
        console.log("reloadUserInternal: no token, skipping");
        return null;
      }
      // ensure axios has header
      if (useToken) await setAuthToken(useToken, { persist: false });
      console.log("reloadUserInternal: calling POST /driver/profile/me");
      const resp = await client.post("/driver/profile/me"); // your API returns driver_profile + user
      // resp could be { user: {...}, driver_profile: {...} } or combined
      const apiUser = resp?.user ?? resp;
      const driverProfile = resp?.driver_profile ?? null;
      const combined = { ...(apiUser || {}), ...(driverProfile || {}) };
      const mapped = mapUser(combined);
      setUser(mapped);
      const tok = useToken ?? token;
      await saveAuth(tok, mapped);
      console.log("reloadUserInternal: fetched user", mapped);
      return mapped;
    } catch (e) {
      console.warn("reloadUserInternal error:", e?.response?.data ?? e?.message ?? e);
      return null;
    }
  }, [token]);

  // public reloadUser
  const reloadUser = useCallback(() => reloadUserInternal(token), [reloadUserInternal, token]);

  // signIn expects either (token, user) OR an API response containing token + user
  const signIn = useCallback(
    async (maybeTokenOrResp, maybeUser) => {
      try {
        let resolvedToken = null;
        let candidateUser = null;

        // case: signIn(token, user)
        if (typeof maybeTokenOrResp === "string") {
          resolvedToken = maybeTokenOrResp;
          candidateUser = maybeUser ?? null;
        } else if (typeof maybeTokenOrResp === "object" && maybeTokenOrResp !== null) {
          const payload = maybeTokenOrResp?.data ?? maybeTokenOrResp;
          resolvedToken = payload?.token ?? payload?.access_token ?? payload?.api_token ?? null;
          candidateUser = payload?.user ?? payload;
          // If payload contains both user and driver_profile merge them
          if (payload?.driver_profile && payload?.user) {
            candidateUser = { ...(payload.user || {}), ...(payload.driver_profile || {}) };
          }
        }

        if (resolvedToken) {
          setToken(resolvedToken);
          await setAuthToken(resolvedToken, { persist: true });
        }

        if (!candidateUser && resolvedToken) {
          // fetch canonical profile if API didn't include user
          const mapped = await reloadUserInternal(resolvedToken);
          return mapped;
        }

        const mappedUser = mapUser(candidateUser);
        setUser(mappedUser);
        await saveAuth(resolvedToken, mappedUser);
        console.log("signIn: saved token+user");
        return mappedUser;
      } catch (e) {
        console.warn("signIn error:", e);
        throw e;
      }
    },
    [reloadUserInternal]
  );

  const updateUser = useCallback(
    async (newUser) => {
      try {
        const mapped = mapUser(newUser);
        setUser(mapped);
        await saveAuth(token, mapped);
        console.log("updateUser saved");
        return mapped;
      } catch (e) {
        console.warn("updateUser error:", e);
        return null;
      }
    },
    [token]
  );

  const signOut = useCallback(async () => {
    try {
      setUser(null);
      setToken(null);
      await setAuthToken(null, { persist: true });
      await clearAuth();
      console.log("signed out");
    } catch (e) {
      console.warn("signOut error:", e);
    }
  }, []);

  return { user, token, loading, signIn, signOut, reloadUser, updateUser };
}
