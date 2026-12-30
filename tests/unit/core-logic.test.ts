import { describe, expect, it } from "vitest";
import { getHijriDate, getNextPrayerState } from "@/lib/prayer";
import { computeQiblaBearing, getCardinalDirection } from "@/lib/qibla";
import {
  calculateZakat,
  calculateZakatDetailed,
  formatIndianNumberInput,
  getGoldRateForPurity,
  numberToIndianWords,
} from "@/lib/zakat";
import { createPresetHours, evaluateOpenNow } from "@/lib/hours";
import { searchAndRankBusinesses } from "@/lib/ranking";
import { createSeedState } from "@/data/mock/seed";

describe("Prayer times & Hijri date", () => {
  const lat = 19.3667; // Vasai West
  const lng = 72.8167;

  it("computes next prayer during the day", () => {
    const midDay = new Date("2026-04-08T08:00:00+05:30"); // Wednesday morning
    const state = getNextPrayerState(lat, lng, midDay, "Karachi", "Hanafi");
    expect(state.nextPrayer).toBe("dhuhr");
    expect(state.isTomorrowFajr).toBe(false);
    expect(state.progress).toBeGreaterThanOrEqual(0);
    expect(state.progress).toBeLessThanOrEqual(1);
  });

  it("switches to tomorrow's Fajr after Isha", () => {
    const lateNight = new Date("2026-04-08T23:30:00+05:30");
    const state = getNextPrayerState(lat, lng, lateNight, "Karachi", "Hanafi");
    expect(state.nextPrayer).toBe("fajr");
    expect(state.isTomorrowFajr).toBe(true);
  });

  it("labels Friday Dhuhr as Jumu’ah", () => {
    const fridayMorning = new Date("2026-04-10T09:00:00+05:30"); // Friday
    const state = getNextPrayerState(lat, lng, fridayMorning, "Karachi", "Hanafi");
    expect(state.today.isFriday).toBe(true);
    expect(state.nextPrayerLabel).toBe("Jumu’ah");
  });

  it("applies Hijri offset clamping between -2 and +2", () => {
    const base = new Date("2026-04-10T12:00:00+05:30");
    const d0 = getHijriDate(base, 0);
    const dPlus = getHijriDate(base, 2);
    const dClamped = getHijriDate(base, 5);
    expect(dPlus.formatted).toBe(dClamped.formatted);
    expect(d0.year).toBeGreaterThan(1440);
  });
});

describe("Qibla bearing", () => {
  it("computes accurate great-circle bearing from Vasai-Virar toward Makkah (~280° W)", () => {
    const bearing = computeQiblaBearing(19.3667, 72.8167);
    expect(bearing).toBeGreaterThan(275);
    expect(bearing).toBeLessThan(285);
    expect(getCardinalDirection(bearing)).toBe("W");
  });
});

