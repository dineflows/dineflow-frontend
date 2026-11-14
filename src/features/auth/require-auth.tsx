"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, SESSION_EXPIRED_EVENT } from "@/lib/api-client";
import { useSession } from "./use-session";

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { data, isLoading, error, refetch } = useSession();
  const unauthorized = error instanceof ApiError && error.status === 401;

  useEffect(() => {
    const toLogin = () => {
      queryClient.clear();
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    };
    if (unauthorized) toLogin();
    window.addEventListener(SESSION_EXPIRED_EVENT, toLogin);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, toLogin);
  }, [unauthorized, pathname, router, queryClient]);

  if (isLoading || unauthorized) {
    return (
      <div className="space-y-4 p-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="flex flex-col items-start gap-3 p-6">
        <p className="text-sm">We could not load your session. The server may be unavailable.</p>
        <Button onClick={() => refetch()}>Try again</Button>
      </div>
    );
  }
  return <>{children}</>;
}
