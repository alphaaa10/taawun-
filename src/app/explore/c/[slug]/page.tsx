"use client";

import React from "react";
import { useParams, useRouter } from "next/navigation";
import { useBusinessSearch, useCategories } from "@/hooks/use-queries";
import { useActiveLocation } from "@/store/ui-store";
import { TopBar } from "@/components/ui/navigation";
import { Skeleton } from "@/components/ui/primitives";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { BusinessCard } from "@/components/shared/BusinessCard";

export default function CategoryListingPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { lat, lng } = useActiveLocation();
  const { data: categories } = useCategories();

  const category = (categories ?? []).find((c) => c.slug === params.slug);
  const { data, isLoading, isError, refetch } = useBusinessSearch({
    categoryIds: category ? [category.id] : undefined,
    lat,
    lng,
    radiusKm: 20,
    sort: "nearest",
    limit: 30,
  });

  return (
    <div className="pb-24">
      <TopBar
        title={category?.name ?? "Category"}
        subtitle={category ? `${category.subcategories.slice(0, 3).join(", ")}` : undefined}
        backHref="/explore"
      />
      <div className="space-y-3 p-4">
        {isLoading || !categories ? (
          [1, 2, 3].map((n) => <Skeleton key={n} className="h-36 rounded-2xl" />)
        ) : isError ? (
          <ErrorState onRetry={() => refetch()} />
        ) : (data?.items.length ?? 0) === 0 ? (
          <EmptyState
            title="No one listed here yet. Know a good one? Add them."
            actionLabel="Add a business"
            onAction={() => router.push("/business/new")}
          />
        ) : (
          data!.items.map((biz) => (
            <BusinessCard key={biz.id} business={biz} category={category} />
          ))
        )}
      </div>
    </div>
  );
}
