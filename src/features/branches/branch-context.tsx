"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api-client";

export type Branch = { id: string; name: string; currency: string; timezone: string; is_active: boolean };

type BranchContextValue = {
  branches: Branch[];
  branch: Branch | null;
  setBranchId: (id: string) => void;
  isLoading: boolean;
};

const STORAGE_KEY = "dineflow:branch";
const BranchContext = createContext<BranchContextValue | null>(null);

export function BranchProvider({ children }: { children: React.ReactNode }) {
  const { data, isLoading } = useQuery({
    queryKey: ["branches"],
    queryFn: () => apiFetch<Branch[]>("/branches"),
    staleTime: 5 * 60_000,
  });
  const [selected, setSelected] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      return window.localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  });

  const setBranchId = useCallback((id: string) => {
    setSelected(id);
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      /* storage unavailable */
    }
  }, []);

  const value = useMemo<BranchContextValue>(() => {
    const branches = data ?? [];
    const active = branches.filter((b) => b.is_active);
    // A stale or foreign saved id falls back to the first active branch.
    const branch = active.find((b) => b.id === selected) ?? active[0] ?? null;
    return { branches, branch, setBranchId, isLoading };
  }, [data, selected, setBranchId, isLoading]);

  return <BranchContext.Provider value={value}>{children}</BranchContext.Provider>;
}

export function useBranch() {
  const ctx = useContext(BranchContext);
  if (!ctx) throw new Error("useBranch must be used inside <BranchProvider>");
  return ctx;
}