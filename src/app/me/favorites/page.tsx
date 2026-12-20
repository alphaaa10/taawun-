"use client";

import React, { useMemo } from "react";
import { useBusinessSearch, useCategories, useFavorites, useSession } from "@/hooks/use-queries";
import { useActiveLocation } from "@/store/ui-store";
import { TopBar } from "@/components/ui/navigation";
import { Skeleton } from "@/components/ui/primitives";
import { EmptyState } from "@/components/ui/feedback";
import { BusinessCard } from "@/components/shared/BusinessCard";

export default function FavoritesPage() {
  const { lat, lng } = useActiveLocation();
  const { data: session } = useSession();
  const { data: favIds, isLoading: favLoading } = useFavorites(session?.userId);
  const { data: bizResult, isLoading: bizLoading } = useBusinessSearch({ lat, lng, radiusKm: 50, limit: 100 });
  const { data: categories } = useCategories();

  const catMap = useMemo(() => new Map((categories ?? []).map((c) => [c.id, c])), [categories]);
  const saved = useMemo(
    () => (bizResult?.items ?? []).filter((b) => (favIds ?? []).includes(b.id)),
    [bizResult?.items, favIds],
  );

  return (
    <div className="pb-24">
      <TopBar title="Saved" backHref="/me" />
      <div className="space-y-3 p-4">
        {!session ? (
          <EmptyState title="Sign in to see your saved businesses." />
        ) : favLoading || bizLoading ? (
          <Skeleton className="h-32 rounded-2xl" />
        ) : saved.length === 0 ? (
          <EmptyState title="No saved businesses yet." description="Tap the heart icon on any listing to save it here." />
        ) : (
          saved.map((b) => (
            <BusinessCard key={b.id} business={b} category={catMap.get(b.categoryIds[0] ?? "")} />
          ))
        )}
      </div>
    </div>
  );
}
