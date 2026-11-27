export type TicketStatus =
  "new" | "preparing" | "ready" | "served" | "cancelled";

export type TicketItem = {
  id: string;
  order_item_id: string;
  name: string;
  variant_name: string | null;
  quantity: number;
  notes: string | null;
  add_ons: string[];
  status: "active" | "voided";
};

export type Ticket = {
  id: string;
  order_id: string;
  order_number: string;
  order_type: "dine_in" | "delivery";
  table_number: string | null;
  customer_name: string | null;
  round: number;
  notes: string | null;
  status: TicketStatus;
  target_minutes: number;
  created_at: string;
  started_at: string | null;
  ready_at: string | null;
  served_at: string | null;
  items: TicketItem[];
};

export type TicketList = { server_time: string; tickets: Ticket[] };
