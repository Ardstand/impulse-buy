import React, { useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
  Navigate,
  useNavigate,
} from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { AppProvider, useApp } from "./context/AppContext";
import { TopNav } from "./components/layout/TopNav";
import { Dashboard } from "./pages/Dashboard";
import { Analytics } from "./pages/Analytics";
import { AddItem } from "./pages/AddItem";
import { Settings } from "./pages/Settings";
import { SharedWatchlist } from "./pages/SharedWatchlist";
import { Login } from "./pages/Login";
import { Landing } from "./pages/Landing";
import { UpsellModal } from "./components/features/UpsellModal";
import { App as CapacitorApp } from "@capacitor/app";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useApp();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-950">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function AnimatedRoutes() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isPremium, analytics, upgradeToPro, user } = useApp();
  const [showUpsell, setShowUpsell] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && (window as any).Capacitor) {
      // Handle initial launch URL
      CapacitorApp.getLaunchUrl().then((result) => {
        if (result?.url) {
          const url = new URL(result.url);
          if (url.pathname === "/settings") {
            navigate(url.pathname + url.search);
          }
        }
      });

      // Listen for subsequent URL opens
      CapacitorApp.addListener("appUrlOpen", (event) => {
        const url = new URL(event.url);
        if (url.pathname === "/settings") {
          navigate(url.pathname + url.search);
        }
      });
    }
  }, [navigate]);

  useEffect(() => {
    if (
      !isPremium &&
      analytics &&
      analytics.totalSaved > 100 &&
      !localStorage.getItem("upsell_shown")
    ) {
      setShowUpsell(true);
      localStorage.setItem("upsell_shown", "true");
    }
  }, [isPremium, analytics]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-emerald-500/30">
      {user && <TopNav />}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <AnimatePresence mode="wait">
          <Routes location={location}>
            <Route
              path="/login"
              element={
                user ? (
                  <Navigate to="/dashboard" replace />
                ) : (
                  <PageWrapper>
                    <Login />
                  </PageWrapper>
                )
              }
            />

            <Route
              path="/"
              element={
                user ? (
                  <Navigate to="/dashboard" replace />
                ) : (
                  <PageWrapper>
                    <Landing />
                  </PageWrapper>
                )
              }
            />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <PageWrapper>
                    <Dashboard />
                  </PageWrapper>
                </ProtectedRoute>
              }
            />
            <Route
              path="/analytics"
              element={
                <ProtectedRoute>
                  <PageWrapper>
                    <Analytics />
                  </PageWrapper>
                </ProtectedRoute>
              }
            />
            <Route
              path="/add"
              element={
                <ProtectedRoute>
                  <PageWrapper>
                    <AddItem />
                  </PageWrapper>
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <PageWrapper>
                    <Settings />
                  </PageWrapper>
                </ProtectedRoute>
              }
            />
            <Route
              path="/share/:token"
              element={
                <PageWrapper>
                  <SharedWatchlist />
                </PageWrapper>
              }
            />
          </Routes>
        </AnimatePresence>
      </main>

      <UpsellModal
        isOpen={showUpsell}
        onClose={() => setShowUpsell(false)}
        onUpgrade={upgradeToPro}
        totalSaved={analytics?.totalSaved || 0}
      />
    </div>
  );
}

function PageWrapper({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -10 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Router>
        <AnimatedRoutes />
      </Router>
    </AppProvider>
  );
}
