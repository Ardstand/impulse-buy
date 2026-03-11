import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import type { Item } from '../types';

interface SharedWatchlistResponse {
  owner: {
    email: string;
    name: string;
  };
  items: Item[];
}

export function SharedWatchlist() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<SharedWatchlistResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;

    const fetchShared = async () => {
      try {
        const res = await fetch(`/api/watchlist/${token}`);
        if (!res.ok) {
          throw new Error('Shared watchlist not found');
        }
        const json = await res.json();
        setData(json);
      } catch (e: any) {
        setError(e.message || 'Failed to load shared watchlist');
      } finally {
        setLoading(false);
      }
    };

    fetchShared();
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-950 text-zinc-100">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center px-4">
        <div className="max-w-md w-full text-center">
          <h1 className="text-2xl font-black mb-2">Shared watchlist unavailable</h1>
          <p className="text-zinc-500 text-sm mb-6">{error || 'This link may be invalid or expired.'}</p>
          <Link
            to="/login"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-emerald-500 text-zinc-950 text-sm font-bold uppercase tracking-wide"
          >
            <ArrowLeft className="w-4 h-4" />
            Go to app
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 px-4 py-10">
      <div className="max-w-3xl mx-auto">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em] mb-2">
              Shared Watchlist
            </p>
            <h1 className="text-3xl font-black tracking-tight text-zinc-100">
              {data.owner.name || data.owner.email}&apos;s items
            </h1>
            <p className="text-xs text-zinc-500 mt-1">
              A snapshot of items they&apos;re thinking about. This view is read-only.
            </p>
          </div>
          <Link
            to="/login"
            className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-zinc-800 text-[11px] font-bold uppercase tracking-wide text-zinc-400 hover:bg-zinc-900"
          >
            <ArrowLeft className="w-3 h-3" />
            Open your own app
          </Link>
        </header>

        {data.items.length === 0 ? (
          <div className="glass rounded-3xl p-8 border border-dashed border-zinc-800 text-center">
            <p className="text-sm font-medium text-zinc-400 mb-1">No items yet</p>
            <p className="text-xs text-zinc-500">
              Once they add items to their watchlist, they will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {data.items.map((item) => (
              <div
                key={item.id}
                className="glass rounded-3xl p-5 border border-zinc-800 flex items-start justify-between gap-4"
              >
                <div>
                  <p className="text-sm font-bold text-zinc-100">{item.name}</p>
                  <p className="text-xs text-zinc-500 mt-1">
                    {item.category || 'Uncategorized'} · ${item.price.toFixed(2)}
                  </p>
                  <p className="text-[10px] text-zinc-600 uppercase tracking-[0.18em] mt-2 font-bold">
                    {item.status === 'waiting'
                      ? 'Waiting'
                      : item.status === 'decided_save'
                      ? 'Decided: Save'
                      : 'Decided: Buy'}
                  </p>
                </div>
                {item.url && (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-400 hover:text-emerald-300"
                  >
                    View
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

