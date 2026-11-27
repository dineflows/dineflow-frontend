import type { PaymentMethod } from "@/types/order";

export type ReportOverview = {
  branch_id: string;
  currency: string;
  timezone: string;
  from: string;
  to: string;
  sales: {
    orders: number;
    subtotal: string;
    discount: string;
    tax: string;
    total: string;
    average_order: string;
  };
  cancelled: { orders: number; total: string };
  open_orders: number;
  payments: {
    collected: string;
    refunded: string;
    refund_count: number;
    by_method: { method: PaymentMethod; payments: number; amount: string }[];
  };
  by_type: {
    order_type: "dine_in" | "delivery";
    orders: number;
    total: string;
  }[];
  daily: {
    day: string;
    orders: number;
    subtotal: string;
    discount: string;
    tax: string;
    total: string;
  }[];
  hourly: { hour: number; orders: number; total: string }[];
  top_items: {
    menu_item_id: string;
    name: string;
    quantity: number;
    revenue: string;
  }[];
  staff: { user_id: string; name: string; orders: number; total: string }[];
  kitchen: {
    tickets: number;
    avg_seconds: number;
    late_tickets: number;
    late_percent: number;
  };
};
