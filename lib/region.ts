// eBay Australia constants shared by the server and the browser.
export const EBAY_LOCALE = "en-AU";
export const EBAY_SITE_HOST = "www.ebay.com.au";
export const EBAY_COUNTRY = "AU";
export const AU_POSTCODE_RE = /^\d{4}$/;
export const itemUrl = (listingId: string) =>
  `https://${EBAY_SITE_HOST}/itm/${listingId}`;
