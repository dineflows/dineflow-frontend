import type { AddOn, Variant } from "@/types/menu";

// ---- branch menu (what the POS sells) ----
export type BranchMenuItem = {
  id: string;
  name: string;
  description: string | null;
  price: string; // effective price at this branch
  prep_time_minutes: number;
  available: boolean;
  image_url?: string | null;
  variants: Variant[];
  add_ons: AddOn[];
};
export type BranchMenuCategory = {
  id: string;
  name: string;
  items: BranchMenuItem[];
};
export type BranchMenu = {
  branch_id: string;
  currency: string;
  categories: BranchMenuCategory[];
};

// ---- quote ----
export type QuoteLine = {
  menu_item_id: string;
  name: string;
  variant_id: string | null;
  variant_name: string | null;
  quantity: number;
  unit_price: string;
  line_total: string;
  add_ons: { id: string; name: string; price: string }[];
  notes: string;
};
export type Quote = {
  branch_id: string;
  currency: string;
  lines: QuoteLine[];
  subtotal: string;
  discount: string;
  tax_name: string | null;
  tax_rate_percent: string | null;
  tax_inclusive: boolean;
  tax: string;
  total: string;
};

// ---- orders ----
export type OrderStatus =
  "pending" | "confirmed" | "preparing" | "ready" | "completed" | "cancelled";
export type PaymentStatus = "unpaid" | "partial" | "paid" | "refunded";

export type OrderSummary = {
  id: string;
  order_number: string;
  order_type: "dine_in" | "delivery";
  status: OrderStatus;
  payment_status: PaymentStatus;
  table_id: string | null;
  table_number: string | null;
  customer_name: string | null;
  total: string;
  paid: string;
  currency: string;
  item_count: number;
  created_at: string;
};

export type OrderItem = {
  id: string;
  menu_item_id: string;
  round: number;
  name: string;
  variant_name: string | null;
  quantity: number;
  unit_price: string;
  line_total: string;
  notes: string | null;
  status: "active" | "voided";
  add_ons: { add_on_id: string; name: string; price: string }[];
};

export type OrderDetail = Omit<OrderSummary, "item_count"> & {
  branch_id: string;
  subtotal: string;
  discount: string;
  tax: string;
  balance: string;
  items: OrderItem[];
};

// ---- full order (detail endpoint) ----
export type OrderItemFull = OrderItem & { voided_reason: string | null };

export type OrderHistoryEntry = {
  from_status: OrderStatus | null;
  to_status: OrderStatus;
  changed_by: string | null;
  reason: string | null;
  created_at: string;
};

export type OrderTaxLine = {
  name: string;
  rate_percent: string;
  is_inclusive: boolean;
  amount: string;
};

export type OrderDetailFull = Omit<OrderDetail, "items"> & {
  items: OrderItemFull[];
  notes: string | null;
  customer_id: string | null;
  delivery_address: Record<string, string | null> | null;
  confirmed_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  cancel_reason: string | null;
  tax_lines: OrderTaxLine[];
  history: OrderHistoryEntry[];
};

// ---- payments and receipts ----
export type PaymentMethod = "cash" | "card" | "bank_transfer";

export type Payment = {
  id: string;
  method: PaymentMethod;
  amount: string;
  tendered: string | null;
  change: string;
  reference: string | null;
  refunded: string;
  created_by: string;
  created_at: string;
};

export type Refund = {
  id: string;
  payment_id: string;
  amount: string;
  reason: string;
  created_by: string;
  created_at: string;
};

export type PaymentList = { payments: Payment[]; refunds: Refund[] };

export type Receipt = {
  business_name: string;
  logo_url: string | null;
  address: string | null;
  phone: string | null;
  branch_name: string;
  timezone: string;
  header: string | null;
  footer: string | null;
  paper_width: 58 | 80;
  show_tax_breakdown: boolean;
  order: OrderDetailFull;
  payments: Payment[];
  refunds: Refund[];
  printed_at: string;
};
