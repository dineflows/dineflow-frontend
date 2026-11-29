"use client";

import {  useMemo, useReducer, useState } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCan } from "@/features/auth/can";
import { useBranch } from "@/features/branches/branch-context";
import { listTables, tableKeys } from "@/features/tables/api";
import { ApiError } from "@/lib/api-client";
import { errorMessage } from "@/lib/errors";
import { formatMoney } from "@/lib/money";
import { useDebounce } from "@/lib/use-debounce";
import type { BranchMenuItem, OrderSummary } from "@/types/order";
import {
  addOrderItems,
  confirmOrder,
  createOrder,
  getBranchMenu,
  getOrder,
  listOpenOrders,
  posKeys,
  quoteOrder,
} from "./api";
import { CartPanel } from "./cart-panel";
import {
  cartReducer,
  signature,
  toPayload,
  type CartLine,
  type NewLine,
} from "./cart";
import { LineOptionsDialog } from "./line-options-dialog";
import { MenuPanel } from "./menu-panel";
import { TablePicker } from "./table-picker";
import { useSubmitKey } from "./use-submit-key";

const REFRESH_MS = 15_000;

export function PosPage() {
  const { branch } = useBranch();
  const { can } = useCan();
  const queryClient = useQueryClient();
  const branchId = branch?.id ?? "";

  const [tableId, setTableId] = useState<string | null>(null);
const [lines, dispatch] = useReducer(cartReducer, [] as CartLine[]);
const [optionsItem, setOptionsItem] = useState<BranchMenuItem | null>(null);
const { keyFor, reset } = useSubmitKey();

const [activeBranchId, setActiveBranchId] = useState(branchId);

if (activeBranchId !== branchId) {
  setActiveBranchId(branchId);
  setTableId(null);
  dispatch({ type: "clear" });
  setOptionsItem(null);
  reset();
}

  const menu = useQuery({
    queryKey: posKeys.menu(branchId),
    queryFn: () => getBranchMenu(branchId),
    enabled: !!branchId,
  });
  const tables = useQuery({
    queryKey: tableKeys.all(branchId),
    queryFn: () => listTables(branchId),
    enabled: !!branchId,
    refetchInterval: REFRESH_MS,
  });
  const openOrders = useQuery({
    queryKey: posKeys.openOrders(branchId),
    queryFn: () => listOpenOrders(branchId),
    enabled: !!branchId,
    refetchInterval: REFRESH_MS,
  });

  const orderByTable = useMemo(() => {
    const map = new Map<string, OrderSummary>();
    for (const o of openOrders.data ?? [])
      if (o.table_id) map.set(o.table_id, o);
    return map;
  }, [openOrders.data]);

  const table = tables.data?.find((t) => t.id === tableId) ?? null;
  const openOrder = tableId ? (orderByTable.get(tableId) ?? null) : null;
  const orderDetail = useQuery({
    queryKey: posKeys.order(openOrder?.id ?? ""),
    queryFn: () => getOrder(openOrder!.id),
    enabled: !!openOrder,
  });

  // The server prices the cart. We only ask again once the waiter stops tapping.
  const debouncedLines = useDebounce(lines, 300);
  const quote = useQuery({
    queryKey: posKeys.quote(branchId, signature(debouncedLines)),
    queryFn: () => quoteOrder(branchId, toPayload(debouncedLines)),
    enabled: !!branchId && debouncedLines.length > 0,
    placeholderData: keepPreviousData,
    retry: false,
  });
  const quoteError =
    lines.length > 0 && quote.error instanceof ApiError
      ? quote.error.message
      : null;
  const updating =
    lines.length > 0 && (quote.isFetching || debouncedLines !== lines);

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: tableKeys.all(branchId) });
    queryClient.invalidateQueries({ queryKey: posKeys.openOrders(branchId) });
    if (openOrder)
      queryClient.invalidateQueries({ queryKey: posKeys.order(openOrder.id) });
  };

  const submit = useMutation({
    mutationFn: async ({ sendToKitchen }: { sendToKitchen: boolean }) => {
      const items = toPayload(lines);
      const target = openOrder
        ? `add:${openOrder.id}`
        : `new:${tableId}:${sendToKitchen}`;
      const key = keyFor(`${target}:${signature(lines)}`);
      if (openOrder) return addOrderItems(openOrder.id, items, key);
      return createOrder(
        {
          branch_id: branchId,
          order_type: "dine_in",
          table_id: tableId!,
          send_to_kitchen: sendToKitchen,
          items,
        },
        key,
      );
    },
    onSuccess: (order) => {
      toast.success(
        order.status === "pending"
          ? `Order ${order.order_number} is on hold`
          : `Order ${order.order_number} sent to the kitchen`,
      );
      dispatch({ type: "clear" });
      reset();
      refreshAll();
    },
    onError: (err) => {
      toast.error(errorMessage(err));
      if (err instanceof ApiError && err.status === 409) refreshAll(); // someone else changed the table
    },
  });

  const confirm = useMutation({
    mutationFn: (id: string) => confirmOrder(id),
    onSuccess: (order) => {
      toast.success(`Order ${order.order_number} sent to the kitchen`);
      refreshAll();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  function addLine(line: NewLine) {
    dispatch({ type: "add", line });
  }

  function pick(item: BranchMenuItem) {
    if (item.variants.length === 0 && item.add_ons.length === 0) {
      addLine({
        itemId: item.id,
        name: item.name,
        variantId: null,
        variantName: null,
        addOnIds: [],
        addOnNames: [],
        quantity: 1,
        notes: "",
      });
    } else {
      setOptionsItem(item);
    }
  }

  if (!can("order.create")) {
    return (
      <p className="text-sm text-muted-foreground">
        You do not have permission to take orders.
      </p>
    );
  }

  const canSubmit =
    lines.length > 0 &&
    !quoteError &&
    !!quote.data &&
    !updating &&
    !submit.isPending;
  const currency = menu.data?.currency;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">POS</h1>
          <p className="text-sm text-muted-foreground">
            {branch?.name ?? "Loading branch..."}
          </p>
        </div>
        {table && (
          <div className="flex items-center gap-3">
            <span className="text-lg font-semibold">
              Table {table.table_number}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setTableId(null);
                dispatch({ type: "clear" });
                reset();
              }}
            >
              Change table
            </Button>
          </div>
        )}
      </div>

      {!tableId || !table ? (
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground">
            Choose a table
          </h2>
          <TablePicker
            tables={tables.data ?? []}
            openOrders={orderByTable}
            loading={tables.isLoading || !branch}
            currency={currency}
            onSelect={setTableId}
          />
        </div>
      ) : menu.isLoading ? (
        <Skeleton className="h-64" />
      ) : menu.isError || !menu.data ? (
        <Button variant="outline" onClick={() => menu.refetch()}>
          Could not load the menu. Try again
        </Button>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
          <MenuPanel menu={menu.data} onPick={pick} />

          <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
            {openOrder && (
              <section className="space-y-2 rounded-lg border bg-muted/40 p-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-medium">
                    Order {openOrder.order_number}
                  </h2>
                  <Badge variant="secondary" className="capitalize">
                    {openOrder.status}
                  </Badge>
                </div>
                <ul className="space-y-0.5 text-sm">
                  {(orderDetail.data?.items ?? [])
                    .filter((i) => i.status === "active")
                    .map((i) => (
                      <li key={i.id} className="flex justify-between gap-2">
                        <span>
                          {i.quantity} × {i.name}
                          {i.variant_name ? ` (${i.variant_name})` : ""}
                        </span>
                        <span className="text-muted-foreground">
                          {formatMoney(i.line_total, currency)}
                        </span>
                      </li>
                    ))}
                </ul>
                <p className="flex justify-between text-sm font-medium">
                  <span>Total so far</span>
                  <span>{formatMoney(openOrder.total, currency)}</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  New items go to the kitchen as a new round.
                </p>
                {openOrder.status === "pending" && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={confirm.isPending}
                    onClick={() => confirm.mutate(openOrder.id)}
                  >
                    Send held order to kitchen
                  </Button>
                )}
              </section>
            )}

            <CartPanel
              lines={lines}
              quote={quote.data}
              quoteError={quoteError}
              updating={updating}
              currency={currency}
              onQty={(key, quantity) =>
                dispatch({ type: "setQty", key, quantity })
              }
              onRemove={(key) => dispatch({ type: "remove", key })}
              onClear={() => {
                dispatch({ type: "clear" });
                reset();
              }}
            >
              {submit.error instanceof ApiError && !quoteError && (
                <Alert variant="destructive">
                  <AlertDescription>{submit.error.message}</AlertDescription>
                </Alert>
              )}
              {openOrder ? (
                <Button
                  disabled={!canSubmit}
                  onClick={() => submit.mutate({ sendToKitchen: true })}
                >
                  {submit.isPending ? "Adding..." : "Add to order"}
                </Button>
              ) : (
                <>
                  <Button
                    disabled={!canSubmit}
                    onClick={() => submit.mutate({ sendToKitchen: true })}
                  >
                    {submit.isPending ? "Sending..." : "Send to kitchen"}
                  </Button>
                  <Button
                    variant="outline"
                    disabled={!canSubmit}
                    onClick={() => submit.mutate({ sendToKitchen: false })}
                  >
                    Hold order
                  </Button>
                </>
              )}
            </CartPanel>
          </aside>
        </div>
      )}

{optionsItem && (
  <LineOptionsDialog
    key={optionsItem.id}
    item={optionsItem}
    currency={currency}
    onOpenChange={(open) => !open && setOptionsItem(null)}
    onAdd={addLine}
  />
)}
    </div>
  );
}
