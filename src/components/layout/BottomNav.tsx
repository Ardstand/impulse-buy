import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, BarChart2, Settings, PlusCircle } from 'lucide-react';

export function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-zinc-950/80 backdrop-blur-xl border-t border-white/5 px-6 py-3 pb-8 z-50">
      <div className="max-w-md mx-auto flex justify-between items-center">
        <NavLink 
          to="/" 
          className={({ isActive }) => `flex flex-col items-center gap-1 transition-colors ${isActive ? 'text-emerald-400' : 'text-zinc-500 hover:text-zinc-300'}`}
        >
          <Home className="w-6 h-6" />
          <span className="text-[10px] font-medium uppercase tracking-wider">Home</span>
        </NavLink>
        
        <NavLink 
          to="/analytics" 
          className={({ isActive }) => `flex flex-col items-center gap-1 transition-colors ${isActive ? 'text-emerald-400' : 'text-zinc-500 hover:text-zinc-300'}`}
        >
          <BarChart2 className="w-6 h-6" />
          <span className="text-[10px] font-medium uppercase tracking-wider">Stats</span>
        </NavLink>

        <NavLink 
          to="/add" 
          className="flex flex-col items-center gap-1 -mt-8"
        >
          <div className="w-14 h-14 bg-emerald-500 rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/20 border-4 border-zinc-950">
            <PlusCircle className="w-8 h-8 text-zinc-950" />
          </div>
          <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-500 mt-1">Add</span>
        </NavLink>

        <NavLink 
          to="/settings" 
          className={({ isActive }) => `flex flex-col items-center gap-1 transition-colors ${isActive ? 'text-emerald-400' : 'text-zinc-500 hover:text-zinc-300'}`}
        >
          <Settings className="w-6 h-6" />
          <span className="text-[10px] font-medium uppercase tracking-wider">Settings</span>
        </NavLink>
      </div>
    </nav>
  );
}
