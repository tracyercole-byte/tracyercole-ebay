import { expect, it } from "vitest";
import { snapStandardSize, snapStandardSizes } from "@/lib/ebay/aspects";
import { validateAspects } from "@/lib/ebay/draft";
import type { AspectMeta } from "@/lib/ebay/taxonomy";

// eBay lists these as FREE_TEXT but rejects custom values at publish (25129).
const free = (name: string, values: string[], required = false): AspectMeta =>
  ({
    name,
    required,
    usage: required ? "REQUIRED" : "OPTIONAL",
    mode: "FREE_TEXT",
    cardinality: "SINGLE",
    values,
  }) as AspectMeta;
const UK = ["4", "4.5", "5", "5.5", "6", "6.5", "7", "7.5"];
const EU = ["37", "38", "39", "40"];

it("snaps printed size labels onto eBay's standard values", () => {
  expect(snapStandardSize("UK 7", UK, "UK")).toBe("7");
  expect(snapStandardSize("uk6.5", UK, "UK")).toBe("6.5");
  expect(snapStandardSize("6 1/2", UK, "UK")).toBe("6.5");
  expect(snapStandardSize("7.0", UK, "UK")).toBe("7");
  expect(snapStandardSize("Women's UK 5", UK, "UK")).toBe("5");
  expect(snapStandardSize("EU 38", EU, "EU")).toBe("38");
  expect(snapStandardSize("UK 12", UK, "UK")).toBeNull();
});

it("drops an optional size eBay won't accept, keeps a required one for review", () => {
  const meta = [free("UK Shoe Size", UK), free("US Shoe Size", ["8", "8.5"], true)];
  const aspects = { "UK Shoe Size": ["UK 12"], "US Shoe Size": ["8 M"] };
  expect(snapStandardSizes(aspects, meta)).toEqual(["UK Shoe Size"]);
  expect(aspects).toEqual({ "US Shoe Size": ["8 M"] });
  expect(validateAspects(aspects, meta)).toContain(
    "Choose an allowed value for US Shoe Size",
  );
});

it("rewrites a mappable size to the standard value", () => {
  const meta = [free("UK Shoe Size", UK)];
  const aspects = { "UK Shoe Size": ["UK 6.5"] };
  snapStandardSizes(aspects, meta);
  expect(aspects).toEqual({ "UK Shoe Size": ["6.5"] });
  expect(validateAspects(aspects, meta)).toEqual([]);
});

it("leaves size aspects without a value list alone", () => {
  const meta = [free("UK Shoe Size", [])];
  const aspects = { "UK Shoe Size": ["UK 6.5"] };
  expect(snapStandardSizes(aspects, meta)).toEqual([]);
  expect(validateAspects(aspects, meta)).toEqual([]);
});

// Apparel "Size" is locked the same way (25129: "…custom values for Size").
const LETTERS = ["XS", "S", "M", "L", "XL", "2XL"];
const NUMS = ["4", "6", "8", "10", "12"];

it("reduces a multi-system clothing size to eBay's single standard value", () => {
  expect(snapStandardSize("US M / UK M / EU M", LETTERS)).toBe("M");
  expect(snapStandardSize("US M", LETTERS)).toBe("M");
  expect(snapStandardSize("Medium", LETTERS)).toBe("M");
  expect(snapStandardSize("Women's XXL", LETTERS)).toBe("2XL");
  expect(snapStandardSize("M", ["Small", "Medium", "Large"])).toBe("Medium");
  expect(snapStandardSize("AU 12 / US 8 / EU 40", NUMS)).toBe("12");
  // Another system's number is never passed off as the AU size.
  expect(snapStandardSize("UK 12 / EU 40", NUMS)).toBeNull();
  expect(snapStandardSize("UK M / EU M", LETTERS)).toBe("M");
  expect(snapStandardSize("US 9 / UK 7 / EU 40", UK, "UK")).toBe("7");
});

it("treats plain Size as selection-only when eBay supplies a value list", () => {
  const meta = [free("Size", LETTERS, true)];
  const aspects = { Size: ["US M / UK M / EU M"] };
  expect(snapStandardSizes(aspects, meta)).toEqual([]);
  expect(aspects).toEqual({ Size: ["M"] });
  expect(validateAspects(aspects, meta)).toEqual([]);
  const odd = { Size: ["Fits like a 10"] };
  snapStandardSizes(odd, meta);
  expect(validateAspects(odd, meta)).toContain("Choose an allowed value for Size");
});

it("never lists a US numbered size as an Australian one", () => {
  for (const v of ["US 8", "US 8/10", "Women's US 8", "USA 8"])
    expect(snapStandardSize(v, NUMS)).toBeNull();
  for (const v of ["AU 12", "AUS 12", "NZ 12", "AU/NZ 12", "12", "12 / US 8"])
    expect(snapStandardSize(v, NUMS)).toBe("12");
  expect(snapStandardSize("12", ["AU 10", "AU 12"])).toBe("AU 12");
  expect(snapStandardSize("US 2XL", LETTERS)).toBe("2XL");
});
