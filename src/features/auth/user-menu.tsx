"use client";

import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { logout } from "./api";
import { useSession } from "./use-session";

export function UserMenu() {
  const { data } = useSession();
  const router = useRouter();
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: logout,
    onSettled: () => {
      queryClient.clear();
      router.replace("/login");
    },
  });

  if (!data) return null;
  return (
    <div className="flex items-center gap-2">
      <div className="hidden text-right text-sm leading-tight sm:block">
        <div className="font-medium">{data.full_name}</div>
        <div className="text-xs text-muted-foreground">{data.roles.join(", ")}</div>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={() => mutation.mutate()}
        disabled={mutation.isPending}
      >
        <LogOut className="size-4" />
        <span className="sr-only sm:not-sr-only">Sign out</span>
      </Button>
    </div>
  );
}
