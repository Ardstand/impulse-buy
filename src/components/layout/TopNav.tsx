import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { LayoutDashboard, BarChart3, PlusCircle, Settings, LogOut, Zap } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function TopNav() {
  const { user, logout, isPremium } = useApp();

  if (!user) return null;

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2 group">
              <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                <Zap className="w-5 h-5 text-zinc-950 fill-current" />
              </div>
              <span className="text-xl font-bold tracking-tight text-white hidden sm:block">ImpulseBuy</span>
            </Link>

            <div className="hidden md:flex items-center gap-1">
              <NavItem to="/" icon={<LayoutDashboard className="w-4 h-4" />} label="Dashboard" />
              <NavItem to="/analytics" icon={<BarChart3 className="w-4 h-4" />} label="Analytics" />
              <NavItem to="/add" icon={<PlusCircle className="w-4 h-4" />} label="Add Item" />
              <NavItem to="/settings" icon={<Settings className="w-4 h-4" />} label="Settings" />
            </div>
          </div>

          <div className="flex items-center gap-4">
            {isPremium && (
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium">
                <Zap className="w-3 h-3 fill-current" />
                Premium
              </div>
            )}
            <button
              onClick={logout}
              className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-lg transition-colors"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Nav (Bottom for mobile, Top for desktop) - User asked for website, so let's keep it clean */}
      <div className="md:hidden flex items-center justify-around py-3 border-t border-zinc-800 bg-zinc-950">
        <MobileNavItem to="/" icon={<LayoutDashboard className="w-5 h-5" />} />
        <MobileNavItem to="/analytics" icon={<BarChart3 className="w-5 h-5" />} />
        <MobileNavItem to="/add" icon={<PlusCircle className="w-5 h-5" />} />
        <MobileNavItem to="/settings" icon={<Settings className="w-5 h-5" />} />
      </div>
    </nav>
  );
}

function NavItem({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) => `
        flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all
        ${isActive 
          ? 'bg-zinc-800 text-white' 
          : 'text-zinc-400 hover:text-white hover:bg-zinc-800/50'}
      `}
    >
      {icon}
      {label}
    </NavLink>
  );
}

function MobileNavItem({ to, icon }: { to: string; icon: React.ReactNode }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) => `
        p-2 rounded-lg transition-all
        ${isActive ? 'text-emerald-500 bg-emerald-500/10' : 'text-zinc-400'}
      `}
    >
      {icon}
    </NavLink>
  );
}
