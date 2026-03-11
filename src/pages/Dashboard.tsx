import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { ShoppingBag, Flame, Trophy } from "lucide-react";
import { useApp } from "../context/AppContext";
import { ItemRow } from "../components/features/ItemRow";

export function Dashboard() {
  const {
    items,
    analytics,
    handleDecision,
    simulateReady,
    deleteItem,
    isLoading,
  } = useApp();

  const activeItems = items.filter((i) => i.status === "waiting");
  const historyItems = items.filter((i) => i.status !== "waiting").slice(0, 5);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black tracking-tighter text-zinc-100 italic uppercase mb-2">
            Watchlist
          </h1>
          <p className="text-zinc-500 text-sm font-medium">
            You have {activeItems.length} items cooling off.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-orange-500/10 px-4 py-2 rounded-2xl border border-orange-500/20">
            <Flame className="w-5 h-5 text-orange-500 fill-orange-500" />
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-orange-500/60 uppercase tracking-widest leading-none">
                Streak
              </span>
              <span className="text-lg font-black text-orange-500 leading-none">
                {analytics?.streak || 0} Items
              </span>
            </div>
          </div>
        </div>
      </header>

      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Active Temptations
          </h2>
        </div>

        {activeItems.length === 0 ? (
          <div className="glass rounded-[2.5rem] p-16 text-center border-dashed border-white/5">
            <div className="w-20 h-20 bg-zinc-900 rounded-3xl mx-auto mb-6 flex items-center justify-center">
              <ShoppingBag className="w-10 h-10 text-zinc-700" />
            </div>
            <h3 className="text-xl font-bold text-zinc-300 mb-2">
              Your list is empty
            </h3>
            <p className="text-zinc-500 text-sm max-w-xs mx-auto">
              Add something you're tempted to buy and let the cooling-off period
              work its magic.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence mode="popLayout">
              {activeItems.map((item) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  onDecision={handleDecision}
                  onSimulate={simulateReady}
                  onDelete={deleteItem}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </section>

      {historyItems.length > 0 && (
        <section className="pt-12 border-t border-zinc-900">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">
              Recent Decisions
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 opacity-60 hover:opacity-100 transition-opacity">
            {historyItems.map((item) => (
              <ItemRow
                key={item.id}
                item={item}
                onDecision={handleDecision}
                onSimulate={simulateReady}
                onDelete={deleteItem}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
