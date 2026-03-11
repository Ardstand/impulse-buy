import React from "react";
import { Lock, Trophy, TrendingUp, Wallet, Zap } from "lucide-react";
import { useApp } from "../context/AppContext";
import { AnalyticsCharts } from "../components/features/AnalyticsCharts";

function StatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="glass rounded-[2rem] p-6 border border-white/5 hover:border-white/10 transition-colors">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 bg-zinc-900 rounded-xl">{icon}</div>
        <span className="text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">
          {label}
        </span>
      </div>
      <p className={`text-3xl font-black ${color} font-mono tracking-tighter`}>
        {value}
      </p>
    </div>
  );
}

export function Analytics() {
  const { analytics, isPremium, isLoading } = useApp();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      <header>
        <h1 className="text-4xl font-black tracking-tighter text-zinc-100 italic uppercase mb-2">
          Statistics
        </h1>
        <p className="text-zinc-500 text-sm font-medium">
          Your financial discipline at a glance.
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={<TrendingUp className="w-5 h-5 text-emerald-400" />}
          label="Total Saved"
          value={`$${analytics?.totalSaved.toLocaleString()}`}
          color="text-emerald-400"
        />
        <StatCard
          icon={<Wallet className="w-5 h-5 text-red-400" />}
          label="Total Spent"
          value={`$${analytics?.totalSpent.toLocaleString()}`}
          color="text-zinc-300"
        />
        <StatCard
          icon={<Trophy className="w-5 h-5 text-amber-400" />}
          label="Streak"
          value={`${analytics?.streak || 0} Items`}
          color="text-amber-400"
        />
        <StatCard
          icon={<Zap className="w-5 h-5 text-blue-400" />}
          label="Efficiency"
          value={`${analytics?.totalSaved && analytics?.totalSpent ? Math.round((analytics.totalSaved / (analytics.totalSaved + analytics.totalSpent)) * 100) : 0}%`}
          color="text-blue-400"
        />
      </div>

      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">
            Achievements
          </h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {analytics?.badges.map((badge) => (
            <div
              key={badge}
              className="flex flex-col items-center gap-3 bg-zinc-900/50 p-6 rounded-[2rem] border border-white/5 transition-transform hover:scale-105"
            >
              <div className="w-14 h-14 bg-emerald-500/10 rounded-full flex items-center justify-center shadow-inner">
                <Trophy className="w-7 h-7 text-emerald-400" />
              </div>
              <span className="text-[10px] font-black text-zinc-400 uppercase text-center tracking-wider">
                {badge}
              </span>
            </div>
          ))}
          {(!analytics?.badges || analytics.badges.length === 0) && (
            <div className="col-span-full py-12 text-center glass rounded-3xl border-dashed border-white/5">
              <p className="text-zinc-600 text-sm italic">
                No badges earned yet. Keep saving!
              </p>
            </div>
          )}
        </div>
      </section>

      <div className="relative pt-12 border-t border-zinc-900">
        {!isPremium && (
          <div className="absolute inset-0 bg-zinc-950/60 backdrop-blur-[2px] z-10 flex flex-col items-center justify-center p-8 text-center rounded-3xl border border-white/5">
            <Lock className="w-10 h-10 text-amber-500 mb-4" />
            <h4 className="text-xl font-bold text-zinc-100 mb-2 italic uppercase">
              Pro Analytics
            </h4>
            <p className="text-zinc-400 text-sm mb-6 max-w-[240px]">
              Unlock deep insights into your spending habits and category
              breakdowns.
            </p>
            <button className="bg-emerald-500 text-zinc-950 px-8 py-3 rounded-full font-black text-sm uppercase tracking-wider shadow-lg shadow-emerald-500/20">
              Upgrade to Pro
            </button>
          </div>
        )}

        {analytics && <AnalyticsCharts data={analytics} />}
      </div>
    </div>
  );
}
