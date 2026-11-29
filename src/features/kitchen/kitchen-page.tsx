"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Maximize2, Minimize2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCan } from "@/features/auth/can";
import { useBranch } from "@/features/branches/branch-context";
import { formatTime } from "@/lib/datetime";
import { errorMessage } from "@/lib/errors";
import type { Ticket, TicketStatus } from "@/types/kitchen";
import { kitchenKeys, listTickets, setTicketStatus } from "./api";
import { TicketCard } from "./ticket-card";
import { ticketElapsedSeconds } from "./time";
import { useServerClock } from "./use-server-clock";

const COLUMNS: {
  status: Extract<TicketStatus, "new" | "preparing" | "ready">;
  title: string;
}[] = [
  { status: "new", title: "New" },
  { status: "preparing", title: "Preparing" },
  { status: "ready", title: "Ready" },
];

export function KitchenPage() {
  const { branch } = useBranch();
  const { can } = useCan();
  const queryClient = useQueryClient();
  const branchId = branch?.id ?? "";
  const allowed = can("kitchen.view");
  const [showDone, setShowDone] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    const onChange = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // Live events refresh this instantly; polling is only the safety net.
  const active = useQuery({
    queryKey: kitchenKeys.tickets(branchId, "active"),
    queryFn: () => listTickets(branchId, "active"),
    enabled: !!branchId && allowed,
    refetchInterval: 30_000,
  });
  const done = useQuery({
    queryKey: kitchenKeys.tickets(branchId, "done"),
    queryFn: () => listTickets(branchId, "done"),
    enabled: !!branchId && allowed && showDone,
    refetchInterval: 60_000,
  });
  const nowMs = useServerClock(active.data?.server_time);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: kitchenKeys.all });
    queryClient.invalidateQueries({ queryKey: ["orders"] });
  };
  const move = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: Exclude<TicketStatus, "cancelled">;
    }) => setTicketStatus(id, status),
    onSuccess: refresh,
    onError: (err) => {
      toast.error(errorMessage(err));
      refresh(); // someone else may have moved it already
    },
  });

  if (!allowed) {
    return (
      <p className="text-sm text-muted-foreground">
        You do not have permission to open the kitchen screen.
      </p>
    );
  }

  const tickets = active.data?.tickets ?? [];
  const canUpdate = can("kitchen.update");
  const canServe = canUpdate || can("order.create");
  const delayed = tickets.filter(
    (t) =>
      (t.status === "new" || t.status === "preparing") &&
      ticketElapsedSeconds(t, nowMs) > t.target_minutes * 60,
  ).length;

  async function toggleFullscreen() {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen?.();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Kitchen</h1>
          <p className="text-sm text-muted-foreground">
            {branch?.name ?? "Loading branch..."}
            {delayed > 0 && (
              <span className="ml-2 font-medium text-red-600">
                {delayed} delayed
              </span>
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowDone((v) => !v)}
          >
            {showDone ? "Hide finished" : "Show finished"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={toggleFullscreen}
            aria-label={fullscreen ? "Exit full screen" : "Full screen"}
          >
            {fullscreen ? (
              <Minimize2 className="size-4" />
            ) : (
              <Maximize2 className="size-4" />
            )}
          </Button>
        </div>
      </div>

      {active.isLoading || !branch ? (
        <div className="grid gap-4 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      ) : active.isError ? (
        <Button variant="outline" onClick={() => active.refetch()}>
          Could not load tickets. Try again
        </Button>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {COLUMNS.map((col) => {
            const column = tickets.filter((t) => t.status === col.status);
            return (
              <section
                key={col.status}
                className="space-y-3"
                aria-label={col.title}
              >
                <h2 className="flex items-center justify-between text-sm font-semibold uppercase text-muted-foreground">
                  {col.title}
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs">
                    {column.length}
                  </span>
                </h2>
                {column.length === 0 ? (
                  <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                    Nothing here
                  </p>
                ) : (
                  column.map((t) => (
                    <TicketCard
                      key={t.id}
                      ticket={t}
                      nowMs={nowMs}
                      canUpdate={canUpdate}
                      canServe={canServe}
                      busy={move.isPending && move.variables?.id === t.id}
                      onStatus={(id, status) => move.mutate({ id, status })}
                    />
                  ))
                )}
              </section>
            );
          })}
        </div>
      )}

      {showDone && (
        <section className="space-y-2" aria-label="Finished">
          <h2 className="text-sm font-semibold uppercase text-muted-foreground">
            Finished (last 4 hours)
          </h2>
          {done.isLoading ? (
            <Skeleton className="h-16" />
          ) : (done.data?.tickets.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing yet.</p>
          ) : (
            <ul className="divide-y rounded-md border text-sm">
              {done
                .data!.tickets.slice()
                .reverse()
                .map((t: Ticket) => (
                  <li
                    key={t.id}
                    className="flex items-center justify-between gap-3 p-3"
                  >
                    <span>
                      #{t.order_number.split("-")[1]} ·{" "}
                      {t.order_type === "dine_in"
                        ? `Table ${t.table_number ?? "-"}`
                        : "Delivery"}
                      {t.round > 1 ? ` · Round ${t.round}` : ""} ·{" "}
                      {t.items.filter((i) => i.status === "active").length}{" "}
                      items
                    </span>
                    <span
                      className={
                        t.status === "cancelled"
                          ? "text-destructive"
                          : "text-muted-foreground"
                      }
                    >
                      {t.status === "cancelled"
                        ? "Cancelled"
                        : `Served ${t.served_at ? formatTime(t.served_at, branch?.timezone) : ""}`}
                    </span>
                  </li>
                ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
