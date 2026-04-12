'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Merchant, Outlet } from '@spotly/types';
import { useAuthStore } from '@/store/auth.store';
import { useQueueStore } from '@/store/queue.store';
import api from '@/lib/api';

export default function MerchantPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, signInWithGoogle } = useAuthStore();
  const { joinQueue } = useQueueStore();

  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [joiningOutlet, setJoiningOutlet] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get(`/merchant/${id}`),
      api.get(`/outlet/merchant/${id}`),
    ]).then(([merchantRes, outletsRes]) => {
      setMerchant(merchantRes.data.data);
      setOutlets(outletsRes.data.data ?? []);
      setLoading(false);
    });
  }, [id]);

  const handleJoin = async (outletId: string) => {
    if (!user) {
      await signInWithGoogle();
      return;
    }
    setJoiningOutlet(outletId);
    try {
      const entry = await joinQueue(outletId);
      router.push(`/queue/${entry.id}`);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to join queue');
    } finally {
      setJoiningOutlet(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950">
      <div className="max-w-3xl mx-auto px-4 py-12">
        {/* Back */}
        <a href="/" className="text-sm text-gray-500 hover:text-brand-400 transition-colors mb-8 inline-flex items-center gap-1">
          ← Back to merchants
        </a>

        {/* Merchant Header */}
        <div className="card mb-8">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-600 to-purple-600 flex items-center justify-center text-3xl">
              🏢
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">{merchant?.name}</h1>
              <p className="text-gray-400 text-sm mt-0.5">{merchant?.category}</p>
            </div>
          </div>
        </div>

        {/* Outlets */}
        <h2 className="text-lg font-semibold text-gray-200 mb-4">Select an outlet to join</h2>

        {outlets.length === 0 ? (
          <div className="card text-center text-gray-500 py-12">
            <p className="text-4xl mb-2">📭</p>
            <p>No outlets available yet</p>
          </div>
        ) : (
          <div className="space-y-4">
            {outlets.map((outlet) => (
              <div
                key={outlet.id}
                id={`outlet-${outlet.id}`}
                className="card flex items-center justify-between group hover:border-brand-700 transition-all duration-200"
              >
                <div>
                  <h3 className="font-semibold text-white">{outlet.name}</h3>
                  {outlet.address && (
                    <p className="text-sm text-gray-500 mt-0.5">📍 {outlet.address}</p>
                  )}
                </div>
                <button
                  id={`join-btn-${outlet.id}`}
                  onClick={() => handleJoin(outlet.id)}
                  disabled={joiningOutlet === outlet.id}
                  className="btn-primary ml-4 shrink-0"
                >
                  {joiningOutlet === outlet.id ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Joining...
                    </span>
                  ) : !user ? (
                    'Sign in to join'
                  ) : (
                    'Join Queue'
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
