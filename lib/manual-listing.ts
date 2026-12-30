import type { ItemGroup } from "./types";

export const EBAY_SELL_URL = "https://www.ebay.com.au/sl/prelist/suggest";
export const EBAY_DRAFTS_URL = "https://www.ebay.com.au/sh/lst/drafts";

export interface CopyField {
  label: string;
  value: string;
}

const CONDITION_NAMES: Record<string, string> = {
  NEW: "New",
  NEW_OTHER: "New without tags / open box",
  NEW_WITH_DEFECTS: "New with defects",
  LIKE_NEW: "Like new",
  PRE_OWNED_EXCELLENT: "Pre-owned - Excellent",
  PRE_OWNED_FAIR: "Pre-owned - Fair",
  USED_VERY_GOOD: "Very good",
  USED_GOOD: "Good",
  USED_ACCEPTABLE: "Acceptable",
  FOR_PARTS_OR_NOT_WORKING: "For parts or not working",
};

function conditionName(g: ItemGroup): string {
  const value = g.listing?.ebay_condition;
  if (!value) return "";
  if (value === "USED_EXCELLENT") {
    // The same eBay value is "Good" for clothing and plain "Used" elsewhere.
    const label = g.preparation?.conditions.find(
      (c) => c.value === value,
    )?.label;
    return /good/i.test(label ?? "") ? "Pre-owned - Good" : "Used";
  }
  return CONDITION_NAMES[value] ?? value.replace(/_/g, " ").toLowerCase();
}

function categoryPath(g: ItemGroup): string {
  const id = g.listing?.category_id;
  const picked = g.preparation?.suggestions?.find((c) => c.id === id)?.path;
  if (picked) return picked;
  return g.preparation?.categoryId === id
    ? (g.preparation?.categoryName ?? "")
    : "";
}

/** Everything eBay's own listing form asks for, in the order it asks. */
export function manualListingFields(g: ItemGroup): {
  main: CopyField[];
  specifics: CopyField[];
} {
  const l = g.listing;
  if (!l) return { main: [], specifics: [] };
  const price = Number(l.suggested_price);
  const main = [
    { label: "Title", value: l.title.trim() },
    { label: "Category", value: categoryPath(g) },
    { label: "Condition", value: conditionName(g) },
    { label: "Condition notes", value: (l.condition_notes ?? "").trim() },
    { label: "Description", value: l.description.trim() },
    { label: "Price", value: price > 0 ? price.toFixed(2) : "" },
  ].filter((f) => f.value);
  const specifics = Object.entries(l.item_specifics ?? {})
    .filter(([k, v]) => !k.startsWith("---") && String(v ?? "").trim())
    .map(([label, v]) => ({ label, value: String(v).split(" | ").join(", ") }));
  return { main, specifics };
}

/** One block for eBay's description box: description, condition and details. */
export function manualDescriptionBlock(g: ItemGroup): string {
  const { main, specifics } = manualListingFields(g);
  const get = (label: string) =>
    main.find((f) => f.label === label)?.value ?? "";
  const description = get("Description");
  const notes = get("Condition notes");
  const condition = get("Condition");
  const parts = [description];
  const extraNotes = notes && !description.includes(notes) ? notes : "";
  if (condition || extraNotes)
    parts.push(
      `Condition: ${[condition, extraNotes].filter(Boolean).join(". ")}`,
    );
  if (specifics.length)
    parts.push(
      `Details:\n${specifics.map((f) => `• ${f.label}: ${f.value}`).join("\n")}`,
    );
  return parts.filter(Boolean).join("\n\n");
}
