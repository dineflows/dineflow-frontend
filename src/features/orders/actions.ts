import type { OrderStatus, PaymentStatus } from "@/types/order";
import { isOpenStatus } from "./status";

export type OrderActionId =
  "confirm" | "preparing" | "ready" | "complete" | "cancel";

export type OrderAction = {
  id: OrderActionId;
  label: string;
  /** When set the button is shown but disabled, with this as the explanation. */
  disabledReason?: string;
};

type Can = (...codes: string[]) => boolean;
type Subject = {
  status: OrderStatus;
  payment_status: PaymentStatus;
  paid: string;
};

/**
 * The buttons an order offers to this user. The backend enforces the same rules;
 * this only decides what to show.
 */
export function orderActions(o: Subject, can: Can): OrderAction[] {
  const out: OrderAction[] = [];
  const moneyTaken = Number(o.paid) > 0;

  const addCancel = (permission: string) => {
    if (!can(permission)) return;
    out.push({
      id: "cancel",
      label: "Cancel order",
      disabledReason: moneyTaken ? "Refund the payments first" : undefined,
    });
  };

  switch (o.status) {
    case "pending":
      if (can("order.create"))
        out.push({ id: "confirm", label: "Send to kitchen" });
      addCancel("order.create"); // a held order can be cancelled by whoever created it
      break;
    case "confirmed":
      if (can("kitchen.update"))
        out.push({ id: "preparing", label: "Start preparing" });
      addCancel("order.cancel");
      break;
    case "preparing":
      if (can("kitchen.update")) out.push({ id: "ready", label: "Mark ready" });
      addCancel("order.cancel");
      break;
    case "ready":
      if (can("order.create")) {
        out.push({
          id: "complete",
          label: "Complete order",
          disabledReason:
            o.payment_status === "paid"
              ? undefined
              : "The order must be fully paid first",
        });
      }
      addCancel("order.cancel");
      break;
    default:
      break;
  }
  return out;
}

/** Items can be voided on open orders, but never the last one (cancel the order instead). */
export function canVoidItems(
  status: OrderStatus,
  activeItems: number,
  can: Can,
): boolean {
  return isOpenStatus(status) && activeItems > 1 && can("order.cancel");
}
