"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { IconCategory, IconMapPin, IconPlus } from "@tabler/icons-react";
import { useBusinessSearch, useCategories } from "@/hooks/use-queries";
import { useActiveLocation } from "@/store/ui-store";
import { SearchBar } from "@/components/ui/navigation";
import { Button, Chip, Skeleton, Tile } from "@/components/ui/primitives";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { BusinessCard } from "@/components/shared/BusinessCard";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import { LocationSheet } from "@/components/shared/LocationSheet";

export default function ExplorePage() {
  const router = useRouter();
  const { locality, lat, lng } = useActiveLocation();
  const [locOpen, setLocOpen] = useState(false);
  const [openNow, setOpenNow] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sort, setSort] = useState<"nearest" | "top_rated">("nearest");

  const { data: categories, isLoading: catLoading } = useCategories();
  const {
    data: nearData,
    isLoading: nearLoading,
    isError: nearError,
    refetch: refetchNear,
  } = useBusinessSearch({
    lat,
    lng,
    radiusKm: 10,
    openNow,
    verifiedOnly,
    sort,
    limit: 12,
  });

  const { data: recentData } = useBusinessSearch({
    lat,
    lng,
    radiusKm: 15,
    sort: "newest",
    limit: 4,
  });

  const catMap = useMemo(
    () => new Map((categories ?? []).map((c) => [c.id, c])),
    [categories],
  );

  return (
    <div className="space-y-5 px-4 pb-24 pt-5 pt-safe">
      <header className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[var(--ink)]">
            Explore
          </h1>
          <button
            type="button"
            onClick={() => setLocOpen(true)}
            className="mt-0.5 inline-flex items-center gap-1 text-[13px] font-medium text-[var(--indigo)] cursor-pointer"
          >
            <IconMapPin size={14} stroke={1.9} />
            <span>{locality.name} ▾</span>
          </button>
        </div>
        <Link href="/business/new">
          <Button size="sm">
            <IconPlus size={16} stroke={2} />
            List yours
          </Button>
        </Link>
      </header>

      <SearchBar
        readOnly
        placeholder="Search plumber, tutor, biryani…"
        onTap={() => router.push("/explore/search")}
      />

      {/* Category grid (8 tiles + All) */}
      <section aria-labelledby="cat-heading" className="space-y-2.5">
        <h2 id="cat-heading" className="text-[16px] font-semibold text-[var(--ink)]">
          Categories
        </h2>
        {catLoading ? (
          <div className="grid grid-cols-3 gap-2.5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <Skeleton key={n} className="h-20 rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2.5">
            {(categories ?? []).map((cat) => (
              <Link
                key={cat.id}
                href={`/explore/c/${cat.slug}`}
                className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 text-center transition-transform duration-150 active:scale-[0.98]"
              >
                <Tile tint={cat.tint} className="h-10 w-10">
                  <CategoryIcon name={cat.icon} size={20} />
                </Tile>
                <span className="text-[12px] font-medium leading-tight text-[var(--ink)]">
                  {cat.name}
                </span>
              </Link>
            ))}
            <Link
              href="/explore/search"
              className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 text-center transition-transform duration-150 active:scale-[0.98]"
            >
              <Tile tint="powder" className="h-10 w-10">
                <IconCategory size={20} stroke={1.7} />
              </Tile>
              <span className="text-[12px] font-medium text-[var(--ink)]">All</span>
            </Link>
          </div>
        )}
      </section>

      {/* Quick filter chips */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
        <Chip selected={openNow} onClick={() => setOpenNow((v) => !v)}>
          Open now
        </Chip>
        <Chip selected={verifiedOnly} onClick={() => setVerifiedOnly((v) => !v)}>
          Verified
        </Chip>
        <Chip
          selected={sort === "nearest"}
          onClick={() => setSort((s) => (s === "nearest" ? "top_rated" : "nearest"))}
        >
          {sort === "nearest" ? "Nearest" : "Top rated"}
        </Chip>
      </div>

      {/* Near you */}
      <section className="space-y-3" aria-labelledby="near-list-heading">
        <div className="flex items-center justify-between">
          <h2 id="near-list-heading" className="text-[18px] font-semibold text-[var(--ink)]">
            Near you
          </h2>
          <Link href="/explore/search" className="text-[14px] font-medium text-[var(--indigo)]">
            See map
          </Link>
        </div>

        {nearLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <Skeleton key={n} className="h-36 rounded-2xl" />
            ))}
          </div>
        ) : nearError ? (
          <ErrorState onRetry={() => refetchNear()} />
        ) : (nearData?.items.length ?? 0) === 0 ? (
          <EmptyState
            title="No one listed here yet. Know a good one? Add them."
            actionLabel="Add a business"
            onAction={() => router.push("/business/new")}
          />
        ) : (
          <div className="space-y-3">
            {nearData!.items.map((biz) => (
              <BusinessCard
                key={biz.id}
                business={biz}
                category={catMap.get(biz.categoryIds[0] ?? "")}
              />
            ))}
          </div>
        )}
      </section>

      {/* Recently added */}
      {(recentData?.items.length ?? 0) > 0 ? (
        <section className="space-y-3" aria-labelledby="recent-heading">
          <h2 id="recent-heading" className="text-[18px] font-semibold text-[var(--ink)]">
            Recently added
          </h2>
          <div className="space-y-3">
            {recentData!.items.map((biz) => (
              <BusinessCard
                key={biz.id}
                business={biz}
                category={catMap.get(biz.categoryIds[0] ?? "")}
                compact
              />
            ))}
          </div>
        </section>
      ) : null}

      <LocationSheet open={locOpen} onClose={() => setLocOpen(false)} />
    </div>
  );
}
