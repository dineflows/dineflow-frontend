export type PlanLimits = {
  branches: number | null;
  users: number | null;
  tables: number | null;
  menu_items: number | null;
  orders_per_month: number | null;
};

export type Plan = {
  code: string;
  name: string;
  description: string | null;
  price: string;
  currency: string;
  billing_interval: "month" | "year";
  limits: PlanLimits;
};

export type Usage = {
  branches: number;
  users: number;
  tables: number;
  menu_items: number;
  orders_this_month: number;
};

export type SubscriptionStatus =
  "default" | "trialing" | "active" | "past_due" | "cancelled";

export type SubscriptionOverview = {
  plan: Plan;
  status: SubscriptionStatus;
  current_period_end: string | null;
  usage: Usage;
  plans: Plan[];
};
