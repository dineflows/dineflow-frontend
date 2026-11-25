import type { QueryClient } from "@tanstack/react-query";

import { tableKeys } from "@/features/tables/api";
import { apiFetch } from "@/lib/api-client";
import type { OrderDetailFull, OrderSummary } from "@/types/order";

export const orderKeys = {
  all: ["orders"] as const,
  detail: (id: string) => ["orders", "detail", id] as const,
};

export type OrderFilter = "open" | "completed" | "cancelled" | "all";

const json = (body: unknown) => JSON.stringify(body);

export function listOrders(p: {
  branchId: string;
  filter: OrderFilter;
  limit: number;
  offset: number;
}) {
  const qs = new URLSearchParams({
    branch_id: p.branchId,
    limit: String(p.limit),
    offset: String(p.offset),
  });
  if (p.filter === "open") qs.set("open", "true");
  if (p.filter === "completed" || p.filter === "cancelled")
    qs.set("status", p.filter);
  return apiFetch<OrderSummary[]>(`/orders?${qs}`);
}

export const getOrderFull = (id: string) =>
  apiFetch<OrderDetailFull>(`/orders/${id}`);

export const setOrderStatus = (
  id: string,
  status: "preparing" | "ready" | "completed",
) =>
  apiFetch<OrderDetailFull>(`/orders/${id}/status`, {
    method: "POST",
    body: json({ status }),
  });

export const cancelOrder = (id: string, reason: string) =>
  apiFetch<OrderDetailFull>(`/orders/${id}/cancel`, {
    method: "POST",
    body: json({ reason }),
  });

export const voidOrderItem = (
  orderId: string,
  itemId: string,
  reason: string,
) =>
  apiFetch<OrderDetailFull>(`/orders/${orderId}/items/${itemId}/void`, {
    method: "POST",
    body: json({ reason }),
  });

/** An order change also changes the POS view, the tables and the payment screens. */
export function invalidateOrders(queryClient: QueryClient, branchId: string) {
  queryClient.invalidateQueries({ queryKey: orderKeys.all });
  queryClient.invalidateQueries({ queryKey: ["pos"] });
  if (branchId)
    queryClient.invalidateQueries({ queryKey: tableKeys.all(branchId) });
}
