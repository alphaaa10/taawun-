import { NextResponse } from "next/server";

export const revalidate = 21600; // Cache server-side for 6 hours (free tier friendly)

const GRAMS_PER_TROY_OUNCE = 31.1034768;
// Effective India customs duty (10% BCD + 5% AIDC = 15%, effective May 2026)
const INDIA_IMPORT_DUTY_FACTOR = 1.15;

interface MetalRatesPayload {
  gold24kPerGramInr: number;
  silverPerGramInr: number;
  gold22kPerGramInr?: number;
  gold18kPerGramInr?: number;
  updatedAt: string;
  source: "ibja" | "spot_india_est";
}

function extractSpanNumber(html: string, id: string): number | null {
  const re = new RegExp(`id="${id}"[^>]*>\\s*([0-9,]+(?:\\.[0-9]+)?)`, "i");
  const match = re.exec(html);
  if (!match?.[1]) return null;
  const val = Number(match[1].replace(/,/g, ""));
  return Number.isFinite(val) && val > 0 ? val : null;
}

function isSaneRates(goldPerG: number, silverPerG: number): boolean {
  return goldPerG >= 3000 && goldPerG <= 50000 && silverPerG >= 30 && silverPerG <= 2000;
}

async function fetchIbjaIndiaRates(): Promise<MetalRatesPayload | null> {
  const res = await fetch("https://ibjarates.com/", {
    next: { revalidate: 21600 },
    signal: AbortSignal.timeout(7000),
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; TaawunApp/1.0)",
    },
  });
  if (!res.ok) return null;
  const html = await res.text();

  // IBJA publishes 24K (999), 22K (916), 18K (750) per 10g, and Silver 999 per 1kg.
  // Prefer PM rate when available, else AM rate, else comparison per-gram value.
  const gold999_10g =
    extractSpanNumber(html, "lblGold999_PM") ?? extractSpanNumber(html, "lblGold999_AM");
  const gold916_10g =
    extractSpanNumber(html, "lblGold916_PM") ?? extractSpanNumber(html, "lblGold916_AM");
  const gold750_10g =
    extractSpanNumber(html, "lblGold750_PM") ?? extractSpanNumber(html, "lblGold750_AM");
  const silver999_kg =
    extractSpanNumber(html, "lblSilver999_PM") ?? extractSpanNumber(html, "lblSilver999_AM");

  const gold24kPerGramInr =
    gold999_10g !== null
      ? Math.round(gold999_10g / 10)
      : extractSpanNumber(html, "GoldRatesCompare999");
  const silverPerGramInr =
    silver999_kg !== null ? Math.round((silver999_kg / 1000) * 100) / 100 : null;

  if (!gold24kPerGramInr || !silverPerGramInr) return null;
  if (!isSaneRates(gold24kPerGramInr, silverPerGramInr)) return null;

  return {
    gold24kPerGramInr,
    silverPerGramInr,
    gold22kPerGramInr: gold916_10g !== null ? Math.round(gold916_10g / 10) : undefined,
    gold18kPerGramInr: gold750_10g !== null ? Math.round(gold750_10g / 10) : undefined,
    updatedAt: new Date().toISOString(),
    source: "ibja",
  };
}

async function fetchDutyAdjustedSpotFallback(): Promise<MetalRatesPayload | null> {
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

  if (!xauRes.ok || !xagRes.ok || !fxRes.ok) return null;

  const [xau, xag, fx] = (await Promise.all([
    xauRes.json(),
    xagRes.json(),
    fxRes.json(),
  ])) as [
    { price?: number; updatedAt?: string },
    { price?: number },
    { rates?: { INR?: number } },
  ];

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
    return null;
  }

  const gold24kPerGramInr = Math.round(
    ((xauUsd * usdToInr) / GRAMS_PER_TROY_OUNCE) * INDIA_IMPORT_DUTY_FACTOR,
  );
  const silverPerGramInr =
    Math.round(
      ((xagUsd * usdToInr) / GRAMS_PER_TROY_OUNCE) * INDIA_IMPORT_DUTY_FACTOR * 100,
    ) / 100;

  if (!isSaneRates(gold24kPerGramInr, silverPerGramInr)) return null;

  return {
    gold24kPerGramInr,
    silverPerGramInr,
    updatedAt: xau.updatedAt ?? new Date().toISOString(),
    source: "spot_india_est",
  };
}

export async function GET() {
  try {
    const ibja = await fetchIbjaIndiaRates().catch(() => null);
    const payload = ibja ?? (await fetchDutyAdjustedSpotFallback());

    if (!payload) {
      return NextResponse.json(
        { error: "Live rate sources temporarily unavailable" },
        { status: 503 },
      );
    }

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=3600",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Could not fetch live metal rates" },
      { status: 503 },
    );
  }
}
