"use client";

import React from "react";
import Link from "next/link";
import type { BusinessWithDistance, Category } from "@/domain/types";
import { formatDistanceKm } from "@/lib/geo";
import { Avatar, Card } from "@/components/ui/primitives";
import {
  Badge,
  CallButton,
  Rating,
  VerifiedBadge,
  WhatsAppButton,
} from "@/components/ui/feedback";

export function BusinessCard({
  business,
  category,
  compact = false,
}: {
  business: BusinessWithDistance;
  category?: Category;
  compact?: boolean;
}) {
  return (
    <Card className="p-4 transition-colors duration-150 hover:border-[var(--border-strong)]">
      <Link href={`/business/${business.id}`} className="block">
        <div className="flex items-start gap-3">
          <Avatar
            name={business.name}
            src={business.logoUrl || business.photos[0]?.url}
            tint={category?.tint ?? "powder"}
            size="md"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h3 className="truncate text-[16px] font-semibold text-[var(--ink)]">
                {business.name}
              </h3>
              {business.verifiedAt ? (
                <VerifiedBadge kind="business" verifiedAt={business.verifiedAt} />
              ) : null}
            </div>

            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-[var(--ink-2)]">
              <span>{category?.name ?? "Local business"}</span>
              <span aria-hidden="true">·</span>
              <span>{formatDistanceKm(business.distanceKm)}</span>
              <span aria-hidden="true">·</span>
              <Rating value={business.avgRating} count={business.reviewCount} size={13} />
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <Badge
                variant={
                  business.closesSoon
                    ? "closes_soon"
                    : business.isOpenNow
                      ? "open"
                      : "closed"
                }
              >
                {business.statusLabel}
              </Badge>
              {business.isDemo ? <Badge variant="demo">Demo</Badge> : null}
            </div>
          </div>
        </div>
      </Link>

      {!compact && (business.showPhone || business.showWhatsapp) ? (
        <div className="mt-3 flex gap-2 border-t border-[var(--border)] pt-3">
          {business.showPhone ? (
            <CallButton phone={business.phone} variant="primary" className="flex-1" />
          ) : null}
          {business.showWhatsapp && business.whatsapp ? (
            <WhatsAppButton
              phone={business.whatsapp}
              message={`Assalamu alaikum, I found ${business.name} on Taawun.`}
              className="flex-1"
            />
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}
