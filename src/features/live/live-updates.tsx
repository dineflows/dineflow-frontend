"use client";

import { useCallback, useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useCan } from "@/features/auth/can";
import { useBranch } from "@/features/branches/branch-context";
import { planFor, type LiveEvent } from "./events";
import { LiveStatusContext } from "./live-status";
import { playBeep } from "./sound";
import { useEventStream } from "./use-event-stream";

/**
 * Opens the live stream for the selected branch and keeps the screens fresh: any event refreshes
 * the affected queries (batched), ready/cancel events show a toast and beep if sound is on.
 * The queries still poll every 15-30 seconds, so a dropped stream only means slower updates.
 */
export function LiveUpdates({ children }: { children: React.ReactNode }) {
  const { branch } = useBranch();
  const { can } = useCan();
  const queryClient = useQueryClient();
  const branchId = branch?.id ?? "";
  const enabled = !!branch && (can("order.view") || can("kitchen.view"));

  const pending = useRef(new Set<string>());
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const onEvent = useCallback(
    (event: LiveEvent) => {
      const plan = planFor(event, can, branchId);
      for (const key of plan.invalidate)
        pending.current.add(JSON.stringify(key));
      if (!timer.current) {
        timer.current = setTimeout(() => {
          timer.current = undefined;
          for (const key of pending.current)
            queryClient.invalidateQueries({ queryKey: JSON.parse(key) });
          pending.current.clear();
        }, 150);
      }
      if (plan.toast) toast[plan.toast.kind](plan.toast.message);
      if (plan.sound) playBeep(plan.sound);
    },
    [can, branchId, queryClient],
  );

  const status = useEventStream({ branchId, enabled, onEvent });
  return (
    <LiveStatusContext.Provider value={status}>
      {children}
    </LiveStatusContext.Provider>
  );
}
