import { apiFetch } from "@/lib/api-client";
import type { ReportOverview } from "@/types/report";

export const reportKeys = {
  overview: (branchId: string, from: string, to: string) =>
    ["reports", "overview", branchId, from, to] as const,
};

export const getOverview = (branchId: string, from: string, to: string) =>
  apiFetch<ReportOverview>(
    `/reports/overview?${new URLSearchParams({ branch_id: branchId, from, to, top: "10" })}`,
  );
