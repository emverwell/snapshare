"use client";

import { useEffect, useState } from "react";
import { TimerIcon } from "@/components/icons";
import { formatRemaining } from "@/lib/expiry";

/** Counts down to `expiresAt` (epoch ms) and calls `onExpire` once reached. */
export function ExpiryCountdown({
  expiresAt,
  onExpire,
  label,
}: {
  expiresAt: number;
  onExpire: () => void;
  label: string;
}) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    // Re-reads the clock on every tick rather than using one long timeout:
    // timers stop while a laptop sleeps and are throttled in background
    // tabs. The visibility check covers coming back to either.
    const check = () => {
      const current = Date.now();
      setNow(current);
      if (current >= expiresAt) onExpire();
    };
    const interval = setInterval(check, 1000);
    const timeout = setTimeout(check, Math.max(0, expiresAt - Date.now()));
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pageshow", check);
    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("pageshow", check);
    };
  }, [expiresAt, onExpire]);

  return (
    <p className="flex items-center gap-1.5 text-xs text-muted">
      <TimerIcon className="h-4 w-4 shrink-0" />
      <span>
        {label}{" "}
        <span className="tabular-nums text-foreground">
          {formatRemaining(expiresAt - now)}
        </span>
      </span>
    </p>
  );
}
