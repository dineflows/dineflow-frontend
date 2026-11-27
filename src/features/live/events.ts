import type { QueryKey } from "@tanstack/react-query";
import type { BeepKind } from "./sound";

/** What the server sends: ids and short labels only. Details are refetched through the normal API. */
export type LiveEvent = {
  id: string;
  type: string;
  branch_id: string;
  order_id?: string;
  order_number?: string;
  table_id?: string;
  table_number?: string;
  ticket_id?: string;
  round?: number;
  at: string;
};

export type Plan = {
  invalidate: QueryKey[];
  toast?: { kind: "success" | "warning" | "info"; message: string };
  sound?: BeepKind;
};

type Can = (code: string) => boolean;

/** Decides what an event means for this user: which data to refresh, what to announce. */
export function planFor(e: LiveEvent, can: Can, branchId: string): Plan {
  const number = e.order_number
    ? `#${e.order_number.split("-")[1] ?? e.order_number}`
    : "An order";
  const where = e.table_number ? ` · Table ${e.table_number}` : "";

  const plan: Plan = {
    invalidate: e.type.startsWith("payment.")
      ? [["orders"]]
      : [["orders"], ["pos"], ["kitchen"], ["tables", branchId]],
  };

  switch (e.type) {
    case "kitchen.ticket_created":
      if (can("kitchen.view")) plan.sound = "new";
      break;
    case "kitchen.ticket_ready":
      if (can("order.create")) {
        plan.toast = { kind: "success", message: `${number}${where} is ready` };
        plan.sound = "ready";
      }
      break;
    case "order.cancelled":
      if (can("kitchen.view")) {
        plan.toast = {
          kind: "warning",
          message: `${number}${where} was cancelled`,
        };
        plan.sound = "alert";
      }
      break;
    case "order.item_voided":
      if (can("kitchen.view")) {
        plan.toast = {
          kind: "info",
          message: `An item was removed from ${number}${where}`,
        };
        plan.sound = "alert";
      }
      break;
  }
  return plan;
}
