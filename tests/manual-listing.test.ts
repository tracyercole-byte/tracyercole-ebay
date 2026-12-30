import { expect, it } from "vitest";
import { draftIssues } from "@/lib/client-review";
import { manualListingFields, manualDescriptionBlock } from "@/lib/manual-listing";
import type { ItemGroup } from "@/lib/types";

const group = {
  id: "1",
  sku: "K1-A",
  name: "Boots",
  photoIds: ["p"],
  status: "done",
  listing: {
    title: "Leather Boots AU 8",
    description: "Tan boots.",
    suggested_price: "45",
    category_id: "2",
    ebay_condition: "USED_EXCELLENT",
    item_specifics: { Brand: "Borelli", Colour: "Tan | Brown", Theme: "" },
  },
  preparation: {
    categoryId: "2",
    categoryName: "Category 2",
    suggestions: [{ id: "2", name: "Boots", path: "Women's Shoes > Boots" }],
    aspects: [],
    conditions: [{ value: "USED_EXCELLENT", label: "Pre-owned Good (3000)" }],
    expiresAt: 0,
    signature: "",
    issues: [],
  },
} as unknown as ItemGroup;

it("lists what eBay's form asks for, skipping blanks", () => {
  const { main, specifics } = manualListingFields(group);
  expect(Object.fromEntries(main.map((f) => [f.label, f.value]))).toEqual({
    Title: "Leather Boots AU 8",
    Category: "Women's Shoes > Boots",
    Condition: "Pre-owned - Good",
    Description: "Tan boots.",
    Price: "45.00",
  });
  expect(specifics).toEqual([
    { label: "Brand", value: "Borelli" },
    { label: "Colour", value: "Tan, Brown" },
  ]);
  expect(manualDescriptionBlock(group)).toBe(
    "Tan boots.\n\nCondition: Pre-owned - Good\n\nDetails:\n• Brand: Borelli\n• Colour: Tan, Brown",
  );
});
it("needs no eBay policies on Free selling", () => {
  expect(draftIssues(group)).toEqual([]);
});
