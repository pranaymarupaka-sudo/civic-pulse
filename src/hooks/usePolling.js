import { useEffect, useRef } from 'react';

/**
 * Periodically invokes a callback using setInterval with safe cleanup.
 * Uses a ref to avoid resetting the timer on every render when callback identity changes.
 */
export function usePolling(callback, intervalMs = 15000, enabled = true) {
  const savedCallback = useRef(callback);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled || !intervalMs) return undefined;

    const tick = () => {
      savedCallback.current?.();
    };

    const id = setInterval(tick, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs, enabled]);
}
