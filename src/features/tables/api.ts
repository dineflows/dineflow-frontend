import { apiFetch } from "@/lib/api-client";
import type { Occupancy, RestaurantTable, TableStatus } from "@/types/table";

export const tableKeys = {
  all: (branchId: string) => ["tables", branchId] as const,
  summary: (branchId: string) => ["tables", branchId, "summary"] as const,
};

const json = (body: unknown) => JSON.stringify(body);

export const listTables = (branchId: string) =>
  apiFetch<RestaurantTable[]>(`/tables?branch_id=${encodeURIComponent(branchId)}`);

export const tableSummary = (branchId: string) =>
  apiFetch<Occupancy>(`/tables/summary?branch_id=${encodeURIComponent(branchId)}`);

export const createTable = (input: { branch_id: string; table_number: string; capacity: number }) =>
  apiFetch<RestaurantTable>("/tables", { method: "POST", body: json(input) });

export const updateTable = (id: string, patch: { table_number?: string; capacity?: number }) =>
  apiFetch<RestaurantTable>(`/tables/${id}`, { method: "PATCH", body: json(patch) });

export const deleteTable = (id: string) => apiFetch<void>(`/tables/${id}`, { method: "DELETE" });

export const setTableStatus = (id: string, status: TableStatus) =>
  apiFetch<RestaurantTable>(`/tables/${id}/status`, { method: "PUT", body: json({ status }) });