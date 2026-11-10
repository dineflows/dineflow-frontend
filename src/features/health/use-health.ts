import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";

export function useBackendHealth() {
  return useQuery({
    queryKey: ["backend-health"],
    queryFn: () => apiFetch<{ status: string }>("/health"),
    refetchInterval: 15_000,
    retry: 1,
  });
}