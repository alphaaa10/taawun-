"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { IconAdjustmentsHorizontal, IconHistory, IconX } from "@tabler/icons-react";
import { APP_CONFIG } from "@/config/app";
import type { BusinessTag } from "@/domain/types";
import { useBusinessSearch, useCategories } from "@/hooks/use-queries";
import { useActiveLocation, useUiStore } from "@/store/ui-store";
import { SearchBar, TopBar } from "@/components/ui/navigation";
import { BottomSheet } from "@/components/ui/overlays";
import { Button, Chip, SegmentedControl, Skeleton, Switch } from "@/components/ui/primitives";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { BusinessCard } from "@/components/shared/BusinessCard";
import { SafeMapView } from "@/components/shared/LeafletMap";

const ALL_TAGS: BusinessTag[] = ["Muslim-owned", "Halal", "Home visit", "Free estimate"];

function ExploreSearchInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") ?? "";
  const initialCat = searchParams.get("cat") ?? "";

  const { lat, lng } = useActiveLocation();
  const recentSearches = useUiStore((s) => s.recentSearches);
  const addRecentSearch = useUiStore((s) => s.addRecentSearch);
  const clearRecentSearches = useUiStore((s) => s.clearRecentSearches);

  const [query, setQuery] = useState(initialQ);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQ);
  const [view, setView] = useState<"list" | "map">("list");

  // 250ms debounce so typing doesn't fire unnecessary RPC calls on every keystroke
  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQuery(query), 250);
    return () => window.clearTimeout(t);
  }, [query]);
  const [filterOpen, setFilterOpen] = useState(false);

  const [radiusKm, setRadiusKm] = useState<number>(10);
  const [openNow, setOpenNow] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [minRating, setMinRating] = useState<number>(0);
  const [selectedTags, setSelectedTags] = useState<BusinessTag[]>([]);
  const [selectedLangs, setSelectedLangs] = useState<string[]>([]);
  const [selectedCatId, setSelectedCatId] = useState<string>(initialCat);
  const [sort, setSort] = useState<"relevance" | "nearest" | "top_rated" | "newest">("relevance");
  const [selectedMapId, setSelectedMapId] = useState<string | undefined>();

  const { data: categories } = useCategories();
  const catMap = useMemo(
    () => new Map((categories ?? []).map((c) => [c.id, c])),
    [categories],
  );

  const activeFilterCount =
    (radiusKm !== 10 ? 1 : 0) +
    (openNow ? 1 : 0) +
    (verifiedOnly ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    selectedTags.length +
    selectedLangs.length +
    (selectedCatId ? 1 : 0);

  const { data, isLoading, isError, refetch } = useBusinessSearch({
    query: debouncedQuery,
    categoryIds: selectedCatId ? [selectedCatId] : undefined,
    lat,
    lng,
    radiusKm,
    openNow,
    verifiedOnly,
    minRating: minRating > 0 ? minRating : undefined,
    languages: selectedLangs.length > 0 ? selectedLangs : undefined,
    tags: selectedTags.length > 0 ? selectedTags : undefined,
    sort: debouncedQuery.trim() ? sort : sort === "relevance" ? "nearest" : sort,
    limit: 40,
  });

  const clearFilters = () => {
    setRadiusKm(10);
    setOpenNow(false);
    setVerifiedOnly(false);
    setMinRating(0);
    setSelectedTags([]);
    setSelectedLangs([]);
    setSelectedCatId("");
    setSort("nearest");
  };

  const selectedBiz = useMemo(
    () => (data?.items ?? []).find((b) => b.id === selectedMapId),
    [data?.items, selectedMapId],
  );

  return (
    <div className="pb-24">
      <TopBar title="Search directory" backHref="/explore" />

      <div className="space-y-4 p-4">
        <SearchBar
          value={query}
          onChange={setQuery}
          onSubmit={() => addRecentSearch(query)}
          autoFocus
          placeholder="Search plumber, nalsaaz, biryani…"
        />

        {/* Recent searches & suggestions when query is empty */}
        {!query.trim() && recentSearches.length > 0 ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-[var(--ink-2)]">Recent searches</span>
              <button
                type="button"
                onClick={clearRecentSearches}
                className="text-[12px] text-[var(--indigo)] cursor-pointer"
              >
                Clear
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {recentSearches.map((term) => (
                <Chip key={term} onClick={() => setQuery(term)}>
                  <IconHistory size={14} stroke={1.7} />
                  {term}
                </Chip>
              ))}
            </div>
          </div>
        ) : null}

        {/* List / Map toggle & Filter button */}
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <SegmentedControl<"list" | "map">
              options={[
                { value: "list", label: "List" },
                { value: "map", label: "Map" },
              ]}
              value={view}
              onChange={setView}
            />
          </div>
          <Button variant="secondary" onClick={() => setFilterOpen(true)} className="shrink-0">
            <IconAdjustmentsHorizontal size={18} stroke={1.8} />
            <span>Filters</span>
            {activeFilterCount > 0 ? (
              <span className="rounded-full bg-[var(--indigo)] px-1.5 text-[11px] text-white">
                {activeFilterCount}
              </span>
            ) : null}
          </Button>
        </div>

        {/* Active filter reset pill */}
        {activeFilterCount > 0 ? (
          <div className="flex items-center justify-between text-[13px]">
            <span className="text-[var(--ink-2)]">
              {data?.total ?? 0} result{(data?.total ?? 0) === 1 ? "" : "s"} within {radiusKm} km
            </span>
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 font-medium text-[var(--indigo)] cursor-pointer"
            >
              <IconX size={14} stroke={2} />
              Clear all
            </button>
          </div>
        ) : null}

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <Skeleton key={n} className="h-36 rounded-2xl" />
            ))}
          </div>
        ) : isError ? (
          <ErrorState onRetry={() => refetch()} />
        ) : (data?.items.length ?? 0) === 0 ? (
          <EmptyState
            title="No matches found"
            description="Try a wider radius (like 10 km) or clear a filter. Know a good local business?"
            actionLabel="Not listed? Add this business"
            onAction={() => router.push("/business/new")}
          />
        ) : view === "map" ? (
          <div className="space-y-3">
            <SafeMapView
              center={[lat, lng]}
              height={360}
              selectedId={selectedMapId}
              onSelect={(item) => setSelectedMapId(item.id)}
              markers={data!.items.map((b) => ({
                id: b.id,
                lat: b.lat,
                lng: b.lng,
                title: b.name,
                subtitle: b.locality,
              }))}
            />
            {selectedBiz ? (
              <BusinessCard
                business={selectedBiz}
                category={catMap.get(selectedBiz.categoryIds[0] ?? "")}
              />
            ) : (
              <p className="text-center text-[13px] text-[var(--ink-2)]">
                Tap any pin to preview the business card.
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {data!.items.map((biz) => (
              <BusinessCard
                key={biz.id}
                business={biz}
                category={catMap.get(biz.categoryIds[0] ?? "")}
              />
            ))}
            <div className="pt-2 text-center">
              <Link
                href="/business/new"
                className="text-[14px] font-medium text-[var(--indigo)]"
              >
                Not listed? Add this business
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Filter sheet */}
      <BottomSheet open={filterOpen} onClose={() => setFilterOpen(false)} title="Filters & sort">
        <div className="space-y-5">
          <div>
            <p className="mb-2 text-[14px] font-semibold text-[var(--ink)]">Distance</p>
            <div className="flex flex-wrap gap-2">
              {APP_CONFIG.distanceOptionsKm.map((km) => (
                <Chip key={km} selected={radiusKm === km} onClick={() => setRadiusKm(km)}>
                  Within {km} km
                </Chip>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[14px] font-semibold text-[var(--ink)]">Sort by</p>
            <div className="flex flex-wrap gap-2">
              {[
                { id: "nearest", label: "Nearest" },
                { id: "top_rated", label: "Top rated" },
                { id: "newest", label: "Newest" },
                { id: "relevance", label: "Best match" },
              ].map((s) => (
                <Chip
                  key={s.id}
                  selected={sort === s.id}
                  onClick={() => setSort(s.id as typeof sort)}
                >
                  {s.label}
                </Chip>
              ))}
            </div>
          </div>

          <div className="space-y-3 border-y border-[var(--border)] py-3">
            <Switch label="Open now" checked={openNow} onChange={setOpenNow} />
            <Switch label="Verified only" checked={verifiedOnly} onChange={setVerifiedOnly} />
            <Switch
              label="Rating 4.0 and above"
              checked={minRating >= 4}
              onChange={(v) => setMinRating(v ? 4 : 0)}
            />
          </div>

          <div>
            <p className="mb-2 text-[14px] font-semibold text-[var(--ink)]">Tags</p>
            <div className="flex flex-wrap gap-2">
              {ALL_TAGS.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <Chip
                    key={tag}
                    selected={active}
                    onClick={() =>
                      setSelectedTags((prev) =>
                        active ? prev.filter((t) => t !== tag) : [...prev, tag],
                      )
                    }
                  >
                    {tag}
                  </Chip>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[14px] font-semibold text-[var(--ink)]">Languages spoken</p>
            <div className="flex flex-wrap gap-2">
              {APP_CONFIG.spokenLanguages.map((lang) => {
                const active = selectedLangs.includes(lang);
                return (
                  <Chip
                    key={lang}
                    selected={active}
                    onClick={() =>
                      setSelectedLangs((prev) =>
                        active ? prev.filter((l) => l !== lang) : [...prev, lang],
                      )
                    }
                  >
                    {lang}
                  </Chip>
                );
              })}
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <Button variant="secondary" fullWidth onClick={clearFilters}>
              Clear all
            </Button>
            <Button fullWidth onClick={() => setFilterOpen(false)}>
              Show results
            </Button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}

export default function ExploreSearchPage() {
  return (
    <Suspense fallback={<div className="p-4"><Skeleton className="h-40 rounded-2xl" /></div>}>
      <ExploreSearchInner />
    </Suspense>
  );
}
