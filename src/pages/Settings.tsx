import React, { useEffect } from 'react';
import { User, Shield, CreditCard, Bell, Share2, FileText, LogOut, ChevronRight, Zap, CheckCircle2, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useSearchParams } from 'react-router-dom';

export function Settings() {
  const { isPremium, upgradeToPro, user, logout } = useApp();
  console.log("Settings render - upgradeToPro defined:", !!upgradeToPro);
  const [searchParams] = useSearchParams();
  const success = searchParams.get('success');
  const canceled = searchParams.get('canceled');

  const exportData = async () => {
    if (!isPremium) return;
    try {
      const token = localStorage.getItem('auth_token');
      const fetchOptions: any = { credentials: 'include' };
      if (token) fetchOptions.headers = { 'X-Auth-Token': token };

      const response = await fetch('/api/items', fetchOptions);
      const data = await response.json();
      const csvHeaders = ['Name', 'Price', 'Category', 'Status', 'Created At', 'Decision At'];
      const csvContent = [
        csvHeaders.join(','),
        ...data.map((item: any) => [
          item.name,
          item.price,
          item.category,
          item.status,
          item.created_at,
          item.decision_at || ''
        ].join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.setAttribute('hidden', '');
      a.setAttribute('href', url);
      a.setAttribute('download', 'impulse_buy_report.csv');
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  const sections = [
    {
      title: 'Account',
      items: [
        { icon: User, label: 'Profile', value: user?.email || 'Not logged in' },
        { icon: Shield, label: 'Security', value: user?.google_id ? 'Google Auth' : 'Password Protected' },
        { icon: CreditCard, label: 'Subscription', value: isPremium ? 'Pro Plan' : 'Free Tier' },
      ]
    },
    {
      title: 'Preferences',
      items: [
        { icon: Bell, label: 'Notifications', value: 'Enabled' },
        { icon: Share2, label: 'Shared Watchlists', value: 'Pro Feature', locked: !isPremium },
        { icon: FileText, label: 'Export Data (CSV)', value: isPremium ? 'Download Now' : 'Pro Feature', locked: !isPremium, onClick: exportData },
      ]
    }
  ];

  return (
    <div className="max-w-2xl mx-auto">
      <header className="mb-12">
        <h1 className="text-4xl font-black tracking-tighter text-zinc-100 italic uppercase mb-2 leading-none">Settings</h1>
        <p className="text-zinc-500 text-sm font-medium">Manage your account and preferences.</p>
      </header>

      {success && (
        <div className="mb-8 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center gap-3 text-emerald-400">
          <CheckCircle2 className="w-5 h-5" />
          <p className="text-sm font-bold">Payment successful! Welcome to Impulse Control Pro.</p>
        </div>
      )}

      {canceled && (
        <div className="mb-8 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3 text-red-400">
          <XCircle className="w-5 h-5" />
          <p className="text-sm font-bold">Payment canceled. No charges were made.</p>
        </div>
      )}

      {!isPremium && (
        <button 
          onClick={upgradeToPro}
          className="w-full mb-8 p-6 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-3xl flex items-center justify-between shadow-xl shadow-emerald-500/20 group active:scale-[0.98] transition-all"
        >
          <div className="text-left">
            <h3 className="text-zinc-950 font-black text-xl italic uppercase leading-tight">Upgrade to Pro</h3>
            <p className="text-zinc-900/70 text-xs font-bold uppercase tracking-wider">Unlock all features for $9.99</p>
          </div>
          <div className="w-12 h-12 bg-zinc-950 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
            <Zap className="w-6 h-6 text-emerald-400 fill-emerald-400" />
          </div>
        </button>
      )}

      {isPremium && (
        <div className="mb-8 p-6 bg-zinc-900/50 border border-emerald-500/20 rounded-3xl flex items-center justify-between">
          <div className="text-left">
            <h3 className="text-emerald-400 font-black text-xl italic uppercase leading-tight">Pro Member</h3>
            <p className="text-zinc-500 text-xs font-bold uppercase tracking-wider">Active Subscription</p>
          </div>
          <div className="w-12 h-12 bg-emerald-500/10 rounded-full flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6 text-emerald-400" />
          </div>
        </div>
      )}

      <div className="space-y-8">
        {sections.map(section => (
          <div key={section.title}>
            <h2 className="text-[10px] font-bold text-zinc-600 uppercase tracking-[0.2em] mb-4 ml-1">{section.title}</h2>
            <div className="glass rounded-3xl overflow-hidden border border-white/5">
              {section.items.map((item, i) => (
                <button 
                  key={item.label}
                  onClick={item.onClick}
                  className={`w-full flex items-center justify-between p-5 hover:bg-white/5 transition-colors ${i !== section.items.length - 1 ? 'border-b border-white/5' : ''}`}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-zinc-900 rounded-2xl flex items-center justify-center">
                      <item.icon className={`w-5 h-5 ${item.locked ? 'text-zinc-600' : 'text-zinc-400'}`} />
                    </div>
                    <div className="text-left">
                      <p className={`text-sm font-bold ${item.locked ? 'text-zinc-500' : 'text-zinc-200'}`}>{item.label}</p>
                      <p className="text-[10px] text-zinc-500 font-medium uppercase tracking-wider">{item.value}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-zinc-700" />
                </button>
              ))}
            </div>
          </div>
        ))}

        <button 
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 p-5 text-red-400 font-bold text-sm bg-red-500/5 rounded-3xl border border-red-500/10 hover:bg-red-500/10 transition-colors active:scale-[0.98]"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>

      <div className="mt-12 text-center">
        <p className="text-[10px] text-zinc-700 font-bold uppercase tracking-widest">Impulse Buy Blocker v2.0.0</p>
        <p className="text-[10px] text-zinc-800 mt-1">Crafted for financial freedom</p>
      </div>
    </div>
  );
}
