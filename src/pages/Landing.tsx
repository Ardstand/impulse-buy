import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  Clock,
  ShieldCheck,
  Smartphone,
  Zap,
  Mail,
  Copy,
  Check,
  ExternalLink,
} from "lucide-react";

// ── Live countdown timer hook ──────────────────────────────────────────────
function useCountdown(totalSeconds: number) {
  const [remaining, setRemaining] = useState(totalSeconds);
  useEffect(() => {
    const id = setInterval(() => setRemaining((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, []);
  const h = Math.floor(remaining / 3600);
  const m = Math.floor((remaining % 3600) / 60);
  const s = remaining % 60;
  return {
    hours: String(h).padStart(2, "0"),
    mins: String(m).padStart(2, "0"),
    secs: String(s).padStart(2, "0"),
    progress: (remaining / totalSeconds) * 100,
  };
}

// ── Stat strip ────────────────────────────────────────────────────────────
const STATS = [
  { value: "€2,840", label: "Saved this month by skipping" },
  { value: "73%", label: "Of tracked items get skipped" },
  { value: "48h", label: "The only rule you need" },
];

// ── Feature grid ──────────────────────────────────────────────────────────
const FEATURES = [
  {
    icon: <Clock className="w-5 h-5 text-emerald-400" />,
    title: "Delay, then decide",
    description:
      "Add any item. A countdown starts. Buy only when it runs out — if you still want it.",
  },
  {
    icon: <BarChart3 className="w-5 h-5 text-emerald-400" />,
    title: "Track your saves",
    description:
      "See exactly how much you've avoided spending. The number gets addictive.",
  },
  {
    icon: <ShieldCheck className="w-5 h-5 text-emerald-400" />,
    title: "Private by default",
    description: "No ads, no data selling. Your wishlist stays yours.",
  },
  {
    icon: <Smartphone className="w-5 h-5 text-emerald-400" />,
    title: "Web & mobile",
    description:
      "Add items from anywhere, including on the shop floor. Coming soon on Android and iOS.",
  },
];

// ── Queue preview items ───────────────────────────────────────────────────
const QUEUE = [
  { name: "Aeron Chair (Remastered)", timeLeft: "41h left" },
  { name: "Kindle Paperwhite 2024", timeLeft: "46h left" },
];

const CONTACT_EMAIL = "developer@impulsebuy.cc";

// ── Main component ────────────────────────────────────────────────────────
export function Landing() {
  const navigate = useNavigate();
  const [emailCopied, setEmailCopied] = useState(false);

  const copyEmail = () => {
    navigator.clipboard.writeText(CONTACT_EMAIL).then(() => {
      setEmailCopied(true);
      setTimeout(() => setEmailCopied(false), 2000);
    });
  };

  // Demo item: 33h 14m 8s remaining out of 48h
  const DEMO_TOTAL = 48 * 3600;
  const DEMO_START = 33 * 3600 + 14 * 60 + 8;
  const { hours, mins, secs, progress } = useCountdown(DEMO_START);
  const elapsed =
    ((DEMO_TOTAL - DEMO_START) / DEMO_TOTAL) * 100 +
    (1 - progress / 100) * (DEMO_START / DEMO_TOTAL) * 100;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      {/* ── Nav ── */}
      <nav className="flex items-center justify-between px-6 sm:px-10 py-5 border-b border-white/5">
        <span className="font-mono text-xs tracking-widest text-emerald-400 uppercase">
          impulse.buy
        </span>
        <span className="font-mono text-[10px] tracking-widest text-zinc-500 uppercase border border-white/10 px-3 py-1.5 rounded-full">
          48hr cooling-off
        </span>
      </nav>

      {/* ── Hero ── */}
      <section className="flex-1 px-6 sm:px-10 pt-16 pb-12 grid grid-cols-1 lg:grid-cols-2 gap-16 items-start max-w-7xl mx-auto w-full">
        {/* Left: copy */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="inline-flex items-center gap-2 mb-8">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-mono text-[10px] tracking-widest text-emerald-400 uppercase">
              Behavioural spending tool
            </span>
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black leading-[0.95] tracking-tight text-zinc-100 mb-8">
            Buy it
            <br />
            <em className="not-italic text-emerald-400">tomorrow.</em>
            <br />
            Maybe.
          </h1>

          <p className="text-zinc-400 text-base sm:text-lg leading-relaxed max-w-md mb-10">
            Every time you want to buy something, add it here. Wait
            48&nbsp;hours. Then decide. Most of the time, you won't care anymore
            — and that's the whole point.
          </p>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => navigate("/login")}
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-emerald-500 text-zinc-950 font-semibold text-sm shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 transition-all hover:-translate-y-0.5"
            >
              Start saving
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </motion.div>

        {/* Right: live countdown card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
        >
          <div className="relative bg-zinc-900 border border-white/5 rounded-3xl p-7 shadow-2xl shadow-black/40 overflow-hidden">
            {/* top accent line */}
            <div className="absolute top-0 left-8 right-8 h-px bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent" />

            <p className="font-mono text-[10px] tracking-widest text-zinc-500 uppercase mb-1">
              Waiting on
            </p>
            <p className="text-lg font-semibold text-zinc-100 mb-0.5">
              Sony WH-1000XM5 Headphones
            </p>
            <p className="font-mono text-xs text-zinc-500 mb-7">
              €329.99 · Added 15 hours ago
            </p>

            {/* Timer */}
            <div className="flex items-start gap-3 mb-7">
              {[
                { val: hours, label: "hours" },
                { val: mins, label: "mins" },
                { val: secs, label: "secs" },
              ].map(({ val, label }, i) => (
                <React.Fragment key={label}>
                  {i > 0 && (
                    <span className="text-4xl font-black text-white/10 mt-1 leading-none select-none">
                      :
                    </span>
                  )}
                  <div className="text-center">
                    <span className="block text-5xl font-black text-emerald-400 leading-none tabular-nums">
                      {val}
                    </span>
                    <span className="font-mono text-[9px] tracking-widest text-zinc-500 uppercase mt-1.5 block">
                      {label}
                    </span>
                  </div>
                </React.Fragment>
              ))}
            </div>

            {/* Progress bar */}
            <div className="h-px bg-white/5 rounded-full mb-6 overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-1000"
                style={{ width: `${elapsed}%` }}
              />
            </div>

            {/* Actions */}
            <div className="flex gap-2.5 mb-6">
              <button className="flex-1 py-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-medium hover:bg-emerald-500/20 transition">
                Still want it
              </button>
              <button className="flex-1 py-3 rounded-2xl border border-white/5 text-zinc-400 text-sm font-medium hover:text-zinc-100 hover:bg-white/5 transition">
                Skip it
              </button>
            </div>

            {/* Queue */}
            <div className="border-t border-white/5 pt-5">
              <p className="font-mono text-[10px] tracking-widest text-zinc-500 uppercase mb-3">
                Up next
              </p>
              <div className="flex flex-col gap-3">
                {QUEUE.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between opacity-50"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full border border-zinc-500" />
                      <span className="text-sm text-zinc-300">{item.name}</span>
                    </div>
                    <span className="font-mono text-xs text-zinc-500">
                      {item.timeLeft}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ── Stats strip ── */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.3 }}
        className="border-y border-white/5 grid grid-cols-1 sm:grid-cols-3"
      >
        {STATS.map((s, i) => (
          <div
            key={s.label}
            className={`px-10 py-8 flex flex-col gap-1.5 ${
              i < STATS.length - 1 ? "sm:border-r border-white/5" : ""
            }`}
          >
            <span className="text-4xl font-black text-zinc-100 leading-none">
              {(() => {
                const match = s.value.match(/^([^0-9]*)([0-9,]+)([^0-9]*)$/);
                if (!match) return s.value;
                const [, pre, num, post] = match;
                return (
                  <>
                    {pre && <span className="text-emerald-400">{pre}</span>}
                    {num}
                    {post && <span className="text-emerald-400">{post}</span>}
                  </>
                );
              })()}
            </span>
            <span className="text-sm text-zinc-500">{s.label}</span>
          </div>
        ))}
      </motion.section>

      {/* ── Feature grid ── */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.45 }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-b border-white/5"
      >
        {FEATURES.map((f, i) => (
          <div
            key={f.title}
            className={`px-8 py-10 flex flex-col gap-4 group hover:bg-zinc-900/60 transition-colors ${
              i < FEATURES.length - 1 ? "lg:border-r border-white/5" : ""
            }`}
          >
            <div className="w-9 h-9 rounded-xl border border-white/8 flex items-center justify-center bg-emerald-500/10">
              {f.icon}
            </div>
            <p className="font-semibold text-zinc-100 text-[15px]">{f.title}</p>
            <p className="text-sm text-zinc-500 leading-relaxed">
              {f.description}
            </p>
          </div>
        ))}
      </motion.section>

      {/* ── Contact + Footer ── */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.55 }}
        className="border-b border-white/5 grid grid-cols-1 sm:grid-cols-2"
      >
        {/* Contact block */}
        <div className="px-10 py-10 sm:border-r border-white/5">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
              <Mail className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <span className="font-mono text-[10px] tracking-widest text-zinc-500 uppercase">
              Get in touch
            </span>
          </div>
          <p className="text-zinc-100 font-semibold text-base mb-1">
            Questions or feedback?
          </p>
          <p className="text-zinc-500 text-sm leading-relaxed mb-5">
            Bug reports, feature ideas, or just want to say hi — reach out
            directly.
          </p>
          <p className="font-mono text-xs text-zinc-400 mb-4">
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

        {/* Brand / tagline block */}
        <div className="px-10 py-10 flex flex-col justify-between">
          <div>
            <span className="font-mono text-xs tracking-widest text-emerald-400 uppercase block mb-3">
              impulse.buy
            </span>
            <p className="text-zinc-500 text-sm leading-relaxed max-w-xs">
              A 48-hour spending pause that turns impulse into intention. Built
              for people who want to spend less without thinking about it more.
            </p>
          </div>
          <div className="flex items-center justify-between mt-8 pt-6 border-t border-white/5">
            <span className="font-mono text-[11px] text-zinc-600 tracking-wide">
              © 2025 impulse.buy
            </span>
            <span className="font-mono text-[11px] text-emerald-400 border border-emerald-500/30 px-3 py-1 rounded-full tracking-wide">
              Web (soon mobile)
            </span>
          </div>
        </div>
      </motion.section>
    </div>
  );
}
