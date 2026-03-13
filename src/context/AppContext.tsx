import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { Item, AnalyticsData, User } from "../types";
import { LocalNotifications } from "@capacitor/local-notifications";
import { apiUrl } from "../lib/api";
import { Capacitor } from "@capacitor/core";
import { Browser } from "@capacitor/browser";
import { App } from "@capacitor/app";
import { API_URL } from "../lib/api";

interface AppContextType {
  items: Item[];
  isPremium: boolean;
  analytics: AnalyticsData | null;
  isLoading: boolean;
  user: User | null;
  fetchData: () => Promise<void>;
  handleDecision: (
    id: number,
    status: "decided_buy" | "decided_save",
  ) => Promise<void>;
  simulateReady: (id: number) => Promise<void>;
  deleteItem: (id: number) => Promise<void>;
  togglePremium: () => void;
  upgradeToPro: () => Promise<void>;
  logout: () => Promise<void>;
  checkUser: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  const [isPremium, setIsPremium] = useState(false);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const paymentPendingRef = useRef(false);

  const apiFetch = (path: string, init?: RequestInit) => {
    return fetch(apiUrl(path), init);
  };

  const isCapacitor =
    typeof window !== "undefined" && Boolean((window as any).Capacitor);

  const ensureNotificationsReady = async () => {
    if (!isCapacitor) return false;

    const status = await LocalNotifications.checkPermissions();
    if (status.display !== "granted") {
      const requested = await LocalNotifications.requestPermissions();
      if (requested.display !== "granted") return false;
    }

    await LocalNotifications.createChannel({
      id: "default",
      name: "Default",
      importance: 5,
      visibility: 1,
    });

    return true;
  };

  const scheduleItemNotification = async (
    id: number,
    title: string,
    body: string,
    at: Date,
  ) => {
    if (!isCapacitor) return;
    const canNotify = await ensureNotificationsReady();
    if (!canNotify) return;

    // Cancel any existing notification for this item ID to avoid duplicates.
    await LocalNotifications.cancel({ notifications: [{ id }] });

    await LocalNotifications.schedule({
      notifications: [
        {
          id,
          title,
          body,
          schedule: { at, allowWhileIdle: true },
        },
      ],
    });
  };

  const cancelItemNotification = async (id: number) => {
    if (!isCapacitor) return;
    await LocalNotifications.cancel({ notifications: [{ id }] });
  };

