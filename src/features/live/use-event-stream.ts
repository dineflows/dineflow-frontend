"use client";

import { useEffect, useRef, useState } from "react";

import { fetchMe } from "@/features/auth/api";
import type { LiveEvent } from "./events";
import type { StreamStatus } from "./live-status";

type Options = {
  branchId: string | null;
  enabled: boolean;
  onEvent: (event: LiveEvent) => void;
};

/**
 * Keeps one EventSource open for a branch. When it drops (network, server restart, the server's
 * planned 10-minute reconnect) it checks the session first, which refreshes an expired access
 * token, then reconnects with a growing delay.
 */
export function useEventStream({
  branchId,
  enabled,
  onEvent,
}: Options): StreamStatus {
  const [status, setStatus] = useState<StreamStatus>("off");
  const handler = useRef(onEvent);
  useEffect(() => {
    handler.current = onEvent;
  });

  useEffect(() => {
    if (!enabled || !branchId) return;
    let source: EventSource | null = null;
    let stopped = false;
    let failures = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const connect = () => {
      setStatus(failures === 0 ? "connecting" : "reconnecting");
      const es = new EventSource(
        `/api/v1/stream?branch_id=${encodeURIComponent(branchId)}`,
      );
      source = es;
      es.onopen = () => {
        failures = 0;
        setStatus("live");
      };
      es.onmessage = (e) => {
        try {
          handler.current(JSON.parse(e.data) as LiveEvent);
        } catch {
          /* ignore a malformed event */
        }
      };
      es.onerror = () => {
        es.close();
        if (source === es) source = null;
        if (stopped) return;
        failures += 1;
        setStatus("reconnecting");
        const delay = Math.min(30_000, 1000 * 2 ** Math.min(failures, 5));
        timer = setTimeout(async () => {
          await fetchMe().catch(() => undefined); // refreshes the session; a dead session redirects to login
          if (!stopped) connect();
        }, delay);
      };
    };

    connect();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      source?.close();
    };
  }, [enabled, branchId]);

  return enabled && branchId ? status : "off";
}
