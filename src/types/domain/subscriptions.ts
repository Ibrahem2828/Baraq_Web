export interface SubscriptionPlan {
  id: number;
  code: string;
  name: string;
  description: string;
  price: string;
  currency: string;
  billing_interval: "free" | "monthly" | "yearly" | "lifetime" | "custom";
  features: Record<string, boolean>;
  limits: Record<string, number>;
  sort_order: number;
}

export type SubscriptionStatus =
  "active" | "trialing" | "expired" | "canceled" | "past_due" | "paused";

/** `UserSubscription` — always present (every user has a subscription row, `free` by default), never `null`. */
export interface UserSubscriptionRecord {
  id: number;
  user: number;
  user_email: string;
  user_full_name: string;
  plan: SubscriptionPlan;
  plan_name: string;
  plan_code: string;
  status: SubscriptionStatus;
  started_at: string;
  current_period_start: string;
  current_period_end: string | null;
  trial_ends_at: string | null;
  canceled_at: string | null;
  auto_renew: boolean;
  /** No real payment provider is integrated yet — always `"local"` today. See docs/API_CONTRACT_MAP.md. */
  provider: string;
  provider_subscription_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface SubscriptionUsage {
  id: number;
  period_start: string;
  period_end: string;
  sources_uploaded: number;
  collections_created: number;
  ai_requests_used: number;
  khota_requests: number;
  fahes_requests: number;
  rasheed_requests: number;
  kholasa_requests: number;
  sada_requests: number;
  storage_used_bytes: number;
}

export interface MySubscription {
  plan: SubscriptionPlan;
  subscription: UserSubscriptionRecord;
  /** Server-authoritative current entitlement; status alone may be stale after period end. */
  has_entitlement: boolean;
  usage: SubscriptionUsage;
  /** The plan's own figures. NOT what to display — see `effective_limits`. */
  limits: Record<string, number>;
  features: Record<string, boolean>;
  remaining: Record<string, number>;
  /**
   * Plan figures intersected with the platform ceiling, computed server-side
   * (`apps/subscriptions/services.effective_max_file_size_mb`). This is the
   * only limit a client may show or enforce: a plan can advertise more than
   * the platform accepts.
   */
  effective_limits: { max_file_size_mb: number };
}
