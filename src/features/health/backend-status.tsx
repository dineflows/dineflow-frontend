"use client";

import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useBackendHealth } from "./use-health";

export function BackendStatus() {
  const { data, isLoading, isError } = useBackendHealth();

  if (isLoading) return <Skeleton className="h-6 w-24" />;
  if (isError) return <Badge variant="destructive">Backend offline</Badge>;
  return <Badge>Backend {data?.status}</Badge>;
}