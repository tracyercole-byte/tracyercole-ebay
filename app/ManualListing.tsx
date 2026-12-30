"use client";

import { useState } from "react";
import { CopyButton } from "./CopyButton";
import {
  EBAY_DRAFTS_URL,
  EBAY_SELL_URL,
  manualListingFields,
  manualListingText,
} from "@/lib/manual-listing";
import type { ItemGroup, Photo } from "@/lib/types";

function photoFiles(group: ItemGroup, photos: Photo[]): File[] {
  return photos.map((p, i) => {
    const bytes = Uint8Array.from(atob(p.uploadData ?? p.data), (c) =>
      c.charCodeAt(0),
    );
    return new File([bytes], `${group.sku}-${i + 1}.jpg`, {
      type: "image/jpeg",
    });
  });
}

export function ManualListing({
  group,
  photoById,
  onGroupEdit,
}: {
  group: ItemGroup;
  photoById: (id: string) => Photo | undefined;
  onGroupEdit: (id: string, patch: Partial<ItemGroup>) => void;
}) {
  const [notice, setNotice] = useState("");
  const photos = group.photoIds
    .map(photoById)
    .filter((p): p is Photo => Boolean(p));
  const { main, specifics } = manualListingFields(group);

  async function savePhotos() {
    setNotice("");
    try {
      const files = photoFiles(group, photos);
      // Phones: the share sheet can save straight to the photo library.
      const phone = window.matchMedia("(pointer: coarse)").matches;
      if (phone && navigator.canShare?.({ files })) {
        await navigator.share({ files });
        return;
      }
      for (const file of files) {
        const url = URL.createObjectURL(file);
        const a = document.createElement("a");
        a.href = url;
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
        await new Promise((r) => setTimeout(r, 250));
      }
      setNotice(
        "Photos saved to your Downloads folder. If your browser asks, allow multiple downloads.",
      );
    } catch (e) {
      if ((e as Error).name !== "AbortError")
        setNotice("Could not save the photos. Please try again.");
    }
  }

  if (group.postStatus === "posted")
    return (
      <div className="manual-listing">
        <p className="post-result ok">✅ Saved on eBay</p>
        <div className="copy-row">
          <a
            className="btn-ghost"
            href={EBAY_DRAFTS_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open my eBay drafts ↗
          </a>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => onGroupEdit(group.id, { postStatus: "idle" })}
          >
            Undo
          </button>
        </div>
      </div>
    );

  const row = (f: { label: string; value: string }) => (
    <li key={f.label}>
      <span className="manual-label">{f.label}</span>
      <span className="manual-value">{f.value}</span>
      <CopyButton text={f.value} label={f.label} />
    </li>
  );
  return (
    <section className="manual-listing" aria-label="Save as a draft on eBay">
      <h4>Save as a draft on eBay</h4>
      <ol className="manual-steps">
        <li>
          <button
            type="button"
            className="btn-ghost"
            disabled={!photos.length}
            onClick={() => void savePhotos()}
          >
            ⬇️ Save {photos.length} photo{photos.length === 1 ? "" : "s"}
          </button>
          {notice && <p role="status">{notice}</p>}
        </li>
        <li>
          <CopyButton text={group.listing?.title ?? ""} label="title first" />{" "}
          <a
            className="btn-ghost"
            href={EBAY_SELL_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            Start a listing on eBay ↗
          </a>
        </li>
        <li>
          Add the photos, then copy each part below into eBay&rsquo;s form.
          Choose postage on eBay.
        </li>
        <li>
          On eBay, choose <strong>Save for later</strong> instead of listing it.
          It will be in your eBay drafts.
        </li>
        <li>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onGroupEdit(group.id, { postStatus: "posted" })}
          >
            ✅ I&rsquo;ve saved it on eBay
          </button>
        </li>
      </ol>
      <CopyButton text={manualListingText(group)} label="everything" />
      <ul className="manual-fields">{main.map(row)}</ul>
      {specifics.length > 0 && (
        <>
          <h5>Item specifics</h5>
          <ul className="manual-fields">{specifics.map(row)}</ul>
        </>
      )}
    </section>
  );
}
