"use client";

import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import { Printer } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { billingKeys, getReceipt } from "./api";
import { ReceiptView } from "./receipt-view";

type Props = {
  orderId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function ReceiptDialog({ orderId, open, onOpenChange }: Props) {
  // Always fresh: a receipt must show what was really paid.
  const receipt = useQuery({
    queryKey: billingKeys.receipt(orderId),
    queryFn: () => getReceipt(orderId),
    enabled: open,
    staleTime: 0,
  });
  const paid = receipt.data?.order.payment_status === "paid";

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{paid ? "Receipt" : "Bill"}</DialogTitle>
            <DialogDescription>
              Preview. Press Print to send it to the printer.
            </DialogDescription>
          </DialogHeader>

          {receipt.isLoading ? (
            <Skeleton className="h-64" />
          ) : receipt.isError || !receipt.data ? (
            <Button variant="outline" onClick={() => receipt.refetch()}>
              Could not load the receipt. Try again
            </Button>
          ) : (
            <div className="flex justify-center overflow-x-auto rounded-md border bg-neutral-100 p-3">
              <ReceiptView receipt={receipt.data} />
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button disabled={!receipt.data} onClick={() => window.print()}>
              <Printer className="size-4" /> Print
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* The print copy lives directly in <body>; the print stylesheet hides everything else. */}
      {open &&
        receipt.data &&
        typeof document !== "undefined" &&
        createPortal(
          <div id="receipt-print" className="hidden print:block">
            <ReceiptView receipt={receipt.data} />
          </div>,
          document.body,
        )}
    </>
  );
}
