"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Ticket, TicketStatus } from "@/types/kitchen";
import {
  delayedMinutes,
  formatClock,
  ticketElapsedSeconds,
  urgencyOf,
} from "./time";

type Props = {
  ticket: Ticket;
  nowMs: number;
  canUpdate: boolean;
  canServe: boolean;
  busy?: boolean;
  onStatus: (id: string, status: Exclude<TicketStatus, "cancelled">) => void;
};

const BORDER = {
  ok: "border-border",
  warn: "border-amber-500",
  late: "border-red-600",
} as const;
const CLOCK = { ok: "", warn: "text-amber-600", late: "text-red-600" } as const;

export function TicketCard({
  ticket,
  nowMs,
  canUpdate,
  canServe,
  busy,
  onStatus,
}: Props) {
  const elapsed = ticketElapsedSeconds(ticket, nowMs);
  const waiting = ticket.status === "new" || ticket.status === "preparing";
  const urgency = waiting ? urgencyOf(elapsed, ticket.target_minutes) : "ok";
  const late = delayedMinutes(elapsed, ticket.target_minutes);
  const number = ticket.order_number.split("-")[1] ?? ticket.order_number;
  const go = (status: Exclude<TicketStatus, "cancelled">) =>
    onStatus(ticket.id, status);

  return (
    <article
      data-urgency={urgency}
      aria-label={`Order ${number}`}
      className={cn(
        "space-y-3 rounded-lg border-2 bg-card p-3",
        ticket.status === "ready" ? "border-emerald-500" : BORDER[urgency],
        urgency === "late" && "animate-pulse",
      )}
    >
      <header className="flex items-start justify-between gap-2">
        <div>
          <p className="text-lg font-semibold leading-tight">
            #{number} ·{" "}
            {ticket.order_type === "dine_in"
              ? `Table ${ticket.table_number ?? "-"}`
              : `Delivery${ticket.customer_name ? ` · ${ticket.customer_name}` : ""}`}
          </p>
          {ticket.round > 1 && (
            <Badge variant="secondary">Round {ticket.round}</Badge>
          )}
        </div>
        <div className="text-right">
          <p className={cn("font-mono text-xl tabular-nums", CLOCK[urgency])}>
            {formatClock(elapsed)}
          </p>
          <p className="text-xs text-muted-foreground">
            target {ticket.target_minutes} min
          </p>
        </div>
      </header>

      {urgency === "late" && (
        <p role="status" className="text-sm font-semibold text-red-600">
          Delayed{late > 0 ? ` +${late} min` : ""}
        </p>
      )}

      <ul className="space-y-2">
        {ticket.items.map((it) => (
          <li
            key={it.id}
            className={cn(
              "text-base",
              it.status === "voided" && "text-muted-foreground line-through",
            )}
          >
            <p className="font-medium">
              {it.quantity} × {it.name}
              {it.variant_name ? (
                <span className="font-normal text-muted-foreground">
                  {" "}
                  · {it.variant_name}
                </span>
              ) : null}
            </p>
            {it.add_ons.length > 0 && (
              <p className="pl-4 text-sm">+ {it.add_ons.join(", ")}</p>
            )}
            {it.notes && (
              <p className="ml-4 mt-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-sm text-amber-900">
                {it.notes}
              </p>
            )}
          </li>
        ))}
      </ul>

      {ticket.notes && (
        <p className="rounded bg-muted p-2 text-sm">
          Order note: {ticket.notes}
        </p>
      )}

      <footer className="flex flex-wrap gap-2">
        {ticket.status === "new" && canUpdate && (
          <>
            <Button size="lg" disabled={busy} onClick={() => go("preparing")}>
              Start
            </Button>
            <Button
              size="lg"
              variant="outline"
              disabled={busy}
              onClick={() => go("ready")}
            >
              Done
            </Button>
          </>
        )}
        {ticket.status === "preparing" && canUpdate && (
          <>
            <Button size="lg" disabled={busy} onClick={() => go("ready")}>
              Mark ready
            </Button>
            <Button
              size="lg"
              variant="ghost"
              disabled={busy}
              onClick={() => go("new")}
            >
              Undo start
            </Button>
          </>
        )}
        {ticket.status === "ready" && (
          <>
            {canServe && (
              <Button size="lg" disabled={busy} onClick={() => go("served")}>
                Served
              </Button>
            )}
            {canUpdate && (
              <Button
                size="lg"
                variant="ghost"
                disabled={busy}
                onClick={() => go("preparing")}
              >
                Recall
              </Button>
            )}
          </>
        )}
      </footer>
    </article>
  );
}
