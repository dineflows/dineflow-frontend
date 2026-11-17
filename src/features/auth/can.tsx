"use client";

import { useSession } from "./use-session";

/** can("a", "b") is true when the user has ANY of the listed permissions. */
export function useCan() {
  const { data } = useSession();
  const permissions = data?.permissions ?? [];
  return { can: (...codes: string[]) => codes.some((c) => permissions.includes(c)) };
}

export function Can({
  any,
  children,
  fallback = null,
}: {
  any: string[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const { can } = useCan();
  return <>{can(...any) ? children : fallback}</>;
}