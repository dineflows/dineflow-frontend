import type { Profile } from "@/features/profile/use-profile";
import { apiFetch } from "@/lib/api-client";
import type { BranchSettings, Hours, TaxRate } from "@/types/settings";

export const settingsKeys = {
  branch: (branchId: string) => ["settings", "branch", branchId] as const,
  taxRates: ["settings", "tax-rates"] as const,
};

const json = (body: unknown) => JSON.stringify(body);

export type ProfilePatch = {
  display_name: string;
  phone: string;
  email: string;
  address: string;
  website: string;
};

export const updateProfile = (patch: ProfilePatch) =>
  apiFetch<Profile>("/settings/profile", {
    method: "PATCH",
    body: json(patch),
  });

export const uploadLogo = (file: File) =>
  apiFetch<{ logo_url: string }>("/settings/profile/logo", {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  });

export const deleteLogo = () =>
  apiFetch<void>("/settings/profile/logo", { method: "DELETE" });

export type BranchSettingsInput = {
  phone?: string;
  business_hours: Hours;
  receipt_header?: string;
  receipt_footer?: string;
  receipt_paper_width: 58 | 80;
  receipt_show_tax_breakdown: boolean;
};

export const getBranchSettings = (branchId: string) =>
  apiFetch<BranchSettings>(`/settings/branches/${branchId}`);

export const putBranchSettings = (
  branchId: string,
  input: BranchSettingsInput,
) =>
  apiFetch<BranchSettings>(`/settings/branches/${branchId}`, {
    method: "PUT",
    body: json(input),
  });

export type TaxRatePayload = {
  name: string;
  rate_percent: string;
  is_inclusive: boolean;
  is_default: boolean;
};

export const listTaxRates = () =>
  apiFetch<TaxRate[]>("/tax-rates");

export const createTaxRate = (input: TaxRatePayload) =>
  apiFetch<TaxRate>("/tax-rates", {
    method: "POST",
    body: json(input),
  });

export const updateTaxRate = (
  id: string,
  patch: Partial<TaxRatePayload> & { is_active?: boolean },
) =>
  apiFetch<TaxRate>(`/tax-rates/${id}`, {
    method: "PATCH",
    body: json(patch),
  });

export const deleteTaxRate = (id: string) =>
  apiFetch<void>(`/tax-rates/${id}`, { method: "DELETE" });