  const checkUser = useCallback(async () => {
    try {
      const token = localStorage.getItem("auth_token");
      console.log(
        "Checking user status with token:",
        token ? "exists" : "none",
      );

      const headers: any = { credentials: "include" };
      if (token) {
        headers.headers = { "X-Auth-Token": token };
      }

      const url = apiUrl("/api/auth/user");
      console.log("Fetching user status from:", url);
      const res = await fetch(url, headers);

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        console.warn(
          "User status fetch failed:",
          res.status,
          res.statusText,
          text,
        );
        setUser(null);
        return;
      }

      let userData: any = null;
      try {
        userData = await res.json();
      } catch (jsonErr) {
        const text = await res.text().catch(() => "");
        console.warn("Failed to parse user JSON:", jsonErr, "response:", text);
      }

      console.log("User status response:", userData);
      setUser(userData);
      if (userData) {
        setIsPremium(!!userData.is_premium);
      }
    } catch (error) {
      console.error("Error checking user:", error);
    }
  }, []);

  const fetchData = useCallback(async () => {
    if (!user) return;
    try {
      const token = localStorage.getItem("auth_token");
      const headers: any = { credentials: "include" };
      if (token) {
        headers.headers = { "X-Auth-Token": token };
      }

      const [itemsRes, analyticsRes, settingsRes] = await Promise.all([
        apiFetch("/api/items", headers),
        apiFetch("/api/analytics", headers),
        apiFetch("/api/settings", headers),
      ]);

      if (itemsRes.status === 401) {
        setUser(null);
        return;
      }

      const itemsData = await itemsRes.json();
      const analyticsData = await analyticsRes.json();
      const settingsData = await settingsRes.json();

      setItems(itemsData);
      setAnalytics(analyticsData);
      setIsPremium(!!settingsData.is_premium);

      // Schedule a notification for each waiting item to fire when the cooling-off period ends.
      // This ensures the notification fires even if the app is closed (native scheduling).
      itemsData.forEach((item: Item) => {
        if (item.status !== "waiting") return;

        const createdMs = new Date(item.created_at).getTime();
        const readyAt = new Date(
          createdMs + item.wait_period_hours * 60 * 60 * 1000,
        );
        const now = new Date();
        const scheduleAt =
          readyAt <= now ? new Date(now.getTime() + 2000) : readyAt;

        scheduleItemNotification(
          item.id,
          "Impulse Buy",
          `Your '${item.name}' is ready to decide.`,
          scheduleAt,
        );
      });
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    checkUser().then(() => {
      setIsLoading(false);
    });
  }, [checkUser]);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user, fetchData]);

  const handleDecision = async (
    id: number,
    status: "decided_buy" | "decided_save",
  ) => {
    try {
      const token = localStorage.getItem("auth_token");
      const headers: any = {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
        credentials: "include",
      };
      if (token) headers.headers["X-Auth-Token"] = token;

      await apiFetch(`/api/items/${id}`, headers);
      await cancelItemNotification(id);
      await fetchData();
    } catch (error) {
      console.error("Error updating item:", error);
    }
  };

  const simulateReady = async (id: number) => {
    try {
      const token = localStorage.getItem("auth_token");
      const headers: any = {
        method: "POST",
        credentials: "include",
      };
      if (token) headers.headers = { "X-Auth-Token": token };

      await apiFetch(`/api/items/${id}/simulate`, headers);
      await cancelItemNotification(id);

      // Schedule a quick notification so the user sees it immediately after simulating.
      const now = new Date();
      await scheduleItemNotification(
        id,
        "Impulse Buy Ready",
        "Your simulated item is ready to decide.",
        new Date(now.getTime() + 2000),
      );

      await fetchData();
    } catch (error) {
      console.error("Error simulating ready:", error);
    }
  };

  const deleteItem = async (id: number) => {
    try {
      const token = localStorage.getItem("auth_token");
      const headers: any = {
        method: "DELETE",
        credentials: "include",
      };
      if (token) headers.headers = { "X-Auth-Token": token };

      await apiFetch(`/api/items/${id}`, headers);
      await cancelItemNotification(id);
      await fetchData();
    } catch (error) {
      console.error("Error deleting item:", error);
    }
  };

  const togglePremium = async () => {
    const nextValue = !isPremium;
    // For security, we ask for a code to upgrade.
    // In a real app, this would be a payment confirmation.
    let secret_code = "";
    if (nextValue) {
      secret_code =
        prompt("Enter Pro Upgrade Code (for testing use: UPGRADE_ME_2024):") ||
        "";
      if (!secret_code) return;
    }

    try {
      const token = localStorage.getItem("auth_token");
      const headers: any = {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_premium: nextValue, secret_code }),
        credentials: "include",
      };
      if (token) headers.headers["X-Auth-Token"] = token;

      const res = await apiFetch("/api/settings/premium", headers);
      if (!res.ok) {
        const data = await res.json();
        alert(data.error || "Failed to upgrade");
        return;
      }

      setIsPremium(nextValue);
      await fetchData();
    } catch (error) {
      console.error("Error toggling premium:", error);
    }
  };

  const upgradeToPro = async () => {
    try {
      const token = localStorage.getItem("auth_token");
      const isNative = Capacitor.isNativePlatform();
      const appUrl = isNative ? "http://10.0.2.2:3000" : window.location.origin;
      const platform = Capacitor.getPlatform();

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        "X-App-Url": appUrl,
        "X-Platform": platform,
      };
      if (token) headers["X-Auth-Token"] = token;

      const res = await apiFetch("/api/stripe/checkout", {
        method: "POST",
        credentials: "include",
        headers,
      });
      const data = await res.json();

      if (!data.url) {
        if (data.error === "Stripe is not configured") return togglePremium();
        return alert(data.error || "Failed to start checkout");
      }

      if (isNative) {
        paymentPendingRef.current = true;

        const handleConfirm = async () => {
          if (!paymentPendingRef.current) return;
          paymentPendingRef.current = false;
          await Browser.removeAllListeners();
          await App.removeAllListeners();
          await new Promise((resolve) => setTimeout(resolve, 1000));
          await checkUser();
        };

        await Browser.addListener("browserFinished", handleConfirm);
        App.addListener("appStateChange", async ({ isActive }) => {
          if (isActive) await handleConfirm();
        });

        await Browser.open({ url: data.url });
      } else {
        window.location.href = data.url;
      }
    } catch (error) {
      console.error("Stripe checkout error:", error);
      togglePremium();
    }
  };

  const logout = async () => {
    try {
      const token = localStorage.getItem("auth_token");
      const headers: any = {
        method: "POST",
        credentials: "include",
      };
      if (token) headers.headers = { "X-Auth-Token": token };

      await apiFetch("/api/auth/logout", headers);
      localStorage.removeItem("auth_token");
      setUser(null);
      setItems([]);
      setAnalytics(null);
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <AppContext.Provider
      value={{
        items,
        isPremium,
        analytics,
        isLoading,
        user,
        fetchData,
        handleDecision,
        simulateReady,
        deleteItem,
        togglePremium,
        upgradeToPro,
        logout,
        checkUser,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
}
