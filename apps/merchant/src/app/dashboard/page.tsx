'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth.store';
import api from '@/lib/api';
import { Merchant, Outlet, QueueEntry } from '@spotly/types';
import Link from 'next/link';

export default function DashboardPage() {
  const { user, signInWithGoogle, signOut, loading } = useAuthStore();
  const router = useRouter();

  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [queueCounts, setQueueCounts] = useState<Record<string, number>>({});
  const [fetching, setFetching] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) return;
    loadDashboard();
  }, [user, loading]);

  const loadDashboard = async () => {
    setFetching(true);
    try {
      const [merchantRes, meRes] = await Promise.all([
        api.get('/merchant/me/profile'),
        api.get('/user/me'),
      ]);
      const m: Merchant | null = merchantRes.data.data;
      setMerchant(m);

      if (m) {
        const outletsRes = await api.get(`/outlet/merchant/${m.id}`);
        const outs: Outlet[] = outletsRes.data.data ?? [];
        setOutlets(outs);

        // Fetch queue counts per outlet
        const counts: Record<string, number> = {};
        await Promise.all(
          outs.map(async (o) => {
            const qRes = await api.get(`/queue/${o.id}`);
            counts[o.id] = (qRes.data.data as QueueEntry[]).filter(
              (e) => e.status === 'WAITING',
            ).length;
          }),
        );
        setQueueCounts(counts);
      }
    } finally {
      setFetching(false);
    }
  };

  const totalWaiting = Object.values(queueCounts).reduce((a, b) => a + b, 0);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center gap-6 px-4 text-center">
        <div className="text-5xl mb-2">🏪</div>
        <h1 className="text-3xl font-bold text-white">Spotly Merchant</h1>
        <p className="text-gray-400 max-w-sm">
          Sign in to manage your queues, call tokens, and view real-time analytics.
        </p>
        <button id="merchant-signin-btn" onClick={signInWithGoogle} className="btn-primary text-base px-8 py-3">
          Sign in with Google
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950">
      {/* Sidebar + Content Layout */}
      <div className="flex h-screen">
        {/* Sidebar */}
        <aside className="w-64 border-r border-gray-800 flex flex-col px-4 py-6 shrink-0">
          <div className="mb-8">
            <span className="text-xl font-bold bg-gradient-to-r from-brand-400 to-emerald-400 bg-clip-text text-transparent">
              Spotly
            </span>
            <p className="text-xs text-gray-500 mt-0.5">merchant portal</p>
          </div>

          <nav className="space-y-1 flex-1">
            <Link href="/dashboard" className="flex items-center gap-3 px-3 py-2 rounded-xl bg-brand-900/30 text-brand-400 text-sm font-medium">
              <span>📊</span> Dashboard
            </Link>
            <Link href="/queue" className="flex items-center gap-3 px-3 py-2 rounded-xl text-gray-400 hover:bg-gray-800/50 hover:text-white text-sm font-medium transition-colors">
              <span>🎫</span> Queue
            </Link>
            <Link href="/outlets" className="flex items-center gap-3 px-3 py-2 rounded-xl text-gray-400 hover:bg-gray-800/50 hover:text-white text-sm font-medium transition-colors">
              <span>🏪</span> Outlets
            </Link>
          </nav>

          <div className="border-t border-gray-800 pt-4">
            <p className="text-xs text-gray-500 truncate mb-2">{user.displayName}</p>
            <button onClick={signOut} className="btn-secondary w-full text-xs py-2">
              Sign out
            </button>
          </div>
        </aside>

        {/* Main */}
        <main className="flex-1 overflow-auto p-8">
          <h1 className="text-2xl font-bold text-white mb-2">Dashboard</h1>
          <p className="text-gray-400 text-sm mb-8">
            {merchant ? `Welcome back, ${merchant.name}` : 'Set up your merchant profile to get started'}
          </p>

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-10">
            <div className="stat-card">
              <p className="text-xs text-gray-500 uppercase tracking-widest">Total Outlets</p>
              <p className="text-4xl font-bold text-white mt-2">{outlets.length}</p>
            </div>
            <div className="stat-card">
              <p className="text-xs text-gray-500 uppercase tracking-widest">Waiting Now</p>
              <p className="text-4xl font-bold text-yellow-400 mt-2">{totalWaiting}</p>
            </div>
            <div className="stat-card">
              <p className="text-xs text-gray-500 uppercase tracking-widest">Category</p>
              <p className="text-2xl font-bold text-white mt-2">{merchant?.category ?? '—'}</p>
            </div>
          </div>

          {/* Outlets overview */}
          {!merchant ? (
            <div className="card text-center py-16">
              <p className="text-4xl mb-4">🏗️</p>
              <p className="text-gray-300 font-semibold mb-2">No merchant profile yet</p>
              <p className="text-gray-500 text-sm mb-6">Go to Outlets to create your merchant account</p>
              <Link href="/outlets" className="btn-primary">Get Started</Link>
            </div>
          ) : outlets.length === 0 ? (
            <div className="card text-center py-16">
              <p className="text-4xl mb-4">📭</p>
              <p className="text-gray-300 font-semibold mb-2">No outlets yet</p>
              <Link href="/outlets" className="btn-primary">Add your first outlet</Link>
            </div>
          ) : (
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-gray-300">Your Outlets</h2>
              {outlets.map((o) => (
                <div key={o.id} className="card flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-white">{o.name}</p>
                    {o.address && <p className="text-sm text-gray-500">{o.address}</p>}
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-2xl font-bold text-yellow-400">{queueCounts[o.id] ?? 0}</p>
                      <p className="text-xs text-gray-500">waiting</p>
                    </div>
                    <Link href={`/queue?outletId=${o.id}`} className="btn-primary text-xs">
                      Manage →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
