import React, { useCallback, useEffect, useRef, useState } from 'react';
import { WifiOff, RefreshCw, Loader2 } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useSessionStore } from '../../store/useSessionStore';
import * as DataService from '../../services/dataService';
import { toast } from './toast';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const pendingQueue = useSessionStore((s) => s.pendingSyncQueue);
  const removeFromSyncQueue = useSessionStore((s) => s.removeFromSyncQueue);
  const [isSyncing, setIsSyncing] = useState(false);
  const syncingRef = useRef(false);

  const syncPendingSessions = useCallback(async (manual = false) => {
    if (syncingRef.current || !navigator.onLine) return;
    const queue = useSessionStore.getState().pendingSyncQueue;
    if (queue.length === 0) return;

    syncingRef.current = true;
    setIsSyncing(true);
    let syncedCount = 0;

    for (const session of queue) {
      try {
        await DataService.saveSession({
          id: '',
          studentId: session.student.id,
          coachId: '',
          date: new Date(session.startTime),
          active: false,
          exercises: session.exercises,
        });
        removeFromSyncQueue(session.internalId);
        syncedCount += 1;
      } catch (err) {
        console.warn('No se pudo sincronizar sesión pendiente:', err);
        break;
      }
    }

    syncingRef.current = false;
    setIsSyncing(false);

    if (syncedCount > 0) {
      toast.success(
        syncedCount === 1
          ? '1 sesión sincronizada con la nube'
          : `${syncedCount} sesiones sincronizadas con la nube`
      );
    } else if (manual) {
      toast.error('No se pudieron sincronizar las sesiones pendientes');
    }
  }, [removeFromSyncQueue]);

  useEffect(() => {
    if (isOnline && pendingQueue.length > 0) {
      void syncPendingSessions(false);
    }
  }, [isOnline, pendingQueue.length, syncPendingSessions]);

  if (isOnline && pendingQueue.length === 0) return null;

  if (!isOnline) {
    return (
      <div
        role="status"
        className="mb-4 px-3.5 py-2.5 rounded-xl bg-[var(--warning-soft)] border border-[var(--warning)]/35 text-[var(--warning)] flex items-center gap-2.5 text-xs sm:text-sm font-medium"
      >
        <WifiOff size={16} className="shrink-0" />
        <span className="flex-1 min-w-0">
          Sin conexión — tus sesiones se guardan localmente
          {pendingQueue.length > 0 && ` (${pendingQueue.length} pendiente${pendingQueue.length === 1 ? '' : 's'})`}.
        </span>
      </div>
    );
  }

  return (
    <div
      role="status"
      className="mb-4 px-3.5 py-2.5 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--text-primary)] flex items-center justify-between gap-3 text-xs sm:text-sm"
    >
      <span className="font-medium min-w-0 truncate">
        {pendingQueue.length} {pendingQueue.length === 1 ? 'sesión guardada' : 'sesiones guardadas'} offline pendiente{pendingQueue.length === 1 ? '' : 's'}
      </span>
      <button
        type="button"
        onClick={() => void syncPendingSessions(true)}
        disabled={isSyncing}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold shrink-0 disabled:opacity-50 cursor-pointer"
      >
        {isSyncing ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
        Sincronizar
      </button>
    </div>
  );
};
