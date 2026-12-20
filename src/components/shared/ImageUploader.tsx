"use client";

import React, { useRef, useState } from "react";
import { IconPhotoPlus, IconTrash } from "@tabler/icons-react";
import { compressImageClientSide } from "@/lib/images";
import { Button } from "@/components/ui/primitives";

export interface UploadedImageItem {
  id: string;
  url: string;
  alt: string;
  sort: number;
}

export function ImageUploader({
  images,
  onChange,
  maxCount = 3,
  label = "Add photos",
  hint = "Compressed on your device (~200 KB WebP, 1000 px max).",
}: {
  images: UploadedImageItem[];
  onChange: (next: UploadedImageItem[]) => void;
  maxCount?: number;
  label?: string;
  hint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);
    setBusy(true);
    try {
      const remaining = Math.max(0, maxCount - images.length);
      const picked = Array.from(files).slice(0, remaining);
      const added: UploadedImageItem[] = [];
      for (const file of picked) {
        if (!file.type.startsWith("image/")) continue;
        const result = await compressImageClientSide(file);
        added.push({
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          url: result.dataUrl,
          alt: file.name.replace(/\.[^.]+$/, "") || "Uploaded photo",
          sort: images.length + added.length,
        });
      }
      onChange([...images, ...added]);
    } catch {
      setError("Could not compress that image. Please try another photo.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[14px] font-medium text-[var(--ink)]">{label}</span>
        <span className="text-[12px] text-[var(--ink-2)]">
          {images.length}/{maxCount}
        </span>
      </div>
      <p className="text-[12px] text-[var(--ink-2)]">{hint}</p>

      <div className="grid grid-cols-3 gap-2.5">
        {images.map((img) => (
          <div
            key={img.id}
            className="relative aspect-[4/3] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--page)]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.url} alt={img.alt} className="h-full w-full object-cover" />
            <button
              type="button"
              aria-label="Remove photo"
              onClick={() => onChange(images.filter((i) => i.id !== img.id))}
              className="absolute end-1.5 top-1.5 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--ink)]/75 text-white cursor-pointer"
            >
              <IconTrash size={15} stroke={1.8} />
            </button>
          </div>
        ))}
        {images.length < maxCount ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--page)] text-[12px] font-medium text-[var(--ink-2)] hover:bg-[var(--grid)]/50 cursor-pointer"
          >
            <IconPhotoPlus size={20} stroke={1.7} />
            <span>{busy ? "Compressing…" : "Upload"}</span>
          </button>
        ) : null}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple={maxCount > 1}
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      {error ? (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-[var(--danger-bg)] px-3 py-2 text-[12px] text-[var(--danger)]">
          <span>{error}</span>
          <Button size="sm" variant="ghost" onClick={() => setError(null)}>
            Dismiss
          </Button>
        </div>
      ) : null}
    </div>
  );
}
