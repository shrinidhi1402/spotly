'use client';

import { useEffect, useState } from 'react';
import { Merchant, Outlet } from '@spotly/types';
import api from '@/lib/api';
import Link from 'next/link';

export default function OutletsPage() {
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [loading, setLoading] = useState(true);

  // Create merchant form
  const [merchantName, setMerchantName] = useState('');
  const [merchantCategory, setMerchantCategory] = useState('');
  const [creatingMerchant, setCreatingMerchant] = useState(false);

  // Create outlet form
  const [outletName, setOutletName] = useState('');
  const [outletAddress, setOutletAddress] = useState('');
  const [creatingOutlet, setCreatingOutlet] = useState(false);

  const load = async () => {
    setLoading(true);
    const res = await api.get('/merchant/me/profile');
    const m: Merchant | null = res.data.data;
    setMerchant(m);
    if (m) {
      const oRes = await api.get(`/outlet/merchant/${m.id}`);
      setOutlets(oRes.data.data ?? []);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleCreateMerchant = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingMerchant(true);
    try {
      await api.post('/merchant', { name: merchantName, category: merchantCategory });
      setMerchantName(''); setMerchantCategory('');
      await load();
    } finally {
      setCreatingMerchant(false);
    }
  };

  const handleCreateOutlet = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingOutlet(true);
    try {
      await api.post('/outlet', { name: outletName, address: outletAddress });
      setOutletName(''); setOutletAddress('');
      await load();
    } finally {
      setCreatingOutlet(false);
    }
  };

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
          <Link href="/queue" className="flex items-center gap-3 px-3 py-2 rounded-xl text-gray-400 hover:bg-gray-800/50 text-sm font-medium transition-colors">
            <span>🎫</span> Queue
          </Link>
          <Link href="/outlets" className="flex items-center gap-3 px-3 py-2 rounded-xl bg-brand-900/30 text-brand-400 text-sm font-medium">
            <span>🏪</span> Outlets
          </Link>
        </nav>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto p-8">
        <h1 className="text-2xl font-bold text-white mb-8">Outlets</h1>

        {/* Create Merchant if not exists */}
        {!merchant && !loading && (
          <div className="card mb-8 max-w-md">
            <h2 className="text-lg font-semibold text-white mb-4">Create Merchant Profile</h2>
            <form onSubmit={handleCreateMerchant} className="space-y-4">
              <div>
                <label className="text-sm text-gray-400 mb-1 block">Business Name</label>
                <input
                  id="merchant-name-input"
                  type="text"
                  required
                  value={merchantName}
                  onChange={(e) => setMerchantName(e.target.value)}
                  placeholder="e.g. Joe's Café"
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                />
              </div>
              <div>
                <label className="text-sm text-gray-400 mb-1 block">Category</label>
                <input
                  id="merchant-category-input"
                  type="text"
                  required
                  value={merchantCategory}
                  onChange={(e) => setMerchantCategory(e.target.value)}
                  placeholder="e.g. café, clinic, restaurant"
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                />
              </div>
              <button id="create-merchant-btn" type="submit" disabled={creatingMerchant} className="btn-primary w-full">
                {creatingMerchant ? 'Creating...' : 'Create Merchant'}
              </button>
            </form>
          </div>
        )}

        {/* Outlets list */}
        {merchant && (
          <>
            <div className="mb-6">
              <h2 className="text-sm text-gray-400 mb-1">Merchant: <span className="text-white font-semibold">{merchant.name}</span></h2>
              <p className="text-xs text-gray-600">{merchant.category}</p>
            </div>

            {outlets.length === 0 ? (
              <div className="card text-center py-10 mb-8 text-gray-500">
                <p className="text-3xl mb-2">📭</p>
                <p>No outlets yet. Add your first one below.</p>
              </div>
            ) : (
              <div className="space-y-3 mb-8">
                {outlets.map((o) => (
                  <div key={o.id} id={`outlet-item-${o.id}`} className="card flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-white">{o.name}</p>
                      {o.address && <p className="text-xs text-gray-500 mt-0.5">📍 {o.address}</p>}
                    </div>
                    <Link href={`/queue?outletId=${o.id}`} className="btn-primary text-xs">
                      Manage Queue
                    </Link>
                  </div>
                ))}
              </div>
            )}

            {/* Add outlet form */}
            <div className="card max-w-md">
              <h2 className="text-lg font-semibold text-white mb-4">Add Outlet</h2>
              <form onSubmit={handleCreateOutlet} className="space-y-4">
                <div>
                  <label className="text-sm text-gray-400 mb-1 block">Outlet Name</label>
                  <input
                    id="outlet-name-input"
                    type="text"
                    required
                    value={outletName}
                    onChange={(e) => setOutletName(e.target.value)}
                    placeholder="e.g. Main Branch, Koramangala"
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-400 mb-1 block">Address (optional)</label>
                  <input
                    id="outlet-address-input"
                    type="text"
                    value={outletAddress}
                    onChange={(e) => setOutletAddress(e.target.value)}
                    placeholder="123 Main St, City"
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                  />
                </div>
                <button id="create-outlet-btn" type="submit" disabled={creatingOutlet} className="btn-primary w-full">
                  {creatingOutlet ? 'Adding...' : 'Add Outlet'}
                </button>
              </form>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
