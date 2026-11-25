import { apiFetch } from "@/lib/api-client";
import type {
  OrderDetailFull,
  Payment,
  PaymentList,
  PaymentMethod,
  Receipt,
  Refund,
} from "@/types/order";

export const billingKeys = {
  payments: (orderId: string) => ["orders", "payments", orderId] as const,
  receipt: (orderId: string) => ["orders", "receipt", orderId] as const,
};

const json = (body: unknown) => JSON.stringify(body);

export const getPayments = (orderId: string) =>
  apiFetch<PaymentList>(`/orders/${orderId}/payments`);
export const getReceipt = (orderId: string) =>
  apiFetch<Receipt>(`/orders/${orderId}/receipt`);

export type PayBody = {
  method: PaymentMethod;
  amount: string;
  tendered?: string;
  reference?: string;
};

// Money-moving requests carry an Idempotency-Key: a retry or a double tap is replayed, never charged twice.
export const payOrder = (orderId: string, body: PayBody, key: string) =>
  apiFetch<{ payment: Payment; order: OrderDetailFull }>(
    `/orders/${orderId}/payments`,
    {
      method: "POST",
      headers: { "Idempotency-Key": key },
      body: json(body),
    },
  );

export const refundPayment = (
  orderId: string,
  paymentId: string,
  body: { amount: string; reason: string },
  key: string,
) =>
  apiFetch<{ refund: Refund; order: OrderDetailFull }>(
    `/orders/${orderId}/payments/${paymentId}/refund`,
    {
      method: "POST",
      headers: { "Idempotency-Key": key },
      body: json(body),
    },
  );

export const setDiscount = (
  orderId: string,
  body: { type: "percent" | "fixed"; value: string; reason: string },
) =>
  apiFetch<OrderDetailFull>(`/orders/${orderId}/discount`, {
    method: "PUT",
    body: json(body),
  });

export const removeDiscount = (orderId: string) =>
  apiFetch<OrderDetailFull>(`/orders/${orderId}/discount`, {
    method: "DELETE",
  });
