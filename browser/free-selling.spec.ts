import { test, expect, Page } from "@playwright/test";
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1sAAAAASUVORK5CYII=",
  "base64",
);
async function setup(page: Page) {
  await page.route("**/api/ebay/status", (r) =>
    r.fulfill({ json: { connected: true } }),
  );
  await page.route("**/api/models", (r) =>
    r.fulfill({ json: { sortModels: [], analysisModels: [] } }),
  );
  await page.route("**/api/analyze", (r) =>
    r.fulfill({
      json: {
        ok: true,
        listing: {
          title: "Canon R5 Camera",
          description: "Visible scuff. Untested.",
          brand: "Canon",
          item_type: "Camera",
          condition: "GOOD",
          suggested_price: 200,
          item_specifics: { Brand: "Canon", Model: "R5" },
        },
        usage: [],
      },
    }),
  );
  await page.route("**/api/ebay/prepare", (r) => {
    const l = r.request().postDataJSON().listing;
    return r.fulfill({
      json: {
        ok: true,
        listing: { ...l, category_id: "625", ebay_condition: "" },
        preparation: {
          categoryId: "625",
          categoryName: "Cameras",
          aspects: [
            {
              name: "Brand",
              required: true,
              usage: "REQUIRED",
              mode: "FREE_TEXT",
              cardinality: "SINGLE",
              values: [],
            },
          ],
          conditions: [{ value: "USED_EXCELLENT", label: "Used" }],
          expiresAt: Date.now() + 3600000,
          signature: "test",
          issues: [],
        },
      },
    });
  });
  await page.route("**/api/ebay/comps", (r) =>
    r.fulfill({ json: { ok: false, error: "Research unavailable" } }),
  );
  await page.route("**/api/ebay/options", (r) =>
    r.fulfill({
      json: {
        ok: true,
        options: {
          fulfillment: [{ id: "ship", name: "My shipping" }],
          payment: [{ id: "pay", name: "My payment" }],
          returns: [{ id: "ret", name: "My returns" }],
          locations: [{ id: "home", name: "My real origin" }],
        },
      },
    }),
  );
  await page.goto("/");
  await expect(page.getByText("Restoring saved work…")).toBeHidden();
}
async function draft(page: Page) {
  await page.locator("input[type=file]").setInputFiles([
    { name: "front.png", mimeType: "image/png", buffer: png },
    { name: "label.png", mimeType: "image/png", buffer: png },
  ]);
  await expect(page.locator(".thumb")).toHaveCount(2);
  await page.getByRole("button", { name: "These photos are one item" }).click();
  await page.getByRole("button", { name: /Write.*listing/i }).click();
  await expect(
    page.getByText("Cameras", { exact: true }).first(),
  ).toBeVisible();
}

for (const width of [1280, 390])
  test(`free selling: copy a finished draft into eBay at ${width}px`, async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.setViewportSize({ width, height: 844 });
    const calls: string[] = [];
    page.on("request", (r) => calls.push(new URL(r.url()).pathname));
    await setup(page);
    await draft(page);
    await expect(page.getByText("Postage and returns")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Open eBay" })).toHaveCount(
      0,
    );
    await expect(page.getByText(/Post this to eBay|policies/i)).toHaveCount(0);
    await page
      .getByLabel("eBay condition", { exact: true })
      .selectOption("USED_EXCELLENT");
    await expect(page.locator(".badge")).toContainText("1 ready");
    await expect(
      page.getByRole("link", { name: "Open eBay ↗" }),
    ).toHaveAttribute("href", "https://www.ebay.com.au/sl/prelist/suggest");
    const clip = () => page.evaluate(() => navigator.clipboard.readText());
    const panel = page.getByRole("region", { name: "Copy to eBay" });
    await panel.getByRole("button", { name: "📋 Copy title" }).click();
    expect(await clip()).toBe("Canon R5 Camera");
    await panel.getByRole("button", { name: /whole description/ }).click();
    expect(await clip()).toBe(
      "Visible scuff. Untested.\n\nCondition: Used\n\nDetails:\n• Brand: Canon\n• Model: R5",
    );
    await panel.getByRole("button", { name: /Copy price/ }).click();
    expect(await clip()).toBe("200.00");
    const names: string[] = [];
    page.on("download", (d) => names.push(d.suggestedFilename()));
    await page.getByRole("button", { name: /Save 2 photos/ }).click();
    await expect.poll(() => names.length).toBe(2);
    expect(names[0]).toMatch(/-1\.jpg$/);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.locator(".manual-listing").screenshot({
      path: `test-results/free-${width}.png`,
    });
    await page.getByRole("button", { name: /Tick off this item/ }).click();
    await expect(page.locator(".badge")).toContainText("1 done");
    await expect(page.getByRole("status").first()).toContainText(
      "Saved on this device",
    );
    await page.reload();
    await expect(page.locator(".badge")).toContainText("1 done");
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.locator(".badge")).toContainText("0 done");
    expect(
      calls.filter((c) =>
        /options|publish|upload|location|next-sku|ebay\/status/.test(c),
      ),
    ).toEqual([]);
  });
