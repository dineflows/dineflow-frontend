"use client";

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCan } from "@/features/auth/can";
import { useBranch } from "@/features/branches/branch-context";
import { formatTime } from "@/lib/datetime";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { listOrders, orderKeys, type OrderFilter } from "./api";
import { OrderSheet } from "./order-sheet";
import {
  ORDER_STATUS_LABEL,
  ORDER_STATUS_STYLE,
  PAYMENT_STATUS_LABEL,
  PAYMENT_STATUS_STYLE,
} from "./status";

const PAGE_SIZE = 20;
const FILTERS: { id: OrderFilter; label: string }[] = [
  { id: "open", label: "Open" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
  { id: "all", label: "All" },
];

export function OrdersPage() {
  const { branch } = useBranch();
  const { can } = useCan();
  const [filter, setFilter] = useState<OrderFilter>("open");
  const pageKey = `${branch?.id ?? ""}:${filter}`;
  const [pagination, setPagination] = useState({ key: pageKey, page: 0 });
  const page = pagination.key === pageKey ? pagination.page : 0;
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // One extra row tells us whether there is a next page (the API has no total).
  const query = useQuery({
    queryKey: [
      ...orderKeys.all,
      "list",
      { branchId: branch?.id, filter, page },
    ],
    queryFn: () =>
      listOrders({
        branchId: branch!.id,
        filter,
        limit: PAGE_SIZE + 1,
        offset: page * PAGE_SIZE,
      }),
    enabled: !!branch && can("order.view"),
    placeholderData: keepPreviousData,
    refetchInterval: 15_000,
  });

  if (!can("order.view")) {
    return (
      <p className="text-sm text-muted-foreground">
        You do not have permission to view orders.
      </p>
    );
  }

  const term = search.trim().toLowerCase();
  const all = (query.data ?? []).slice(0, PAGE_SIZE);
  const rows = all.filter((o) =>
    `${o.order_number} ${o.table_number ?? ""} ${o.customer_name ?? ""}`
      .toLowerCase()
      .includes(term),
  );
  const hasNext = (query.data?.length ?? 0) > PAGE_SIZE;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Orders</h1>
        <p className="text-sm text-muted-foreground">
          {branch?.name ?? "Loading branch..."}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <Button
            key={f.id}
            size="sm"
            variant={filter === f.id ? "default" : "outline"}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </Button>
        ))}
        <Input
          className="ml-auto w-full max-w-56"
          placeholder="Search this page"
          aria-label="Search orders"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {query.isLoading || !branch ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-10" />
          ))}
        </div>
      ) : query.isError ? (
        <div className="space-y-3">
          <p className="text-sm">Could not load orders.</p>
          <Button variant="outline" onClick={() => query.refetch()}>
            Try again
          </Button>
        </div>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {term ? "No orders match your search." : "No orders here."}
        </p>
      ) : (
        <>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>For</TableHead>
                  <TableHead className="hidden sm:table-cell">Items</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden md:table-cell">
                    Payment
                  </TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="hidden md:table-cell">Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell>
                      <button
                        type="button"
                        className="font-medium hover:underline"
                        onClick={() => setSelectedId(o.id)}
                      >
                        #{o.order_number.split("-")[1] ?? o.order_number}
                      </button>
                    </TableCell>
                    <TableCell>
                      {o.order_type === "dine_in" ? (
                        `Table ${o.table_number ?? "-"}`
                      ) : (
                        <Badge variant="outline">Delivery</Badge>
                      )}
                      {o.order_type === "delivery" && o.customer_name
                        ? ` ${o.customer_name}`
                        : ""}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {o.item_count}
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={cn(
                          "border-transparent",
                          ORDER_STATUS_STYLE[o.status],
                        )}
                      >
                        {ORDER_STATUS_LABEL[o.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Badge
                        className={cn(
                          "border-transparent",
                          PAYMENT_STATUS_STYLE[o.payment_status],
                        )}
                      >
                        {PAYMENT_STATUS_LABEL[o.payment_status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {formatMoney(o.total, o.currency)}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {formatTime(o.created_at, branch.timezone)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              Page {page + 1}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 0}
                onClick={() => setPagination({ key: pageKey, page: page - 1 })}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!hasNext}
                onClick={() => setPagination({ key: pageKey, page: page + 1 })}
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}

      <OrderSheet
        orderId={selectedId}
        onOpenChange={(open) => !open && setSelectedId(null)}
      />
    </div>
  );
}
