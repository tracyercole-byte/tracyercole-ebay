import type { AccountOptions } from "./ebay/publish";
import type { ShippingSelection } from "./validation";
const keys = {
  fulfillmentPolicyId: "fulfillment",
  paymentPolicyId: "payment",
  returnPolicyId: "returns",
  locationKey: "locations",
} as const;
// Pre-select a policy only when the seller has exactly one, so the choice is
// never a guess. With several, the seller picks per item.
export function applyShippingDefaults(
  current: Partial<ShippingSelection>,
  options: AccountOptions,
): Partial<ShippingSelection> {
  const next = { ...current };
  for (const key of Object.keys(keys) as (keyof typeof keys)[]) {
    if (next[key]) continue;
    const rows = options[keys[key]];
    if (rows.length === 1) next[key] = rows[0].id;
  }
  return next;
}
