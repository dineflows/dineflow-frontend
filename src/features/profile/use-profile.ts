import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";

export type Profile = {
  name: string;
  slug: string;
  base_currency: string;
  display_name: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  website: string | null;
  logo_url: string | null;
};

export function useProfile() {
  return useQuery({
    queryKey: ["profile"],
    queryFn: () => apiFetch<Profile>("/settings/profile"),
    staleTime: 5 * 60_000,
  });
}

/** Menu prices are stored in the restaurant's base currency. */
export function useBaseCurrency(): string | undefined {
  return useProfile().data?.base_currency;
}