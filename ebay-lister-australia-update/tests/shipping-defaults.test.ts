import { expect, it } from "vitest";
import { applyShippingDefaults } from "@/lib/shipping-defaults";
import { shippingSchema } from "@/lib/validation";
const options = {
  fulfillment: [
    { id: "usual", name: "AusPost Parcel" },
  ],
  payment: [{ id: "payment", name: "Managed Payments" }],
  returns: [
    { id: "return", name: "Returns Accepted,Seller,30 Days,Money Back#1" },
  ],
  locations: [{ id: "origin", name: "Home · 7000 · AU" }],
};
it("preselects only when the account has a single policy, without overwriting overrides", () => {
  const defaults = applyShippingDefaults({}, options);
  expect(defaults).toEqual({
    fulfillmentPolicyId: "usual",
    paymentPolicyId: "payment",
    returnPolicyId: "return",
    locationKey: "origin",
  });
  expect(
    applyShippingDefaults({ fulfillmentPolicyId: "heavy" }, options)
      .fulfillmentPolicyId,
  ).toBe("heavy");
  expect(
    applyShippingDefaults({}, {
      ...options,
      fulfillment: [
        { id: "a", name: "Letter" },
        { id: "b", name: "Parcel" },
      ],
    }),
  ).not.toHaveProperty("fulfillmentPolicyId");
});
it("allows absent measurements and rejects partial or invalid provided measurements", () => {
  const defaults = applyShippingDefaults({}, options);
  expect(shippingSchema.safeParse(defaults).success).toBe(true);
  expect(shippingSchema.safeParse({ ...defaults, weightG: 0 }).success).toBe(
    false,
  );
  expect(shippingSchema.safeParse({ ...defaults, lengthCm: 10 }).success).toBe(
    false,
  );
  expect(shippingSchema.safeParse({ ...defaults, weightG: 8 }).success).toBe(
    true,
  );
});
