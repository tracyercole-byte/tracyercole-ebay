import { NextRequest, NextResponse } from "next/server";
import { guardApiRequest } from "@/lib/api-guard";
import { accessTokenFromCookie, EBAY_COOKIE } from "@/lib/ebay/session";
import { createPostingLocation } from "@/lib/ebay/publish";
import { withDeadline } from "@/lib/network";
import { AU_POSTCODE_RE } from "@/lib/region";
// eBay needs an "inventory location" before the API can publish, and offers no
// page to create one. Runs only when the seller presses the button.
export async function POST(req: NextRequest) {
  const denied = guardApiRequest(req);
  if (denied) return denied;
  return withDeadline(25_000, async () => {
    try {
      const body = await req.json().catch(() => ({}));
      const postcode = String(body?.postcode ?? "").trim();
      if (!AU_POSTCODE_RE.test(postcode))
        return NextResponse.json(
          { ok: false, error: "Enter a 4-digit Australian postcode." },
          { status: 400 },
        );
      const token = await accessTokenFromCookie(
        req.cookies.get(EBAY_COOKIE)?.value,
      );
      if (!token)
        return NextResponse.json(
          { ok: false, error: "Connect eBay first." },
          { status: 401 },
        );
      await createPostingLocation(token, postcode);
      return NextResponse.json({ ok: true });
    } catch (e) {
      return NextResponse.json(
        { ok: false, error: (e as Error).message },
        { status: 502 },
      );
    }
  });
}
