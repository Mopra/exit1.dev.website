/**
 * Polls one URL while the tab is visible and somebody is listening. The first
 * read happens at once, a hidden tab costs nothing, and coming back to the tab
 * reads right away when the last read is older than the interval. A failed read
 * keeps the previous value.
 */

export type PollerDeps<T> = {
  load: () => Promise<T | null>;
  intervalMs: number;
  isVisible: () => boolean;
  /** Returns the function that stops listening. */
  onVisibilityChange: (listener: () => void) => () => void;
  now?: () => number;
};

export type Poller<T> = {
  subscribe: (listener: () => void) => () => void;
  get: () => T | null;
};

export function createVisiblePoller<T>(deps: PollerDeps<T>): Poller<T> {
  const now = deps.now ?? Date.now;
  const listeners = new Set<() => void>();
  let value: T | null = null;
  let lastAttempt = 0;
  let loading = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopListening: (() => void) | undefined;

  function schedule() {
    clearTimeout(timer);
    if (listeners.size === 0 || !deps.isVisible()) return;
    timer = setTimeout(refresh, Math.max(0, lastAttempt + deps.intervalMs - now()));
  }

  async function refresh() {
    if (loading) return;
    loading = true;
    lastAttempt = now();
    const next = await deps.load().catch(() => null);
    loading = false;
    if (next !== null) {
      value = next;
      listeners.forEach((l) => l());
    }
    schedule();
  }

  return {
    get: () => value,
    subscribe(listener) {
      listeners.add(listener);
      if (listeners.size === 1) {
        stopListening = deps.onVisibilityChange(schedule);
        void refresh();
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size > 0) return;
        clearTimeout(timer);
        stopListening?.();
      };
    },
  };
}
