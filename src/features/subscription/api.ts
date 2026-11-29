import { apiFetch } from "@/lib/api-client";
import type { SubscriptionOverview } from "@/types/subscription";

export const subscriptionKeys = { overview: ["subscription"] as const };

export const getSubscription = () =>
  apiFetch<SubscriptionOverview>("/subscription");