describe("Zakat calculator", () => {
  const base = {
    cashAndBank: 0,
    goldGrams: 0,
    silverGrams: 0,
    investments: 0,
    businessInventory: 0,
    moneyOwedToYou: 0,
    shortTermDebts: 0,
    nisabStandard: "silver" as const,
    goldPricePerGram: 8000,
    silverPricePerGram: 100,
    heldForLunarYear: true,
  };

  it("returns 0 when net wealth is below silver nisab", () => {
    const res = calculateZakat({ ...base, cashAndBank: 50000 });
    expect(res.isAboveNisab).toBe(false);
    expect(res.zakatDue).toBe(0);
  });

  it("calculates 2.5% when above silver nisab and debts are deducted", () => {
    const res = calculateZakat({
      ...base,
      cashAndBank: 200000,
      shortTermDebts: 40000,
    });
    expect(res.netWealth).toBe(160000);
    expect(res.isZakatable).toBe(true);
    expect(res.zakatDue).toBe(4000);
  });

  it("returns 0 when hawl (full lunar year) is not met", () => {
    const res = calculateZakat({ ...base, cashAndBank: 500000, heldForLunarYear: false });
    expect(res.isAboveNisab).toBe(true);
    expect(res.isZakatable).toBe(false);
    expect(res.zakatDue).toBe(0);
  });

  it("supports gold nisab standard (87.48 g)", () => {
    const res = calculateZakat({
      ...base,
      nisabStandard: "gold",
      goldGrams: 100,
    });
    expect(res.nisabThreshold).toBe(Math.round(87.48 * 8000));
    expect(res.zakatDue).toBe(20000);
  });

  it("formats Indian commas and live words accurately", () => {
    expect(formatIndianNumberInput("250000")).toBe("2,50,000");
    expect(formatIndianNumberInput("12500000.5")).toBe("1,25,00,000.5");
    expect(numberToIndianWords(250000)).toBe("2 lakh 50 thousand");
    expect(numberToIndianWords(10500000)).toBe("1 crore 5 lakh");
    expect(numberToIndianWords(0)).toBe("");
  });

  it("scales gold purity rates and sums multi-row asset items", () => {
    expect(getGoldRateForPurity(10000, "24K")).toBe(10000);
    expect(getGoldRateForPurity(10000, "22K")).toBe(9167);
    expect(getGoldRateForPurity(10000, "18K")).toBe(7500);

    const res = calculateZakatDetailed({
      cashItems: [
        { id: "c1", label: "Bank", amount: "1,00,000" },
        { id: "c2", label: "Cash", amount: "20,000" },
      ],
      goldItems: [
        { id: "g1", label: "Bangles", grams: "10", purity: "22K" },
        { id: "g2", label: "Coin", grams: "10", purity: "24K" },
      ],
      silverItems: [{ id: "s1", label: "Coins", amount: "100" }],
      investmentItems: [{ id: "i1", label: "MF", amount: "50,000" }],
      businessItems: [{ id: "b1", label: "Stock", amount: "30,000" }],
      receivableItems: [{ id: "r1", label: "Due", amount: "10,000" }],
      deductionItems: [{ id: "d1", label: "Bill", amount: "10,000" }],
      prevYearUnpaidZakatItems: [{ id: "pd1", label: "Unpaid Zakat", amount: "3,000" }],
      advanceZakatPaidItems: [{ id: "ap1", label: "Advance paid", amount: "1,000" }],
      nisabStandard: "silver",
      gold24kRatePerGram: 10000,
      silverRatePerGram: 100,
      heldForLunarYear: true,
    });

    expect(res.cashTotal).toBe(120000);
    expect(res.goldValue).toBe(Math.round(10 * (10000 * (22 / 24)) + 10 * 10000));
    expect(res.silverValue).toBe(10000);
    expect(res.investmentsTotal).toBe(50000);
    expect(res.businessTotal).toBe(30000);
    expect(res.receivablesTotal).toBe(10000);
    expect(res.debtsTotal).toBe(10000);
    expect(res.prevYearUnpaidZakatTotal).toBe(3000);
    expect(res.advanceZakatPaidTotal).toBe(1000);
    expect(res.totalDeductions).toBe(13000);
    expect(res.isZakatable).toBe(true);
    expect(res.zakatDue).toBe(Math.round(res.netWealth * 0.025));
    expect(res.finalZakatPayable).toBe(Math.max(0, res.zakatDue + 3000 - 1000));
  });
});

describe("Open-now hours logic", () => {
  it("detects open, closes soon (<= 30 min), and closed day", () => {
    const hours = createPresetHours("mon_sat_9_8");
    const openAtNoon = new Date("2026-04-08T12:00:00+05:30"); // Wed
    expect(evaluateOpenNow(hours, openAtNoon).isOpen).toBe(true);

    const closingSoon = new Date("2026-04-08T19:45:00+05:30"); // Wed 15 mins before 20:00
    const cs = evaluateOpenNow(hours, closingSoon);
    expect(cs.isOpen).toBe(true);
    expect(cs.closesSoon).toBe(true);

    const sunday = new Date("2026-04-12T12:00:00+05:30"); // Sun closed
    expect(evaluateOpenNow(hours, sunday).isOpen).toBe(false);
  });

  it("handles overnight ranges across midnight", () => {
    const hours = createPresetHours("mon_sat_9_8");
    hours.days.fri = { closed: false, ranges: [{ open: "18:00", close: "02:00" }] };
    const earlySat = new Date("2026-04-11T01:15:00+05:30"); // Sat 01:15 AM carried over from Fri
    const res = evaluateOpenNow(hours, earlySat);
    expect(res.isOpen).toBe(true);
  });
});

describe("Search ranking & synonym matching", () => {
  it("matches Hindi/Urdu synonym 'nalsaaz' to plumbing services", () => {
    const seed = createSeedState();
    const res = searchAndRankBusinesses(seed.businesses, seed.categories, {
      query: "nalsaaz",
      lat: 19.3667,
      lng: 72.8167,
      radiusKm: 10,
    });
    expect(res.items.length).toBeGreaterThan(0);
    expect(res.items.some((b) => b.name.toLowerCase().includes("pipefix"))).toBe(true);
  });

  it("filters to verified-only and excludes non-live businesses", () => {
    const seed = createSeedState();
    const res = searchAndRankBusinesses(seed.businesses, seed.categories, {
      lat: 19.3667,
      lng: 72.8167,
      radiusKm: 50,
      verifiedOnly: true,
    });
    expect(res.items.length).toBeGreaterThan(0);
    expect(res.items.every((b) => b.status === "live" && Boolean(b.verifiedAt))).toBe(true);
  });
});
