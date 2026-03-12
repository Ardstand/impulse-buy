import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowLeft, Plus, Info, Lock } from "lucide-react";
import { useApp } from "../context/AppContext";
import { apiUrl } from "../lib/api";

const CATEGORIES = [
  "General",
  "Tech",
  "Fashion",
  "Home",
  "Entertainment",
  "Food",
  "Health",
];

export function AddItem() {
  const navigate = useNavigate();
  const { isPremium, fetchData } = useApp();
  const [newItem, setNewItem] = useState({
    name: "",
    price: "",
    category: "General",
    url: "",
    notes: "",
    wait_period_hours: 48,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.name || !newItem.price) return;

    try {
      const token = localStorage.getItem("auth_token");
      const headers: any = {
        "Content-Type": "application/json",
      };
      if (token) headers["X-Auth-Token"] = token;

      const response = await fetch(apiUrl("/api/items"), {
        method: "POST",
        headers,
        credentials: "include",
        body: JSON.stringify({
          ...newItem,
          price: parseFloat(newItem.price),
          wait_period_hours: isPremium ? newItem.wait_period_hours : 48,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to add item");
      }

      await fetchData();
      navigate("/");
    } catch (error) {
      console.error("Error adding item:", error);
      alert("Failed to add item. Please try again.");
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <header className="flex items-center gap-4 mb-12">
        <button
          onClick={() => navigate(-1)}
          className="p-3 bg-zinc-900 hover:bg-zinc-800 rounded-2xl text-zinc-400 transition-colors"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <div>
          <h1 className="text-4xl font-black tracking-tighter text-zinc-100 italic uppercase leading-none">
            New Item
          </h1>
          <p className="text-zinc-500 text-sm mt-1 font-medium">
            Add a new temptation to your watchlist.
          </p>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="space-y-4">
          <div>
            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2 block ml-1">
              What are you tempted by?
            </label>
            <input
              required
              type="text"
              placeholder="e.g. Mechanical Keyboard"
              className="w-full bg-zinc-900 border border-white/5 rounded-2xl px-5 py-4 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
              value={newItem.name}
              onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2 block ml-1">
                Price ($)
              </label>
              <input
                required
                type="number"
                placeholder="0.00"
                className="w-full bg-zinc-900 border border-white/5 rounded-2xl px-5 py-4 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all font-mono"
                value={newItem.price}
                onChange={(e) =>
                  setNewItem({ ...newItem, price: e.target.value })
                }
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2 block ml-1">
                Category
              </label>
              <select
                className="w-full bg-zinc-900 border border-white/5 rounded-2xl px-5 py-4 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all appearance-none"
                value={newItem.category}
                onChange={(e) =>
                  setNewItem({ ...newItem, category: e.target.value })
                }
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2 block ml-1">
              Link (Optional)
            </label>
            <input
              type="url"
              placeholder="https://..."
              className="w-full bg-zinc-900 border border-white/5 rounded-2xl px-5 py-4 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
              value={newItem.url}
              onChange={(e) => setNewItem({ ...newItem, url: e.target.value })}
            />
          </div>

          <div>
            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2 block ml-1">
              Why do you want this?
            </label>
            <textarea
              placeholder="I saw it on TikTok and it looks cool..."
              className="w-full bg-zinc-900 border border-white/5 rounded-2xl px-5 py-4 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all h-32 resize-none"
              value={newItem.notes}
              onChange={(e) =>
                setNewItem({ ...newItem, notes: e.target.value })
              }
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-2 ml-1">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                Cooling Period (Hours)
              </label>
              {!isPremium && (
                <span className="text-[10px] font-bold text-amber-500 uppercase tracking-widest flex items-center gap-1">
                  <Lock className="w-3 h-3" /> 48h Locked
                </span>
              )}
            </div>
            <input
              type="range"
              min="24"
              max="720"
              step="24"
              disabled={!isPremium}
              className={`w-full h-2 bg-zinc-900 rounded-lg appearance-none cursor-pointer accent-emerald-500 ${!isPremium ? "opacity-50" : ""}`}
              value={newItem.wait_period_hours}
              onChange={(e) =>
                setNewItem({
                  ...newItem,
                  wait_period_hours: parseInt(e.target.value),
                })
              }
            />
            <div className="flex justify-between mt-2 px-1">
              <span className="text-[10px] text-zinc-600 font-bold">24H</span>
              <span className="text-xs text-emerald-400 font-black font-mono">
                {newItem.wait_period_hours} HOURS
              </span>
              <span className="text-[10px] text-zinc-600 font-bold">
                30 DAYS
              </span>
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="w-full bg-emerald-500 text-zinc-950 py-5 rounded-3xl font-black text-lg uppercase tracking-widest shadow-xl shadow-emerald-500/20 flex items-center justify-center gap-3 active:scale-[0.98] transition-all"
        >
          <Plus className="w-6 h-6" />
          Add to Watchlist
        </button>

        <div className="flex items-start gap-3 bg-zinc-900/50 p-4 rounded-2xl border border-white/5">
          <Info className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-zinc-500 leading-relaxed">
            Your item will be locked for {newItem.wait_period_hours} hours. Use
            this time to reflect if you truly need it or if it's just a
            temporary impulse.
          </p>
        </div>
      </form>
    </div>
  );
}
