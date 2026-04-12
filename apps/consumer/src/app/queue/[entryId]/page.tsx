'use client';

import { useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQueueStore } from '@/store/queue.store';
import { useAuthStore } from '@/store/auth.store';
import { joinOutletRoom, leaveOutletRoom, getSocket } from '@/lib/socket';
import { QueueUpdatePayload, TokenCalledPayload } from '@spotly/types';

export default function QueueTrackerPage() {
  const { entryId } = useParams<{ entryId: string }>();
  const router = useRouter();
  const { user } = useAuthStore();
  const { myEntry, entries, currentToken, getEntry, leaveQueue, handleQueueUpdate, handleTokenCalled } =
    useQueueStore();

  // Fetch latest entry state on mount
  useEffect(() => {
    if (!entryId) return;
    (async () => {
      try {
        const res = await import('@/lib/api').then((m) =>
          m.default.get(`/queue/entry/${entryId}`),
        );
        useQueueStore.setState({ myEntry: res.data.data });
      } catch {
        router.push('/');
      }
    })();
  }, [entryId, router]);

  // Subscribe to the outlet's WebSocket room
  useEffect(() => {
    if (!myEntry) return;
    const { outletId } = myEntry;
    joinOutletRoom(outletId);

    const socket = getSocket();

    const onQueueUpdate = (payload: QueueUpdatePayload) => {
      handleQueueUpdate(payload);
    };

    const onTokenCalled = (payload: TokenCalledPayload) => {
      handleTokenCalled(payload.tokenNumber);
    };

    socket.on('queue_update', onQueueUpdate);
    socket.on('token_called', onTokenCalled);

    return () => {
      leaveOutletRoom(outletId);
      socket.off('queue_update', onQueueUpdate);
      socket.off('token_called', onTokenCalled);
    };
  }, [myEntry, handleQueueUpdate, handleTokenCalled]);

  const handleLeave = async () => {
    if (!myEntry) return;
    if (!confirm('Are you sure you want to leave the queue?')) return;
    await leaveQueue(myEntry.id);
    router.push('/');
  };

  if (!myEntry) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const waitingAhead = entries.filter(
    (e) => e.status === 'WAITING' && e.tokenNumber < myEntry.tokenNumber,
  ).length;

  const statusConfig = {
    WAITING: { label: 'In Queue', color: 'text-yellow-400', bg: 'from-yellow-900/20 to-transparent', ring: 'border-yellow-700' },
    CALLED: { label: 'Your Turn! 🎉', color: 'text-blue-400', bg: 'from-blue-900/30 to-transparent', ring: 'border-blue-500 animate-pulse' },
    SERVED: { label: 'Served ✓', color: 'text-green-400', bg: 'from-green-900/20 to-transparent', ring: 'border-green-700' },
    MISSED: { label: 'Missed', color: 'text-red-400', bg: 'from-red-900/20 to-transparent', ring: 'border-red-700' },
  };

  const status = statusConfig[myEntry.status];

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Token card */}
        <div className={`card-glass bg-gradient-to-b ${status.bg} text-center mb-6`}>
          <p className="text-xs text-gray-500 uppercase tracking-widest mb-2">Your Token</p>
          <div
            className={`text-7xl font-black text-white mb-4 border-4 rounded-full w-36 h-36 flex items-center justify-center mx-auto ${status.ring} transition-all`}
          >
            {myEntry.tokenNumber}
          </div>
          <p className={`text-lg font-semibold ${status.color}`}>{status.label}</p>
        </div>

        {/* Stats */}
        {myEntry.status === 'WAITING' && (
          <div className="card mb-6 grid grid-cols-2 gap-4 text-center">
            <div>
              <p className="text-3xl font-bold text-white">{waitingAhead}</p>
              <p className="text-xs text-gray-500 mt-1">People ahead</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-white">{currentToken || '—'}</p>
              <p className="text-xs text-gray-500 mt-1">Current token</p>
            </div>
          </div>
        )}

        {/* Called notification */}
        {myEntry.status === 'CALLED' && (
          <div className="card border-blue-700 bg-blue-900/20 text-center mb-6">
            <p className="text-2xl mb-2">🔔</p>
            <p className="text-blue-300 font-semibold">You've been called!</p>
            <p className="text-sm text-gray-400 mt-1">Please proceed to the counter now</p>
          </div>
        )}

        {/* Live queue list */}
        {entries.length > 0 && (
          <div className="card mb-6">
            <h3 className="text-sm font-semibold text-gray-400 mb-3">Live Queue</h3>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {entries.map((e) => (
                <div
                  key={e.id}
                  className={`flex items-center justify-between text-sm rounded-lg px-3 py-2 transition-colors ${
                    e.id === myEntry.id ? 'bg-brand-900/40 border border-brand-700' : 'bg-gray-800/50'
                  }`}
                >
                  <span className="font-mono font-bold text-white">#{e.tokenNumber}</span>
                  <span className={`badge badge-${e.status.toLowerCase()}`}>{e.status}</span>
                  {e.id === myEntry.id && <span className="text-xs text-brand-400">You</span>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Leave queue */}
        {(myEntry.status === 'WAITING' || myEntry.status === 'CALLED') && (
          <button id="leave-queue-btn" onClick={handleLeave} className="btn-secondary w-full text-red-400 border-red-900 hover:border-red-700">
            Leave Queue
          </button>
        )}

        {myEntry.status === 'SERVED' && (
          <a href="/" className="btn-primary w-full text-center block">
            Find another queue
          </a>
        )}
      </div>
    </div>
  );
}
