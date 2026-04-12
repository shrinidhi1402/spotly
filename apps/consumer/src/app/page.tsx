'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth.store';
import api from '@/lib/api';
import { Merchant } from '@spotly/types';

export default function HomePage() {
  const { user, signInWithGoogle, signOut } = useAuthStore();
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.get('/merchant').then((res) => {
      setMerchants(res.data.data ?? []);
      setLoading(false);
    });
  }, []);

  const filtered = merchants.filter(
    (m) =>
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.category.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="min-h-screen bg-gray-950">
      {/* ─── Navbar ─────────────────────────────────────────────────────────── */}
      <nav className="border-b border-gray-800 sticky top-0 z-50 bg-gray-950/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold bg-gradient-to-r from-brand-400 to-purple-400 bg-clip-text text-transparent">
              Spotly
            </span>
            <span className="text-xs text-gray-500 mt-1">consumer</span>
          </div>

          {user ? (
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-400">{user.displayName}</span>
              <button onClick={signOut} className="btn-secondary text-xs px-4 py-2">
                Sign out
              </button>
            </div>
          ) : (
            <button onClick={signInWithGoogle} id="signin-btn" className="btn-primary">
              Sign in with Google
            </button>
          )}
        </div>
      </nav>

      {/* ─── Hero ───────────────────────────────────────────────────────────── */}
      <section className="max-w-6xl mx-auto px-4 pt-16 pb-12 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-950 border border-brand-800 text-brand-300 text-xs font-medium mb-6">
          <span className="w-2 h-2 rounded-full bg-brand-400 animate-pulse" />
          Real-time queue management
        </div>
        <h1 className="text-5xl font-extrabold text-white mb-4 leading-tight">
          Skip the line,{' '}
          <span className="bg-gradient-to-r from-brand-400 to-purple-400 bg-clip-text text-transparent">
            join remotely
          </span>
        </h1>
        <p className="text-gray-400 text-lg max-w-xl mx-auto">
          Join queues at your favourite restaurants, clinics, and stores — get live token updates.
        </p>
      </section>

      {/* ─── Search ─────────────────────────────────────────────────────────── */}
      <div className="max-w-6xl mx-auto px-4 mb-10">
        <input
          id="search-input"
          type="search"
          placeholder="Search merchants or categories..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-lg mx-auto block bg-gray-900 border border-gray-700 rounded-xl px-5 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 transition-colors"
        />
      </div>

      {/* ─── Merchant Grid ──────────────────────────────────────────────────── */}
      <main className="max-w-6xl mx-auto px-4 pb-20">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card animate-pulse h-40" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 text-gray-500">
            <p className="text-4xl mb-3">🏪</p>
            <p>No merchants found. Try a different search.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((merchant) => (
              <Link
                key={merchant.id}
                href={`/merchant/${merchant.id}`}
                id={`merchant-${merchant.id}`}
                className="card hover:border-brand-700 hover:shadow-lg hover:shadow-brand-900/20 transition-all duration-200 group cursor-pointer"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand-600 to-purple-600 flex items-center justify-center text-2xl">
                    {getCategoryEmoji(merchant.category)}
                  </div>
                  <span className="text-xs text-gray-500 bg-gray-800 px-2 py-1 rounded-lg">
                    {merchant.category}
                  </span>
                </div>
                <h2 className="font-semibold text-white group-hover:text-brand-300 transition-colors">
                  {merchant.name}
                </h2>
                <p className="text-sm text-gray-500 mt-1">View outlets & join queue →</p>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

function getCategoryEmoji(category: string): string {
  const map: Record<string, string> = {
    restaurant: '🍽️', food: '🍔', cafe: '☕', hospital: '🏥',
    clinic: '🩺', pharmacy: '💊', bank: '🏦', salon: '💇',
    store: '🛍️', retail: '🏪',
  };
  return map[category.toLowerCase()] ?? '🏢';
}
