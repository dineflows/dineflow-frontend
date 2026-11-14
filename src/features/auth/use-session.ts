import { useQuery } from "@tanstack/react-query";
import { SESSION_KEY, fetchMe } from "./api";

export function useSession() {
  return useQuery({
    queryKey: SESSION_KEY,
    queryFn: fetchMe,
    retry: false,
    staleTime: 5 * 60_000,
  });
}
