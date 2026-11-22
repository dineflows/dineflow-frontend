import { apiFetch } from "@/lib/api-client";
import type { Address, Customer, CustomerDetail } from "@/types/customer";

export const customerKeys = {
  all: ["customers"] as const,
  detail: (id: string) => ["customers", "detail", id] as const,
};

const json = (body: unknown) => JSON.stringify(body);

export type ListParams = { q: string; activeOnly: boolean; limit: number; offset: number };

export function listCustomers(p: ListParams) {
  const qs = new URLSearchParams({ limit: String(p.limit), offset: String(p.offset) });
  if (p.q) qs.set("q", p.q);
  if (p.activeOnly) qs.set("active", "true");
  return apiFetch<Customer[]>(`/customers?${qs}`);
}

export const getCustomer = (id: string) => apiFetch<CustomerDetail>(`/customers/${id}`);

export type CustomerPayload = { name: string; phone: string; email?: string; notes?: string };

export const createCustomer = (input: CustomerPayload) =>
  apiFetch<CustomerDetail>("/customers", { method: "POST", body: json(input) });

export const updateCustomer = (id: string, patch: Partial<CustomerPayload> & { is_active?: boolean }) =>
  apiFetch<CustomerDetail>(`/customers/${id}`, { method: "PATCH", body: json(patch) });

export const deleteCustomer = (id: string) => apiFetch<void>(`/customers/${id}`, { method: "DELETE" });

export type AddressPayload = {
  label?: string;
  line1: string;
  line2?: string;
  city: string;
  postal_code?: string;
  instructions?: string;
  is_default?: boolean;
};

export const addAddress = (customerId: string, input: AddressPayload) =>
  apiFetch<Address>(`/customers/${customerId}/addresses`, { method: "POST", body: json(input) });

export const updateAddress = (customerId: string, addressId: string, patch: Partial<AddressPayload>) =>
  apiFetch<Address>(`/customers/${customerId}/addresses/${addressId}`, { method: "PATCH", body: json(patch) });

export const deleteAddress = (customerId: string, addressId: string) =>
  apiFetch<void>(`/customers/${customerId}/addresses/${addressId}`, { method: "DELETE" });
