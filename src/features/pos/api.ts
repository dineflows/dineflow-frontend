import { apiFetch } from "@/lib/api-client";
import type {
  BranchMenu,
  OrderDetail,
  OrderSummary,
  Quote,
} from "@/types/order";

export const posKeys = {
  menu: (branchId: string) => ["pos", "menu", branchId] as const,
  openOrders: (branchId: string) => ["pos", "open-orders", branchId] as const,
  order: (id: string) => ["pos", "order", id] as const,
  quote: (branchId: string, signature: string) =>
    ["pos", "quote", branchId, signature] as const,
};

export type CartItemPayload = {
  menu_item_id: string;
  variant_id?: string;
  add_on_ids: string[];
  quantity: number;
  notes?: string;
};

const json = (body: unknown) => JSON.stringify(body);

export const getBranchMenu = (branchId: string) =>
  apiFetch<BranchMenu>(
    `/branch-menu?branch_id=${encodeURIComponent(branchId)}`,
  );

export const quoteOrder = (branchId: string, items: CartItemPayload[]) =>
  apiFetch<Quote>("/orders/quote", {
    method: "POST",
    body: json({ branch_id: branchId, items }),
  });

export const listOpenOrders = (branchId: string) =>
  apiFetch<OrderSummary[]>(
    `/orders?branch_id=${encodeURIComponent(branchId)}&open=true&limit=200`,
  );

export const getOrder = (id: string) => apiFetch<OrderDetail>(`/orders/${id}`);

export type CreateOrderInput = {
  branch_id: string;
  order_type: "dine_in";
  table_id: string;
  send_to_kitchen: boolean;
  items: CartItemPayload[];
};

// The Idempotency-Key makes a double tap or a retry after a bad connection safe:
// the server creates the order once and replays the first answer.
export const createOrder = (input: CreateOrderInput, key: string) =>
  apiFetch<OrderDetail>("/orders", {
    method: "POST",
    headers: { "Idempotency-Key": key },
    body: json(input),
  });

export const addOrderItems = (
  orderId: string,
  items: CartItemPayload[],
  key: string,
) =>
  apiFetch<OrderDetail>(`/orders/${orderId}/items`, {
    method: "POST",
    headers: { "Idempotency-Key": key },
    body: json({ items }),
  });

export const confirmOrder = (orderId: string) =>
  apiFetch<OrderDetail>(`/orders/${orderId}/confirm`, { method: "POST" });
