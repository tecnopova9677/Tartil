import { useEffect, useRef, useState } from 'react';

const IDLE_TIMEOUT_MS = 10 * 60 * 1000; // 10 minutes idle timeout

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
  addEventListener: (type: string, listener: () => void) => void;
}

/**
 * Keeps the screen awake while the app is open.
 * Releases the wake lock automatically after 10 minutes of zero user/audio/mic activity,
 * and re-acquires it immediately on next user interaction.
 */
export function useWakeLock(isActiveSession: boolean) {
  const [isLocked, setIsLocked] = useState(false);
  const [idleReleased, setIdleReleased] = useState(false);
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);
  const lastActivityRef = useRef<number>(Date.now());
  const sessionActiveRef = useRef<boolean>(isActiveSession);

  useEffect(() => {
    sessionActiveRef.current = isActiveSession;
    if (isActiveSession) {
      lastActivityRef.current = Date.now();
      setIdleReleased(false);
    }
  }, [isActiveSession]);

  useEffect(() => {
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
    };
    if (!nav.wakeLock) return;

    let unmounted = false;

    const releaseLock = async (markIdle = false) => {
      try {
        if (sentinelRef.current && !sentinelRef.current.released) {
          await sentinelRef.current.release();
        }
      } catch {
        // ignore release error
      }
      sentinelRef.current = null;
      if (!unmounted) {
        setIsLocked(false);
        if (markIdle) setIdleReleased(true);
      }
    };

    const requestLock = async () => {
      if (unmounted || document.visibilityState !== 'visible') return;
      if (sentinelRef.current && !sentinelRef.current.released) return;
      try {
        const sentinel = await nav.wakeLock!.request('screen');
        if (unmounted) {
          await sentinel.release();
          return;
        }
        sentinelRef.current = sentinel;
        setIsLocked(true);
        setIdleReleased(false);
        sentinel.addEventListener('release', () => {
          if (!unmounted) setIsLocked(false);
        });
      } catch {
        // Wake lock can fail if battery saver is on or iframe restricts it
        if (!unmounted) setIsLocked(false);
      }
    };

    const markActivity = () => {
      lastActivityRef.current = Date.now();
      if (!sentinelRef.current || sentinelRef.current.released) {
        void requestLock();
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        lastActivityRef.current = Date.now();
        void requestLock();
      }
    };

    const events: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'touchstart', 'scroll', 'click'];
    events.forEach((ev) => window.addEventListener(ev, markActivity, { passive: true }));
    document.addEventListener('visibilitychange', handleVisibility);

    void requestLock();

    const interval = window.setInterval(() => {
      if (sessionActiveRef.current) {
        lastActivityRef.current = Date.now();
        if (!sentinelRef.current || sentinelRef.current.released) {
          void requestLock();
        }
        return;
      }
      const idleMs = Date.now() - lastActivityRef.current;
      if (idleMs >= IDLE_TIMEOUT_MS && sentinelRef.current && !sentinelRef.current.released) {
        void releaseLock(true);
      }
    }, 15_000);

    return () => {
      unmounted = true;
      window.clearInterval(interval);
      events.forEach((ev) => window.removeEventListener(ev, markActivity));
      document.removeEventListener('visibilitychange', handleVisibility);
      void releaseLock(false);
    };
  }, []);

  return { isLocked, idleReleased };
}
