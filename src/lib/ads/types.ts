/**
 * Ad placement positions used across the site. Kept in its own module so both
 * the provider (network-specific) and the AdSlot component (network-agnostic)
 * can share the type without a circular dependency.
 */
export type AdPlacement = "top" | "in-result" | "below-content" | "sidebar";
