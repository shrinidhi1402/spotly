'use client';

import { useEffect, useState, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { QueueEntry, Outlet, QueueUpdatePayload, TokenCalledPayload } from '@spotly/types';
import api from '@/lib/api';
import { joinOutletRoom, leaveOutletRoom, getSocket } from '@/lib/socket';
import Link from 'next/link';

function QueueContent() {
  const searchParams = useSearchParams();
  const outletId = searchParams.get('outletId') ?? '';

  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [selectedOutlet, setSelectedOutlet] = useState<string>(outletId);
  const [entries, setEntries] = useState<QueueEntry[]>([]);
  const [calling, setCalling] = useState(false);
  const [loadingQueue, setLoadingQueue] = useState(false);

  // Load merchant outlets
  useEffect(() => {
    api.get('/merchant/me/profile').then(async (res) => {
      const merchant = res.data.data;
      if (!merchant) return;
      const outRes = await api.get(`/outlet/merchant/${merchant.id}`);
      const outs: Outlet[] = outRes.data.data ?? [];
      setOutlets(outs);
      if (!selectedOutlet && outs.length > 0) {
        setSelectedOutlet(outs[0].id);
      }
    });
  }, []);

  // Load queue when outlet changes
  const fetchQueue = useCallback(async () => {
    if (!selectedOutlet) return;
    setLoadingQueue(true);
    const res = await api.get(`/queue/${selectedOutlet}`);
    setEntries(res.data.data ?? []);
    setLoadingQueue(false);
  }, [selectedOutlet]);

  useEffect(() => {
    fetchQueue();
  }, [fetchQueue]);

  // WebSocket subscription
  useEffect(() => {
    if (!selectedOutlet) return;
    joinOutletRoom(selectedOutlet);
    const socket = getSocket();

    const onQueueUpdate = (payload: QueueUpdatePayload) => {
      if (payload.outletId === selectedOutlet) {
        setEntries(payload.entries);
      }
    };

    socket.on('queue_update', onQueueUpdate);
    return () => {
      leaveOutletRoom(selectedOutlet);
      socket.off('queue_update', onQueueUpdate);
    };
  }, [selectedOutlet]);

  const callNext = async () => {
    if (!selectedOutlet) return;
    setCalling(true);
    try {
      await api.post('/queue/next', { outletId: selectedOutlet });
    } finally {
      setCalling(false);
    }
  };

  const markServed = async (entryId: string) => {
    await api.post(`/queue/served/${entryId}`, { outletId: selectedOutlet });
  };

  const waiting = entries.filter((e) => e.status === 'WAITING');
  const called = entries.find((e) => e.status === 'CALLED');

  return (
    <div className="min-h-screen bg-gray-950 flex h-screen">
      {/* Sidebar */}
      <aside className="w-64 border-r border-gray-800 flex flex-col px-4 py-6 shrink-0">
        <div className="mb-8">
          <span className="text-xl font-bold bg-gradient-to-r from-brand-400 to-emerald-400 bg-clip-text text-transparent">Spotly</span>
          <p className="text-xs text-gray-500 mt-0.5">merchant portal</p>
        </div>
        <nav className="space-y-1 flex-1">
          <Link href="/dashboard" className="flex items-center gap-3 px-3 py-2 rounded-xl text-gray-400 hover:bg-gray-800/50 text-sm font-medium transition-colors">
            <span>📊</span> Dashboard
          </Link>
          <Link href="/queue" className="flex items-center gap-3 px-3 py-2 rounded-xl bg-brand-900/30 text-brand-400 text-sm font-medium">
            <span>🎫</span> Queue
          </Link>
          <Link href="/outlets" className="flex items-center gap-3 px-3 py-2 rounded-xl text-gray-400 hover:bg-gray-800/50 text-sm font-medium transition-colors">
            <span>🏪</span> Outlets
          </Link>
        </nav>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto p-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-white">Queue Management</h1>
          {/* Outlet selector */}
          <select
            id="outlet-select"
            value={selectedOutlet}
            onChange={(e) => setSelectedOutlet(e.target.value)}
            className="bg-gray-900 border border-gray-700 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
          >
            {outlets.map((o) => (
              <option key={o.id} value={o.id}>{o.name}</option>
            ))}
          </select>
        </div>

        {/* Current token + Call Next */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
          <div className="card text-center">
            <p className="text-xs text-gray-500 uppercase tracking-widest mb-2">Currently Serving</p>
            <div className="text-6xl font-black text-white mb-2">
              {called ? `#${called.tokenNumber}` : '—'}
            </div>
            {called && (
              <button
                id="mark-served-btn"
                onClick={() => markServed(called.id)}
                className="btn-primary mt-2 text-xs"
              >
                ✓ Mark as Served
              </button>
            )}
          </div>
          <div className="card text-center flex flex-col items-center justify-center gap-4">
            <p className="text-xs text-gray-500 uppercase tracking-widest">
              {waiting.length} people waiting
            </p>
            <button
              id="call-next-btn"
              onClick={callNext}
              disabled={calling || waiting.length === 0}
              className="btn-primary text-lg px-10 py-4 rounded-2xl"
            >
              {calling ? (
                <span className="flex items-center gap-2">
                  <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Calling...
                </span>
              ) : (
                '🔔 Call Next'
              )}
            </button>
          </div>
        </div>

        {/* Queue list */}
        <div className="card">
          <h2 className="text-sm font-semibold text-gray-400 mb-4">
            Live Queue — {entries.length} entries
          </h2>
          {loadingQueue ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-12 bg-gray-800 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <div className="text-center py-10 text-gray-500">
              <p className="text-3xl mb-2">🎉</p>
              <p>Queue is empty!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  id={`entry-${entry.id}`}
                  className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-colors ${
                    entry.status === 'CALLED'
                      ? 'bg-blue-900/30 border border-blue-700/50'
                      : 'bg-gray-800/50'
                  }`}
                >
                  <span className="font-mono font-bold text-white w-8">#{entry.tokenNumber}</span>
                  <span className={`badge badge-${entry.status.toLowerCase()} flex-1`}>
                    {entry.status}
                  </span>
                  <span className="text-xs text-gray-500">
                    {new Date(entry.joinedAt).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default function QueuePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-950 flex items-center justify-center"><div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" /></div>}>
      <QueueContent />
    </Suspense>
  );
}
