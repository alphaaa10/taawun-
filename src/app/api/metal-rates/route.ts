import { NextResponse } from "next/server";

export const revalidate = 21600; // Cache server-side for 6 hours (free tier friendly)

const GRAMS_PER_TROY_OUNCE = 31.1034768;

interface GoldApiResponse {
  price?: number;
  updatedAt?: string;
}

interface FxApiResponse {
  rates?: {
    INR?: number;
  };
}

export async function GET() {
  try {
    const [xauRes, xagRes, fxRes] = await Promise.all([
      fetch("https://api.gold-api.com/price/XAU", {
        next: { revalidate: 21600 },
        signal: AbortSignal.timeout(6000),
      }),
      fetch("https://api.gold-api.com/price/XAG", {
        next: { revalidate: 21600 },
        signal: AbortSignal.timeout(6000),
      }),
      fetch("https://open.er-api.com/v6/latest/USD", {
        next: { revalidate: 21600 },
        signal: AbortSignal.timeout(6000),
      }),
    ]);

    if (!xauRes.ok || !xagRes.ok || !fxRes.ok) {
      return NextResponse.json(
        { error: "Live rate source temporarily unavailable" },
        { status: 503 },
      );
    }

    const [xau, xag, fx] = (await Promise.all([
      xauRes.json(),
      xagRes.json(),
      fxRes.json(),
    ])) as [GoldApiResponse, GoldApiResponse, FxApiResponse];

    const xauUsd = Number(xau.price);
    const xagUsd = Number(xag.price);
    const usdToInr = Number(fx.rates?.INR);

    if (
      !Number.isFinite(xauUsd) ||
      !Number.isFinite(xagUsd) ||
      !Number.isFinite(usdToInr) ||
      xauUsd <= 0 ||
      xagUsd <= 0 ||
      usdToInr <= 0
    ) {
      return NextResponse.json(
        { error: "Invalid rate payload received" },
        { status: 503 },
      );
    }

    const gold24kPerGramInr = Math.round((xauUsd * usdToInr) / GRAMS_PER_TROY_OUNCE);
    const silverPerGramInr = Math.round(((xagUsd * usdToInr) / GRAMS_PER_TROY_OUNCE) * 100) / 100;

    return NextResponse.json(
      {
        gold24kPerGramInr,
        silverPerGramInr,
        usdToInr: Math.round(usdToInr * 100) / 100,
        updatedAt: xau.updatedAt ?? new Date().toISOString(),
        source: "live",
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=3600",
        },
      },
    );
  } catch {
    return NextResponse.json(
      { error: "Could not fetch live metal rates" },
      { status: 503 },
    );
  }
}
