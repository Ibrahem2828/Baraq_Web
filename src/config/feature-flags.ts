/**
 * Client-side product flags for features that genuinely lack a backend
 * implementation.
 *
 * There is no flag for account deletion on purpose: the welcome token grant is per
 * account and deleting then re-registering would claim it again, so students cannot
 * delete their own account (the backend refuses DELETE /api/v1/users/me/). AI-character authorization is intentionally absent here:
 * Django's capabilities contract is its sole authority.
 */
export const featureFlags = {
  /** No payment-provider contract exists on the backend yet. */
  subscriptionsCheckout: false as const,
} satisfies Record<string, boolean>;

export type FeatureFlagKey = keyof typeof featureFlags;
