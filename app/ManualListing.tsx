"use client";

import { useState } from "react";
import { CopyButton } from "./CopyButton";
import {
  EBAY_DRAFTS_URL,
  EBAY_SELL_URL,
  manualListingFields,
  manualDescriptionBlock,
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
        <p className="post-result ok">✅ Ticked off as done</p>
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

  const title = main.find((f) => f.label === "Title")?.value ?? "";
  const price = main.find((f) => f.label === "Price")?.value ?? "";
  const block = manualDescriptionBlock(group);
  const row = (f: { label: string; value: string }) => (
    <li key={f.label}>
      <span className="manual-label">{f.label}</span>
      <span className="manual-value">{f.value}</span>
      <CopyButton text={f.value} label={f.label} />
    </li>
  );
  return (
    <section className="manual-listing" aria-label="Copy to eBay">
      <h4>Copy to eBay</h4>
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
          <CopyButton text={title} label="title" />{" "}
          <a
            className="btn-ghost"
            href={EBAY_SELL_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open eBay ↗
          </a>
          <p>Paste the title on eBay, then add the photos.</p>
        </li>
        <li>
          <CopyButton text={block} label="whole description" />
          <p>Paste it into eBay&rsquo;s description box.</p>
        </li>
        {price && (
          <li>
            <CopyButton text={price} label={`price $${price}`} />
          </li>
        )}
        <li>
          Fill in anything else eBay asks for, choose postage, then save it as a
          draft or list it on eBay.
        </li>
      </ol>
      <h5>What &ldquo;whole description&rdquo; copies</h5>
      <p className="manual-preview">{block}</p>
      <p>Buyers will see all of this. To change it, edit the listing above.</p>
      <details>
        <summary>Copy one detail at a time</summary>
        <ul className="manual-fields">{[...main, ...specifics].map(row)}</ul>
      </details>
      <button
        type="button"
        className="btn-ghost"
        onClick={() => onGroupEdit(group.id, { postStatus: "posted" })}
      >
        ☑️ Tick off this item
      </button>
      <p>
        This only marks it as done here. It doesn&rsquo;t send anything to eBay.
      </p>
    </section>
  );
}
