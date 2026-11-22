"use client";

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useCan } from "@/features/auth/can";
import { normalizeSearch } from "@/lib/phone";
import { useDebounce } from "@/lib/use-debounce";
import { customerKeys, listCustomers } from "./api";
import { CustomerDialog } from "./customer-dialog";
import { CustomerSheet } from "./customer-sheet";

const PAGE_SIZE = 20;

export function CustomersPage() {
  const { can } = useCan();
  const canManage = can("customer.manage");

  const [search, setSearch] = useState("");
  const [activeOnly, setActiveOnly] = useState(false);
  const [page, setPage] = useState(0);
  const [creating, setCreating] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const q = normalizeSearch(useDebounce(search, 300));

  const query = useQuery({
    queryKey: [...customerKeys.all, "list", { q, activeOnly, page }],
    queryFn: () => listCustomers({ q, activeOnly, limit: PAGE_SIZE + 1, offset: page * PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });
  const rows = (query.data ?? []).slice(0, PAGE_SIZE);
  const hasNext = (query.data?.length ?? 0) > PAGE_SIZE;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Customers</h1>
          <p className="text-sm text-muted-foreground">Find customers by name or phone number.</p>
        </div>
        {canManage && (
          <Button onClick={() => setCreating(true)}>
            <Plus className="size-4" /> Add customer
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <Input
          className="max-w-xs"
          placeholder="Search name or phone"
          aria-label="Search customers"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
        />
        <div className="flex items-center gap-2">
          <Switch
            id="active_only"
            checked={activeOnly}
            onCheckedChange={(checked) => {
              setActiveOnly(checked);
              setPage(0);
            }}
          />
          <Label htmlFor="active_only" className="text-sm">
            Active only
          </Label>
        </div>
      </div>

      {query.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-10" />
          ))}
        </div>
      ) : query.isError ? (
        <div className="space-y-3">
          <p className="text-sm">Could not load customers.</p>
          <Button variant="outline" onClick={() => query.refetch()}>
            Try again
          </Button>
        </div>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {q || activeOnly ? "No customers match your search." : "No customers yet."}
          {canManage && !q && !activeOnly ? " Use “Add customer” to create the first one." : ""}
        </p>
      ) : (
        <>
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="h-10 px-4 font-medium text-muted-foreground">Name</th>
                  <th className="h-10 px-4 font-medium text-muted-foreground">Phone</th>
                  <th className="hidden h-10 px-4 font-medium text-muted-foreground md:table-cell">Email</th>
                  <th className="h-10 px-4 font-medium text-muted-foreground">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id} className="border-b last:border-0">
                    <td className="p-4">
                      <button
                        type="button"
                        className="text-left font-medium hover:underline"
                        onClick={() => setSelectedId(c.id)}
                      >
                        {c.name}
                      </button>
                    </td>
                    <td className="p-4">{c.phone}</td>
                    <td className="hidden p-4 md:table-cell">{c.email ?? "–"}</td>
                    <td className="p-4">{c.is_active ? <Badge variant="secondary">Active</Badge> : <Badge variant="outline">Inactive</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Page {page + 1}</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <Button variant="outline" size="sm" disabled={!hasNext} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          </div>
        </>
      )}

      <CustomerDialog open={creating} onOpenChange={setCreating} onSaved={(c) => setSelectedId(c.id)} />
      <CustomerSheet customerId={selectedId} onOpenChange={(open) => !open && setSelectedId(null)} />
    </div>
  );
}
