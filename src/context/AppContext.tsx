import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Item, AnalyticsData, User } from '../types';

interface AppContextType {
  items: Item[];
  isPremium: boolean;
  analytics: AnalyticsData | null;
  isLoading: boolean;
  user: User | null;
  fetchData: () => Promise<void>;
  handleDecision: (id: number, status: 'decided_buy' | 'decided_save') => Promise<void>;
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

  const checkUser = useCallback(async () => {
    try {
      const token = localStorage.getItem('auth_token');
      console.log('Checking user status with token:', token ? 'exists' : 'none');
      
      const headers: any = { credentials: 'include' };
      if (token) {
        headers.headers = { 'X-Auth-Token': token };
      }

      const res = await fetch('/api/auth/user', headers);
      const userData = await res.json();
      console.log('User status response:', userData);
      setUser(userData);
      if (userData) {
        setIsPremium(!!userData.is_premium);
      }
    } catch (error) {
      console.error('Error checking user:', error);
    }
  }, []);

  const fetchData = useCallback(async () => {
    if (!user) return;
    try {
      const token = localStorage.getItem('auth_token');
      const headers: any = { credentials: 'include' };
      if (token) {
        headers.headers = { 'X-Auth-Token': token };
      }

      const [itemsRes, analyticsRes, settingsRes] = await Promise.all([
        fetch('/api/items', headers),
        fetch('/api/analytics', headers),
        fetch('/api/settings', headers)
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
    } catch (error) {
      console.error('Error fetching data:', error);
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

  const handleDecision = async (id: number, status: 'decided_buy' | 'decided_save') => {
    try {
      const token = localStorage.getItem('auth_token');
      const headers: any = {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
        credentials: 'include'
      };
      if (token) headers.headers['X-Auth-Token'] = token;

      await fetch(`/api/items/${id}`, headers);
      await fetchData();
    } catch (error) {
      console.error('Error updating item:', error);
    }
  };

  const simulateReady = async (id: number) => {
    try {
      const token = localStorage.getItem('auth_token');
      const headers: any = { 
        method: 'POST',
        credentials: 'include'
      };
      if (token) headers.headers = { 'X-Auth-Token': token };

      await fetch(`/api/items/${id}/simulate`, headers);
      await fetchData();
    } catch (error) {
      console.error('Error simulating ready:', error);
    }
  };

  const deleteItem = async (id: number) => {
    try {
      const token = localStorage.getItem('auth_token');
      const headers: any = { 
        method: 'DELETE',
        credentials: 'include'
      };
      if (token) headers.headers = { 'X-Auth-Token': token };

      await fetch(`/api/items/${id}`, headers);
      await fetchData();
    } catch (error) {
      console.error('Error deleting item:', error);
    }
  };

  const togglePremium = async () => {
    const nextValue = !isPremium;
    // For security, we ask for a code to upgrade. 
    // In a real app, this would be a payment confirmation.
    let secret_code = "";
    if (nextValue) {
      secret_code = prompt("Enter Pro Upgrade Code (for testing use: UPGRADE_ME_2024):") || "";
      if (!secret_code) return;
    }

    try {
      const token = localStorage.getItem('auth_token');
      const headers: any = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_premium: nextValue, secret_code }),
        credentials: 'include'
      };
      if (token) headers.headers['X-Auth-Token'] = token;

      const res = await fetch('/api/settings/premium', headers);
      if (!res.ok) {
        const data = await res.json();
        alert(data.error || "Failed to upgrade");
        return;
      }
      
      setIsPremium(nextValue);
      await fetchData();
    } catch (error) {
      console.error('Error toggling premium:', error);
    }
  };

  const upgradeToPro = async () => {
    console.log("upgradeToPro called");
    alert("Starting upgrade process...");
    try {
      const token = localStorage.getItem('auth_token');
      const headers: any = {
        method: 'POST',
        credentials: 'include'
      };
      if (token) {
        headers.headers = { 'X-Auth-Token': token };
      }

      const res = await fetch('/api/stripe/checkout', headers);
      const data = await res.json();
      
      if (data.url) {
        window.location.href = data.url;
      } else if (data.error === "Stripe is not configured") {
        // Fallback to the manual toggle if Stripe isn't set up
        togglePremium();
      } else {
        alert(data.error || "Failed to start checkout");
      }
    } catch (error) {
      console.error('Stripe checkout error:', error);
      // Fallback
      togglePremium();
    }
  };

  const logout = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      const headers: any = { 
        method: 'POST',
        credentials: 'include'
      };
      if (token) headers.headers = { 'X-Auth-Token': token };

      await fetch('/api/auth/logout', headers);
      localStorage.removeItem('auth_token');
      setUser(null);
      setItems([]);
      setAnalytics(null);
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  return (
    <AppContext.Provider value={{ 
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
      checkUser
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
