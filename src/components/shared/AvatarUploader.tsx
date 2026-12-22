"use client";

import React, { useRef, useState } from "react";
import { IconCamera, IconTrash } from "@tabler/icons-react";
import { compressImageClientSide } from "@/lib/images";
import { Avatar, Button } from "@/components/ui/primitives";

interface AvatarUploaderProps {
  name: string;
  value?: string | null;
  onChange: (nextUrl: string) => void;
  label?: string;
  hint?: string;
  shape?: "circle" | "rounded";
  tint?: "powder" | "mint" | "blush" | "cream" | "green";
  disabled?: boolean;
}

export function AvatarUploader({
  name,
  value,
  onChange,
  label = "Photo",
  hint = "PNG, JPG, or WebP · compressed automatically",
  shape = "circle",
  tint = "powder",
  disabled = false,
}: AvatarUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file.");
      return;
    }
    setCompressing(true);
    try {
      const result = await compressImageClientSide(file);
      onChange(result.dataUrl);
    } catch {
      setError("Could not process that image. Please try another.");
    } finally {
      setCompressing(false);
    }
  };

  return (
    <div className="space-y-1.5">
      {label ? (
        <span className="block text-[14px] font-medium text-[var(--ink)]">{label}</span>
      ) : null}
      <div className="flex items-center gap-3.5">
        <button
          type="button"
          disabled={disabled || compressing}
          onClick={() => inputRef.current?.click()}
          className="relative shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--indigo)] rounded-full"
          aria-label={`Upload ${label.toLowerCase()}`}
        >
          <Avatar
            name={name || "T"}
            src={value || undefined}
            tint={tint}
            size="lg"
            className={shape === "rounded" ? "!rounded-2xl" : undefined}
          />
          <span className="absolute -bottom-0.5 -end-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[var(--surface)] bg-[var(--indigo)] text-white shadow-sm">
            <IconCamera size={12} stroke={2} />
          </span>
        </button>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={disabled || compressing}
              onClick={() => inputRef.current?.click()}
            >
              {compressing ? "Compressing…" : value ? "Change" : "Upload"}
            </Button>
            {value ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={disabled || compressing}
                onClick={() => onChange("")}
              >
                <IconTrash size={15} stroke={1.8} />
                Remove
              </Button>
            ) : null}
          </div>
          {hint ? <p className="text-[12px] text-[var(--ink-2)]">{hint}</p> : null}
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        onChange={handleFile}
      />
      {error ? (
        <p role="alert" className="text-[12px] text-[var(--danger)]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
