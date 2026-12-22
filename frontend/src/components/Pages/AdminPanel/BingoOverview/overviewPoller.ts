export interface Poller {
  start: () => void;
  stop: () => void;
}

interface PollerOptions {
  tick: () => Promise<void>;
  /** Read before each wait, so the delay can back off between ticks. */
  getDelay: () => number;
}

/** Runs `tick` after each delay until stopped. Starting twice does not stack timers. */
export function createPoller({ tick, getDelay }: PollerOptions): Poller {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let stopped = false;

  const scheduleNext = (): void => {
    if (stopped) return;
    timer = setTimeout(() => {
      void tick().then(scheduleNext);
    }, getDelay());
  };

  return {
    start: () => {
      if (timer) return;
      stopped = false;
      scheduleNext();
    },
    stop: () => {
      stopped = true;
      if (!timer) return;
      clearTimeout(timer);
      timer = null;
    },
  };
}
