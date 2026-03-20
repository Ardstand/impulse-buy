import React, { useEffect, useState } from "react";
import {
  User,
  Bell,
  Share2,
  FileText,
  LogOut,
  ChevronRight,
  Zap,
  CheckCircle2,
  XCircle,
  Mail,
  Copy,
  ExternalLink,
  Check,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { useSearchParams } from "react-router-dom";
import { Capacitor } from "@capacitor/core";

export function Settings() {
  const { isPremium, upgradeToPro, user, logout, fetchData, checkUser } =
    useApp();
  const [searchParams] = useSearchParams();
  const success = searchParams.get("success");
  const sessionId = searchParams.get("session_id");
  const canceled = searchParams.get("canceled");

  const [shareLink, setShareLink] = useState<string | null>(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [emailCopied, setEmailCopied] = useState(false);

  const CONTACT_EMAIL = "developer@impulsebuy.cc";

  const copyEmail = () => {
    navigator.clipboard.writeText(CONTACT_EMAIL).then(() => {
      setEmailCopied(true);
      setTimeout(() => setEmailCopied(false), 2000);
    });
  };

  // When user returns from Stripe with success + session_id, confirm the payment
  // server-side and upgrade them (webhook often doesn't reach localhost).
  useEffect(() => {
    if (!success || !sessionId) return;
    if (Capacitor.isNativePlatform()) return;

    const confirm = async () => {
      try {
        const token = localStorage.getItem("auth_token");
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (token) headers["X-Auth-Token"] = token;

        const res = await fetch("/api/stripe/confirm-success", {
          method: "POST",
          headers,
          credentials: "include",
          body: JSON.stringify({ session_id: sessionId }),
        });
        if (res.ok) {
          await checkUser(); // ← was fetchData()
          // Clean up URL
          window.history.replaceState({}, "", "/settings");
        }
      } catch (e) {
        console.error("Confirm payment failed:", e);
      }
    };

    confirm();
  }, [success, sessionId, fetchData]);

  const openProfileModal = () => {
    setProfileName(user?.name ?? "");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordMessage(null);
    setShowProfileModal(true);
  };

  const changePassword = async () => {
    if (user?.google_id) return;
    const cur = currentPassword.trim();
    const newP = newPassword.trim();
    const conf = confirmPassword.trim();
    if (!cur || !newP) {
      setPasswordMessage({
        type: "error",
        text: "Current and new password are required.",
      });
      return;
    }
    if (newP.length < 6) {
      setPasswordMessage({
        type: "error",
        text: "New password must be at least 6 characters.",
      });
      return;
    }
    if (newP !== conf) {
      setPasswordMessage({
        type: "error",
        text: "New password and confirmation do not match.",
      });
      return;
    }
    setPasswordSaving(true);
    setPasswordMessage(null);
    try {
      const token = localStorage.getItem("auth_token");
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) headers["X-Auth-Token"] = token;
      const res = await fetch("/api/profile/password", {
        method: "PATCH",
        headers,
        credentials: "include",
        body: JSON.stringify({ currentPassword: cur, newPassword: newP }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPasswordMessage({
          type: "error",
          text: data.error || "Failed to change password",
        });
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMessage({ type: "success", text: "Password updated." });
    } catch (e: any) {
      setPasswordMessage({
        type: "error",
        text: e.message || "Could not change password",
      });
    } finally {
      setPasswordSaving(false);
    }
  };

  const saveProfile = async () => {
    const name = profileName.trim();
    if (!name) return;
    setProfileSaving(true);
    try {
      const token = localStorage.getItem("auth_token");
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) headers["X-Auth-Token"] = token;
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers,
        credentials: "include",
        body: JSON.stringify({ name }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to update profile");
      }
      await checkUser();
      setShowProfileModal(false);
    } catch (e: any) {
      alert(e.message || "Could not update profile");
    } finally {
      setProfileSaving(false);
    }
  };

  const openSharedWatchlist = async () => {
    if (!isPremium) return;
    try {
      const token = localStorage.getItem("auth_token");
      const headers: any = {
        method: "POST",
        credentials: "include",
      };
      if (token) {
        headers.headers = { "X-Auth-Token": token };
      }

      const res = await fetch("/api/watchlist/share", headers);
      if (!res.ok) {
        throw new Error("Failed to create shared watchlist link");
      }
      const data = await res.json();
      setShareLink(data.url);
      setShowShareModal(true);
    } catch (error) {
      console.error("Error creating shared watchlist link:", error);
      alert("Could not create share link. Please try again.");
    }
  };

  const exportData = async () => {
    if (!isPremium) return;
    try {
      const token = localStorage.getItem("auth_token");
      const fetchOptions: any = { credentials: "include" };
      if (token) fetchOptions.headers = { "X-Auth-Token": token };

      const response = await fetch("/api/items", fetchOptions);
      const data = await response.json();
      const csvHeaders = [
        "Name",
        "Price",
        "Category",
        "Status",
        "Created At",
        "Decision At",
      ];
      const csvContent = [
        csvHeaders.join(","),
        ...data.map((item: any) =>
          [
            item.name,
            item.price,
            item.category,
            item.status,
            item.created_at,
            item.decision_at || "",
          ].join(","),
        ),
      ].join("\n");

      const blob = new Blob([csvContent], { type: "text/csv" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.setAttribute("hidden", "");
      a.setAttribute("href", url);
      a.setAttribute("download", "impulse_buy_report.csv");
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (error) {
      console.error("Export failed:", error);
    }
  };

  const sections = [
    {
      title: "Account",
      items: [
        {
          icon: User,
          label: "Profile",
          value: user?.email || "Not logged in",
          onClick: openProfileModal,
        },
      ],
    },
    {
      title: "Preferences",
      items: [
        { icon: Bell, label: "Notifications", value: "Enabled" },
        {
          icon: Share2,
          label: "Shared Watchlists",
          value: isPremium ? "Share your items" : "Pro Feature",
          locked: !isPremium,
          onClick: isPremium ? openSharedWatchlist : undefined,
        },
        {
          icon: FileText,
          label: "Export Data (CSV)",
          value: isPremium ? "Download Now" : "Pro Feature",
          locked: !isPremium,
          onClick: exportData,
        },
      ],
    },
  ];

  return (
    <div className="max-w-2xl mx-auto">
      <header className="mb-12">
        <h1 className="text-4xl font-black tracking-tighter text-zinc-100 italic uppercase mb-2 leading-none">
          Settings
        </h1>
        <p className="text-zinc-500 text-sm font-medium">
          Manage your account and preferences.
        </p>
      </header>

      {success && (
        <div className="mb-8 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center gap-3 text-emerald-400">
          <CheckCircle2 className="w-5 h-5" />
          <p className="text-sm font-bold">
            Payment successful! Welcome to Impulse Control Pro.
          </p>
        </div>
      )}

      {canceled && (
        <div className="mb-8 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3 text-red-400">
          <XCircle className="w-5 h-5" />
          <p className="text-sm font-bold">
            Payment canceled. No charges were made.
          </p>
        </div>
      )}

      {!isPremium && (
        <button
          onClick={upgradeToPro}
          className="w-full mb-8 p-6 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-3xl flex items-center justify-between shadow-xl shadow-emerald-500/20 group active:scale-[0.98] transition-all"
        >
          <div className="text-left">
            <h3 className="text-zinc-950 font-black text-xl italic uppercase leading-tight">
              Upgrade to Pro
            </h3>
            <p className="text-zinc-900/70 text-xs font-bold uppercase tracking-wider">
              Unlock all features for $9.99
            </p>
          </div>
          <div className="w-12 h-12 bg-zinc-950 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
            <Zap className="w-6 h-6 text-emerald-400 fill-emerald-400" />
          </div>
        </button>
      )}

      {isPremium && (
        <div className="mb-8 p-6 bg-zinc-900/50 border border-emerald-500/20 rounded-3xl flex items-center justify-between">
          <div className="text-left">
            <h3 className="text-emerald-400 font-black text-xl italic uppercase leading-tight">
              Pro Member
            </h3>
            <p className="text-zinc-500 text-xs font-bold uppercase tracking-wider">
              Active Subscription
            </p>
          </div>
          <div className="w-12 h-12 bg-emerald-500/10 rounded-full flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6 text-emerald-400" />
          </div>
        </div>
      )}

      <div className="space-y-8">
        {sections.map((section) => (
          <div key={section.title}>
            <h2 className="text-[10px] font-bold text-zinc-600 uppercase tracking-[0.2em] mb-4 ml-1">
              {section.title}
            </h2>
            <div className="glass rounded-3xl overflow-hidden border border-white/5">
              {section.items.map((item, i) => (
                <button
                  key={item.label}
                  onClick={item.onClick}
                  className={`w-full flex items-center justify-between p-5 hover:bg-white/5 transition-colors ${i !== section.items.length - 1 ? "border-b border-white/5" : ""}`}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-zinc-900 rounded-2xl flex items-center justify-center">
                      <item.icon
                        className={`w-5 h-5 ${item.locked ? "text-zinc-600" : "text-zinc-400"}`}
                      />
                    </div>
                    <div className="text-left">
                      <p
                        className={`text-sm font-bold ${item.locked ? "text-zinc-500" : "text-zinc-200"}`}
                      >
                        {item.label}
                      </p>
                      <p className="text-[10px] text-zinc-500 font-medium uppercase tracking-wider">
                        {item.value}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-zinc-700" />
                </button>
              ))}
            </div>
          </div>
        ))}

        {/* Support / Contact section */}
        <div>
          <h2 className="text-[10px] font-bold text-zinc-600 uppercase tracking-[0.2em] mb-4 ml-1">
            Support
          </h2>
          <div className="glass rounded-3xl overflow-hidden border border-white/5 p-5">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 bg-zinc-900 rounded-2xl flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5 text-zinc-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-zinc-200 mb-0.5">
                  Contact
                </p>
                <p className="text-[10px] text-zinc-500 font-medium uppercase tracking-wider mb-3">
                  Questions, bugs, or feedback
                </p>
                <p className="text-xs text-zinc-400 font-mono mb-4 truncate">
                  {CONTACT_EMAIL}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={copyEmail}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-800 border border-zinc-700 text-[11px] font-bold uppercase tracking-wide text-zinc-300 hover:bg-zinc-700 hover:text-zinc-100 transition-colors"
                  >
                    {emailCopied ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        Copy email
                      </>
                    )}
                  </button>
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-bold uppercase tracking-wide text-emerald-400 hover:bg-emerald-500/20 transition-colors"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Open in Mail
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        <button
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 p-5 text-red-400 font-bold text-sm bg-red-500/5 rounded-3xl border border-red-500/10 hover:bg-red-500/10 transition-colors active:scale-[0.98]"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>

      {showProfileModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 px-4">
          <div className="max-w-md w-full bg-zinc-950 border border-zinc-800 rounded-3xl p-6 shadow-xl">
            <h3 className="text-lg font-black text-zinc-100 mb-2">Profile</h3>
            <p className="text-xs text-zinc-500 mb-4">
              Your account details. You can update your display name below.
            </p>
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">
                  Email
                </label>
                <div className="bg-zinc-900 rounded-2xl px-3 py-2.5 text-sm text-zinc-400 border border-zinc-800">
                  {user?.email ?? "—"}
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">
                  Display name
                </label>
                <input
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  placeholder="Your name"
                  className="w-full bg-zinc-900 rounded-2xl px-3 py-2.5 text-sm text-zinc-100 border border-zinc-800 focus:border-emerald-500/50 focus:outline-none placeholder:text-zinc-600"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">
                  Security
                </label>
                <div className="bg-zinc-900 rounded-2xl px-3 py-2.5 text-sm text-zinc-400 border border-zinc-800">
                  {user?.google_id ? "Google Auth" : "Password Protected"}
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">
                  Plan
                </label>
                <div className="bg-zinc-900 rounded-2xl px-3 py-2.5 text-sm text-zinc-400 border border-zinc-800">
                  {isPremium ? "Pro Plan" : "Free Tier"}
                </div>
              </div>
              {user?.created_at && (
                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">
                    Member since
                  </label>
                  <div className="bg-zinc-900 rounded-2xl px-3 py-2.5 text-sm text-zinc-400 border border-zinc-800">
                    {new Date(user.created_at).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </div>
                </div>
              )}
              {!user?.google_id && (
                <div className="pt-2 border-t border-zinc-800">
                  <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-3">
                    Change password
                  </p>
                  <div className="space-y-3">
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Current password"
                      className="w-full bg-zinc-900 rounded-2xl px-3 py-2.5 text-sm text-zinc-100 border border-zinc-800 focus:border-emerald-500/50 focus:outline-none placeholder:text-zinc-600"
                    />
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="New password (min 6 characters)"
                      className="w-full bg-zinc-900 rounded-2xl px-3 py-2.5 text-sm text-zinc-100 border border-zinc-800 focus:border-emerald-500/50 focus:outline-none placeholder:text-zinc-600"
                    />
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                      className="w-full bg-zinc-900 rounded-2xl px-3 py-2.5 text-sm text-zinc-100 border border-zinc-800 focus:border-emerald-500/50 focus:outline-none placeholder:text-zinc-600"
                    />
                    {passwordMessage && (
                      <p
                        className={`text-xs font-medium ${passwordMessage.type === "success" ? "text-emerald-400" : "text-red-400"}`}
                      >
                        {passwordMessage.text}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={changePassword}
                      disabled={passwordSaving}
                      className="w-full py-2 rounded-full bg-zinc-800 text-zinc-200 text-[11px] font-bold uppercase tracking-wide hover:bg-zinc-700 disabled:opacity-50 disabled:pointer-events-none border border-zinc-700"
                    >
                      {passwordSaving ? "Updating…" : "Change password"}
                    </button>
                  </div>
                </div>
              )}
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setShowProfileModal(false)}
                className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-zinc-400 hover:text-zinc-200"
              >
                Cancel
              </button>
              <button
                onClick={saveProfile}
                disabled={profileSaving || !profileName.trim()}
                className="px-4 py-1.5 rounded-full bg-emerald-500 text-zinc-950 text-[11px] font-bold uppercase tracking-wide hover:bg-emerald-400 disabled:opacity-50 disabled:pointer-events-none"
              >
                {profileSaving ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showShareModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 px-4">
          <div className="max-w-md w-full bg-zinc-950 border border-zinc-800 rounded-3xl p-6 shadow-xl">
            <h3 className="text-lg font-black text-zinc-100 mb-2">
              Shared watchlist link
            </h3>
            <p className="text-xs text-zinc-500 mb-4">
              Anyone with this link can view a read-only copy of your watchlist.
            </p>
            <div className="bg-zinc-900 rounded-2xl px-3 py-2 text-[11px] text-zinc-300 break-all border border-zinc-800 mb-4">
              {shareLink || "Generating link..."}
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setShowShareModal(false)}
                className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-zinc-400 hover:text-zinc-200"
              >
                Close
              </button>
              {shareLink && (
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(shareLink);
                  }}
                  className="px-4 py-1.5 rounded-full bg-emerald-500 text-zinc-950 text-[11px] font-bold uppercase tracking-wide hover:bg-emerald-400"
                >
                  Copy link
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="mt-12 text-center">
        <p className="text-[10px] text-zinc-700 font-bold uppercase tracking-widest">
          Impulse Buy Blocker v2.0.0
        </p>
        <p className="text-[10px] text-zinc-800 mt-1">
          Crafted for financial freedom
        </p>
      </div>
    </div>
  );
}
