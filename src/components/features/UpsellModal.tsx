import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Zap, CheckCircle2, TrendingUp } from 'lucide-react';

interface UpsellModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpgrade: () => void;
  totalSaved: number;
}

export function UpsellModal({ isOpen, onClose, onUpgrade, totalSaved }: UpsellModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-zinc-950/80 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-sm bg-zinc-900 rounded-[40px] overflow-hidden border border-white/10 shadow-2xl"
          >
            <div className="bg-emerald-500 p-8 text-zinc-950 relative">
              <button onClick={onClose} className="absolute top-4 right-4 p-2 hover:bg-black/10 rounded-full transition-colors">
                <X className="w-5 h-5" />
              </button>
              <div className="w-16 h-16 bg-zinc-950 rounded-3xl flex items-center justify-center mb-6 shadow-lg">
                <Zap className="w-8 h-8 text-emerald-400 fill-emerald-400" />
              </div>
              <h2 className="text-3xl font-black italic uppercase leading-none mb-2">You've Saved ${totalSaved.toLocaleString()}!</h2>
              <p className="text-zinc-950/70 font-bold text-xs uppercase tracking-wider">That's incredible discipline.</p>
            </div>
            
            <div className="p-8 space-y-6">
              <p className="text-zinc-400 text-sm leading-relaxed">
                You've been using Impulse Buy Blocker for 30 days. Upgrade to Pro to unlock advanced tools and keep your momentum going.
              </p>
              
              <div className="space-y-3">
                {[
                  'Advanced Behavioral Analytics',
                  'Custom Cooling Periods (up to 30 days)',
                  'Shared Watchlists with Partners',
                  'CSV Export for Financial Planning'
                ].map((feature) => (
                  <div key={feature} className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                    <span className="text-xs font-medium text-zinc-300">{feature}</span>
                  </div>
                ))}
              </div>

              <button 
                onClick={() => {
                  onUpgrade();
                  onClose();
                }}
                className="w-full bg-emerald-500 text-zinc-950 py-4 rounded-2xl font-black text-sm uppercase tracking-widest shadow-lg shadow-emerald-500/20 active:scale-[0.98] transition-all"
              >
                Upgrade Now — $4.99/mo
              </button>
              
              <button onClick={onClose} className="w-full text-zinc-500 font-bold text-[10px] uppercase tracking-widest hover:text-zinc-300 transition-colors">
                Maybe Later
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
