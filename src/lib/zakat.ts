import { APP_CONFIG } from "@/config/app";

export type NisabStandard = "silver" | "gold";

export interface ZakatInputs {
  cashAndBank: number;
  goldGrams: number;
  silverGrams: number;
  investments: number;
  businessInventory: number;
  moneyOwedToYou: number;
  shortTermDebts: number;
  nisabStandard: NisabStandard;
  goldPricePerGram: number;
  silverPricePerGram: number;
  heldForLunarYear: boolean;
}

export interface ZakatResult {
  goldValue: number;
  silverValue: number;
  totalAssets: number;
  totalDeductions: number;
  netWealth: number;
  nisabThreshold: number;
  nisabGrams: number;
  isAboveNisab: boolean;
  isZakatable: boolean;
  zakatDue: number;
}

export function safeNonNegative(n: number): number {
  if (!Number.isFinite(n) || n < 0) return 0;
  return n;
}

export function calculateZakat(input: ZakatInputs): ZakatResult {
  const cashAndBank = safeNonNegative(input.cashAndBank);
  const goldGrams = safeNonNegative(input.goldGrams);
  const silverGrams = safeNonNegative(input.silverGrams);
  const investments = safeNonNegative(input.investments);
  const businessInventory = safeNonNegative(input.businessInventory);
  const moneyOwedToYou = safeNonNegative(input.moneyOwedToYou);
  const shortTermDebts = safeNonNegative(input.shortTermDebts);
  const goldPricePerGram = safeNonNegative(input.goldPricePerGram);
  const silverPricePerGram = safeNonNegative(input.silverPricePerGram);

  const goldValue = goldGrams * goldPricePerGram;
  const silverValue = silverGrams * silverPricePerGram;
  const totalAssets =
    cashAndBank +
    goldValue +
    silverValue +
    investments +
    businessInventory +
    moneyOwedToYou;

  const netWealth = Math.max(0, totalAssets - shortTermDebts);

  const nisabGrams =
    input.nisabStandard === "gold"
      ? APP_CONFIG.zakat.goldNisabGrams
      : APP_CONFIG.zakat.silverNisabGrams;

  const nisabThreshold =
    input.nisabStandard === "gold"
      ? nisabGrams * goldPricePerGram
      : nisabGrams * silverPricePerGram;

  const isAboveNisab = nisabThreshold > 0 && netWealth >= nisabThreshold;
  const isZakatable = isAboveNisab && input.heldForLunarYear;
  const zakatDue = isZakatable ? Math.round(netWealth * APP_CONFIG.zakat.rate) : 0;

  return {
    goldValue: Math.round(goldValue),
    silverValue: Math.round(silverValue),
    totalAssets: Math.round(totalAssets),
    totalDeductions: Math.round(shortTermDebts),
    netWealth: Math.round(netWealth),
    nisabThreshold: Math.round(nisabThreshold),
    nisabGrams,
    isAboveNisab,
    isZakatable,
    zakatDue,
  };
}
