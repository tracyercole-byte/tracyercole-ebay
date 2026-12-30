// eBay Australia lets outside apps post only for Pro Basic sellers and above.
// This copy is set up for the Free selling plan: the app writes the listing and
// the seller saves it as a draft on eBay. To let the app post again after
// upgrading, set NEXT_PUBLIC_EBAY_AUTO_POST=true in Vercel and redeploy.
export const AUTO_POST = process.env.NEXT_PUBLIC_EBAY_AUTO_POST === "true";
