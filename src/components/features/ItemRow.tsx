import React from "react";
import { useState, useEffect } from "react";
import { motion } from "motion/react";
import {
  Clock,
  ShoppingCart,
  PiggyBank,
  ExternalLink,
  FastForward,
  Trash2,
} from "lucide-react";
import { Item } from "../../types";

interface ItemRowProps {
  key?: React.Key;
  item: Item;
  onDecision: (
    id: number,
    status: "decided_buy" | "decided_save",
  ) => void | Promise<void>;
  onSimulate: (id: number) => void | Promise<void>;
  onDelete: (id: number) => void | Promise<void>;
}

function getTimeRemaining(item: Item) {
  const created = new Date(item.created_at).getTime();
  const now = new Date().getTime();
  const waitMs = item.wait_period_hours * 60 * 60 * 1000;
  const remaining = Math.max(0, created + waitMs - now);
  const elapsed = Math.min(1, (now - created) / waitMs);

  return {
    hours: Math.floor(remaining / (1000 * 60 * 60)),
    minutes: Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60)),
    seconds: Math.floor((remaining % (1000 * 60)) / 1000),
    isReady: remaining === 0,
    elapsed,
  };
}

export function ItemRow({
  item,
  onDecision,
  onSimulate,
  onDelete,
}: ItemRowProps) {
  const [time, setTime] = useState(() => getTimeRemaining(item));

  useEffect(() => {
    if (!time.isReady) {
      const id = setInterval(() => setTime(getTimeRemaining(item)), 1000);
      return () => clearInterval(id);
    }
  }, [item, time.isReady]);

  const isWaiting = item.status === "waiting";
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="glass rounded-2xl p-4 mb-3 border border-white/5"
    >
      {/* Header row */}
      <div className="flex justify-between items-start mb-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-bold uppercase tracking-wider">
              {item.category}
            </span>
            {item.url && (
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-zinc-500 hover:text-zinc-300 transition-colors"
              >
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
          <h3 className="text-lg font-bold text-zinc-100 leading-tight">
            {item.name}
          </h3>
          <p className="text-emerald-400 font-mono text-sm">
            ${item.price.toLocaleString()}
          </p>
        </div>

        {/* Timer or status badge */}
        <div className="text-right">
          {isWaiting ? (
            time.isReady ? (
              <div className="flex items-center gap-1.5 text-emerald-400">
                <Clock className="w-4 h-4" />
                <span className="font-mono text-sm font-bold">READY</span>
              </div>
            ) : (
              <div className="flex items-center gap-1 tabular-nums">
                {[pad(time.hours), pad(time.minutes), pad(time.seconds)].map(
                  (val, i) => (
                    <React.Fragment key={i}>
                      {i > 0 && (
                        <span className="text-xs font-black text-white/20 mx-0.5 leading-none">
                          :
                        </span>
                      )}
                      <div className="flex flex-col items-center">
                        <span className="text-xl font-black text-amber-400 leading-none">
                          {val}
                        </span>
                        <span className="font-mono text-[8px] tracking-widest text-zinc-600 uppercase mt-0.5">
                          {["hrs", "min", "sec"][i]}
                        </span>
                      </div>
                    </React.Fragment>
                  ),
                )}
              </div>
            )
          ) : (
            <span
              className={`text-[10px] font-bold uppercase tracking-widest ${item.status === "decided_buy" ? "text-red-400" : "text-emerald-400"}`}
            >
              {item.status === "decided_buy" ? "Purchased" : "Saved"}
            </span>
          )}
        </div>
      </div>

      {/* Notes */}
      {item.notes && (
        <p className="text-zinc-500 text-xs italic mb-3 line-clamp-2">
          "{item.notes}"
        </p>
      )}

      {/* Progress bar */}
      {isWaiting && (
        <div className="mb-4">
          <div className="flex justify-between items-center mb-1.5">
            <span className="font-mono text-[9px] tracking-widest text-zinc-600 uppercase">
              Cooling off
            </span>
            <span
              className={`font-mono text-[9px] tracking-widest uppercase ${time.isReady ? "text-emerald-500" : "text-zinc-600"}`}
            >
              {Math.round(time.elapsed * 100)}%
            </span>
          </div>
          <div className="relative h-1.5 bg-white/5 rounded-full overflow-hidden">
            <motion.div
              className={`absolute inset-y-0 left-0 rounded-full ${time.isReady ? "bg-emerald-500" : "bg-amber-400/70"}`}
              initial={false}
              animate={{ width: `${time.elapsed * 100}%` }}
              transition={{ duration: 1, ease: "linear" }}
            />
          </div>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex gap-2">
        {isWaiting ? (
          <>
            <button
              disabled={!time.isReady}
              onClick={() => onDecision(item.id, "decided_buy")}
              className="flex-1 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed text-zinc-300 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              BUY
            </button>
            <button
              onClick={() => onDecision(item.id, "decided_save")}
              className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
            >
              <PiggyBank className="w-3.5 h-3.5" />
              SAVE
            </button>
            <button
              onClick={() => onSimulate(item.id)}
              className="p-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 rounded-xl transition-colors"
              title="Simulate Ready"
            >
              <FastForward className="w-4 h-4" />
            </button>
          </>
        ) : (
          <button
            onClick={() => onDelete(item.id)}
            className="w-full bg-zinc-800/50 hover:bg-red-500/20 hover:text-red-400 text-zinc-500 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2"
          >
            <Trash2 className="w-3.5 h-3.5" />
            REMOVE FROM HISTORY
          </button>
        )}
      </div>
    </motion.div>
  );
}
