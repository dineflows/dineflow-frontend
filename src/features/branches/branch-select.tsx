"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useBranch } from "./branch-context";

export function BranchSelect() {
  const { branches, branch, setBranchId, isLoading } = useBranch();
  const active = branches.filter((b) => b.is_active);

  if (isLoading || !branch) return null;
  if (active.length <= 1) {
    return <span className="hidden text-sm text-muted-foreground sm:inline">{branch.name}</span>;
  }
  return (
    <Select
      value={branch.id}
      onValueChange={(value) => {
        if (value !== null) setBranchId(value);
      }}
    >
      <SelectTrigger className="h-8 w-44" aria-label="Branch">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {active.map((b) => (
          <SelectItem key={b.id} value={b.id}>
            {b.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}