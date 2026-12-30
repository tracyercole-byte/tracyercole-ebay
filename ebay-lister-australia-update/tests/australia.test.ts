import { afterEach, expect, it, vi } from "vitest";
import { canonicalizeAspectKeys, matchAllowed } from "@/lib/ebay/aspects";
import { EBAY_CATEGORY_TREE_ID, EBAY_CURRENCY, EBAY_MARKETPLACE_ID } from "@/lib/ebay/config";
import { createPostingLocation } from "@/lib/ebay/publish";
import type { AspectMeta } from "@/lib/ebay/taxonomy";
afterEach(() => vi.unstubAllGlobals());
it("defaults to eBay Australia", () => {
  expect([EBAY_MARKETPLACE_ID, EBAY_CATEGORY_TREE_ID, EBAY_CURRENCY]).toEqual(["EBAY_AU", "15", "AUD"]);
});
it("maps American spellings onto eBay Australia's", () => {
  const meta = [{ name: "Colour", mode: "SELECTION_ONLY", values: ["Grey", "Multicolour"] }] as AspectMeta[];
  const aspects: Record<string, string[]> = { Color: ["Gray"] };
  canonicalizeAspectKeys(aspects, meta);
  expect(aspects).toEqual({ Colour: ["Grey"] });
  expect(matchAllowed("Multicolor", ["Multicolour"])).toBe("Multicolour");
});
it("creates an Australian posting location and reports eBay's refusal", async () => {
  const f = vi.fn(async (_url: any, _init?: any) => new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", f);
  await createPostingLocation("t", "7000");
  const [url, init] = f.mock.calls[0];
  expect(String(url)).toContain("/location/home-7000");
  expect(JSON.parse(init.body).location.address).toEqual({ postalCode: "7000", country: "AU" });
  expect(init.headers["Content-Language"]).toBe("en-AU");
  f.mockImplementation(async () => Response.json({ errors: [{ errorId: 1, message: "Nope" }] }, { status: 400 }));
  await expect(createPostingLocation("t", "7000")).rejects.toThrow("Nope");
});
