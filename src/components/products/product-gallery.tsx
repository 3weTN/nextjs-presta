"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import type { ProductImage } from "@/lib/types";

interface ProductGalleryProps {
  name: string;
  coverImage?: string | null;
  images: ProductImage[];
}

type GalleryItem = {
  id: number;
  url: string;
};

export default function ProductGallery({ name, coverImage, images }: ProductGalleryProps) {
  const galleryItems = useMemo<GalleryItem[]>(() => {
    const rawItems: Array<GalleryItem | null> = [
      coverImage ? { id: 0, url: coverImage } : null,
      ...images.map((image) => ({ id: image.id, url: image.url })),
    ];

    const deduped: GalleryItem[] = [];
    const seen = new Set<string>();
    for (const item of rawItems) {
      if (!item || !item.url || seen.has(item.url)) {
        continue;
      }
      seen.add(item.url);
      deduped.push(item);
    }
    return deduped;
  }, [coverImage, images]);

  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (selectedIndex >= galleryItems.length) {
      setSelectedIndex(0);
    }
  }, [galleryItems.length, selectedIndex]);

  if (galleryItems.length === 0) {
    return (
      <div className="flex h-96 w-full items-center justify-center rounded-3xl border border-dashed border-zinc-200 bg-zinc-50 text-sm text-zinc-500">
        No image available
      </div>
    );
  }

  const selectedImage = galleryItems[selectedIndex];

  return (
    <div className="flex flex-col-reverse gap-4 md:flex-row md:items-start md:gap-6">
      <div className="mx-auto flex gap-3 overflow-x-auto md:mx-0 md:max-h-[420px] md:flex-col md:gap-4">
        {galleryItems.map((item, index) => {
          const isActive = index === selectedIndex;
          return (
            <button
              key={`${item.id}-${index}`}
              type="button"
              onClick={() => setSelectedIndex(index)}
              className={`relative flex-shrink-0 overflow-hidden rounded-xl border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 md:w-20 md:border-transparent ${
                isActive
                  ? "border-zinc-900 shadow-md"
                  : "border-transparent hover:border-zinc-300"
              }`}
              aria-label={`Show image ${index + 1}`}
              aria-pressed={isActive}
            >
              <div className="relative aspect-square h-20 w-20">
                <Image
                  src={item.url}
                  alt={`${name} thumbnail ${index + 1}`}
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              </div>
            </button>
          );
        })}
      </div>

      <div className="relative w-full overflow-hidden rounded-3xl border border-zinc-100 bg-zinc-50 shadow-sm md:flex-1">
        <div className="relative aspect-[3/4] w-full">
          <Image
            key={selectedImage.url}
            src={selectedImage.url}
            alt={name}
            fill
            sizes="(min-width: 1024px) 520px, 90vw"
            className="object-cover"
            priority
          />
        </div>
      </div>
    </div>
  );
}
