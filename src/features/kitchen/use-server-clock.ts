"use client";

import { useEffect, useState } from "react";

/**
 * "Now" according to the server, ticking every second. Timers use it so a tablet with a wrong
 * clock still shows correct waiting times.
 */
export function useServerClock(serverTime: string | undefined): number {
  const [clock, setClock] = useState(() => ({
    serverTime,
    offset: serverTime ? Date.parse(serverTime) - Date.now() : 0,
  }));
  const [tick, setTick] = useState(() => Date.now());

  if (clock.serverTime !== serverTime) {
    setClock({
      serverTime,
      offset: serverTime ? Date.parse(serverTime) - tick : 0,
    });
  }

  useEffect(() => {
    const id = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  return tick + clock.offset;
}
