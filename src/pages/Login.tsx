import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Mail, Lock, User, ArrowRight, Chrome } from "lucide-react";
import { useApp } from "../context/AppContext";
import { apiUrl } from "../lib/api";

export function Login() {
  const { checkUser } = useApp();
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      console.log("Received message from popup:", event.data);

      // Validate origin is from AI Studio preview or localhost
      const origin = event.origin;
      // In some environments, origin might be different or null
      // We'll check if it's from our own domain or localhost
      const isAllowedOrigin =
        origin.endsWith(".run.app") ||
        origin.includes("localhost") ||
        origin === window.location.origin;

      if (!isAllowedOrigin) {
        console.warn("Blocked message from unauthorized origin:", origin);
        return;
      }

      if (event.data?.type === "OAUTH_AUTH_SUCCESS") {
        if (event.data.token) {
          localStorage.setItem("auth_token", event.data.token);
        }
        console.log("OAuth success, checking user...");
        checkUser();
      } else if (event.data?.type === "OAUTH_AUTH_ERROR") {
        console.error("OAuth error:", event.data.error);
        setError(event.data.error || "Google authentication failed");
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [checkUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    const endpoint = isRegistering
      ? apiUrl("/api/auth/register")
      : apiUrl("/api/auth/login");
    const body = isRegistering
      ? { email, password, name }
      : { email, password };

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Authentication failed");
      }

      if (data.token) {
        localStorage.setItem("auth_token", data.token);
      }

      await checkUser();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    const width = 600;
    const height = 700;
    const left = window.screenX + (window.outerWidth - width) / 2;
    const top = window.screenY + (window.outerHeight - height) / 2;

    const authWindow = window.open(
      apiUrl("/api/auth/google"),
      "google_oauth_popup",
      `width=${width},height=${height},left=${left},top=${top}`,
    );

    if (!authWindow) {
      alert(
        "Please allow popups for this site to connect your Google account.",
      );
    }
  };

  return (
    <div className="min-h-[80vh] flex flex-col justify-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-12"
      >
        <div className="w-20 h-20 bg-emerald-500 rounded-3xl mx-auto mb-6 flex items-center justify-center shadow-2xl shadow-emerald-500/20 rotate-3">
          <Lock className="w-10 h-10 text-zinc-950" />
        </div>
        <h1 className="text-4xl font-black tracking-tighter text-zinc-100 italic uppercase leading-none mb-2">
          {isRegistering ? "Join the" : "Welcome"}
          <br />
          <span className="text-emerald-500 underline decoration-4 underline-offset-4">
            Resistance
          </span>
        </h1>
        <p className="text-zinc-500 text-sm font-medium">
          {isRegistering
            ? "Start your journey to financial freedom."
            : "Log in to control your impulses."}
        </p>
      </motion.div>

      <div className="glass p-8 rounded-[2.5rem] border border-white/5 shadow-2xl max-w-md mx-auto w-full">
        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegistering && (
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-zinc-900/50 border border-white/5 rounded-2xl py-4 pl-12 pr-4 text-sm font-medium focus:outline-none focus:border-emerald-500/50 transition-colors"
                  placeholder="John Doe"
                  required
                />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-zinc-900/50 border border-white/5 rounded-2xl py-4 pl-12 pr-4 text-sm font-medium focus:outline-none focus:border-emerald-500/50 transition-colors"
                placeholder="you@example.com"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-zinc-900/50 border border-white/5 rounded-2xl py-4 pl-12 pr-4 text-sm font-medium focus:outline-none focus:border-emerald-500/50 transition-colors"
                placeholder="••••••••"
                required
              />
            </div>
          </div>

          {error && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-red-400 text-xs font-bold text-center"
            >
              {error}
            </motion.p>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-zinc-100 text-zinc-950 font-black py-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-emerald-500 transition-colors disabled:opacity-50 active:scale-[0.98]"
          >
            {isLoading
              ? "Processing..."
              : isRegistering
                ? "Create Account"
                : "Sign In"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="relative my-8">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-white/5"></div>
          </div>
          <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-widest">
            <span className="bg-zinc-950 px-4 text-zinc-600">
              Or continue with
            </span>
          </div>
        </div>

        <button
          onClick={handleGoogleLogin}
          className="w-full bg-zinc-900 border border-white/5 text-zinc-300 font-bold py-4 rounded-2xl flex items-center justify-center gap-3 hover:bg-white/5 transition-colors active:scale-[0.98]"
        >
          <Chrome className="w-5 h-5" />
          Google Account
        </button>

        <p className="text-center mt-8 text-xs text-zinc-500 font-medium">
          {isRegistering
            ? "Already have an account?"
            : "Don't have an account?"}{" "}
          <button
            onClick={() => setIsRegistering(!isRegistering)}
            className="text-emerald-500 font-bold hover:underline"
          >
            {isRegistering ? "Sign In" : "Register Now"}
          </button>
        </p>
      </div>
    </div>
  );
}
