import { apiFetch } from "@/lib/api-client";
import type { Ticket, TicketList, TicketStatus } from "@/types/kitchen";

export type TicketScope = "active" | "done";

export const kitchenKeys = {
  all: ["kitchen"] as const,
  tickets: (branchId: string, scope: TicketScope) =>
    ["kitchen", "tickets", branchId, scope] as const,
};

export const listTickets = (branchId: string, scope: TicketScope) =>
  apiFetch<TicketList>(
    `/kitchen/tickets?branch_id=${encodeURIComponent(branchId)}&scope=${scope}`,
  );

export const setTicketStatus = (
  id: string,
  status: Exclude<TicketStatus, "cancelled">,
) =>
  apiFetch<Ticket>(`/kitchen/tickets/${id}/status`, {
    method: "PUT",
    body: JSON.stringify({ status }),
  });
