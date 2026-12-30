import { APP_CONFIG } from "@/config/app";

export type NisabStandard = "silver" | "gold";
export type GoldPurity = "24K" | "22K" | "18K";

export const GOLD_PURITY_FACTORS: Record<GoldPurity, number> = {
  "24K": 1,
  "22K": 22 / 24,
  "18K": 18 / 24,
};

export interface ZakatLineItem {
  id: string;
  label: string;
  amount: string; // raw numeric or Indian-comma formatted string
}

export interface ZakatGoldItem {
  id: string;
  label: string;
  grams: string;
  purity: GoldPurity;
}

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

export interface ZakatDetailedInputs {
  cashItems: ZakatLineItem[];
  goldItems: ZakatGoldItem[];
  silverItems: ZakatLineItem[];
  investmentItems: ZakatLineItem[];
  businessItems: ZakatLineItem[];
  receivableItems: ZakatLineItem[];
  deductionItems: ZakatLineItem[];
  prevYearUnpaidZakatItems?: ZakatLineItem[];
  advanceZakatPaidItems?: ZakatLineItem[];
  nisabStandard: NisabStandard;
  gold24kRatePerGram: number;
  silverRatePerGram: number;
  heldForLunarYear: boolean;
}

export interface ZakatDetailedResult extends ZakatResult {
  cashTotal: number;
  goldGramsTotal: number;
  silverGramsTotal: number;
  investmentsTotal: number;
  businessTotal: number;
  receivablesTotal: number;
  debtsTotal: number;
  prevYearUnpaidZakatTotal: number;
  advanceZakatPaidTotal: number;
  finalZakatPayable: number;
}

export function safeNonNegative(n: number): number {
  if (!Number.isFinite(n) || n < 0) return 0;
  return n;
}

export function getGoldRateForPurity(gold24kRate: number, purity: GoldPurity): number {
  return Math.round(safeNonNegative(gold24kRate) * GOLD_PURITY_FACTORS[purity]);
}

export function parseIndianNumber(raw: string): number {
  const cleaned = raw.replace(/[^0-9.]/g, "");
  if (!cleaned) return 0;
  const parsed = Number.parseFloat(cleaned);
  return safeNonNegative(parsed);
}

/**
 * Formats a user-entered string using Indian numbering commas as they type
 * (e.g. "250000" -> "2,50,000", "12500000.5" -> "1,25,00,000.5").
 */
export function formatIndianNumberInput(raw: string): string {
  const stripped = raw.replace(/[^0-9.]/g, "");
  if (!stripped) return "";

  const dotIdx = stripped.indexOf(".");
  const intPartRaw = dotIdx >= 0 ? stripped.slice(0, dotIdx) : stripped;
  const decPartRaw = dotIdx >= 0 ? stripped.slice(dotIdx + 1).replace(/\./g, "").slice(0, 2) : null;

  const trimmedInt = intPartRaw.replace(/^0+(?=\d)/, "");
  const formattedInt = formatIndianInteger(trimmedInt);

  if (decPartRaw !== null) {
    return `${formattedInt || "0"}.${decPartRaw}`;
  }
  return formattedInt;
}

function formatIndianInteger(digits: string): string {
  if (!digits) return "";
  if (digits.length <= 3) return digits;
  const lastThree = digits.slice(-3);
  const rest = digits.slice(0, -3);
  const groupedRest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${groupedRest},${lastThree}`;
}

/**
 * Converts a positive number into concise, familiar Indian English words
 * (e.g. 250000 -> "2 lakh 50 thousand", 10500000 -> "1 crore 5 lakh").
 */
export function numberToIndianWords(input: number): string {
  const n = Math.floor(safeNonNegative(input));
  if (n <= 0) return "";

  const parts: string[] = [];
  let rem = n;

  const crores = Math.floor(rem / 10000000);
  if (crores > 0) {
    parts.push(`${crores} crore`);
    rem %= 10000000;
  }

  const lakhs = Math.floor(rem / 100000);
  if (lakhs > 0) {
    parts.push(`${lakhs} lakh`);
    rem %= 100000;
  }

  const thousands = Math.floor(rem / 1000);
  if (thousands > 0) {
    parts.push(`${thousands} thousand`);
    rem %= 1000;
  }

  if (rem > 0) {
    const hundreds = Math.floor(rem / 100);
    const tail = rem % 100;
    if (hundreds > 0 && parts.length === 0) {
      parts.push(`${hundreds} hundred`);
      if (tail > 0) parts.push(`${tail}`);
    } else {
      parts.push(`${rem}`);
    }
  }

  return parts.join(" ");
}

export function sumLineItems(items: ZakatLineItem[]): number {
  return items.reduce((acc, item) => acc + parseIndianNumber(item.amount), 0);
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

export function calculateZakatDetailed(input: ZakatDetailedInputs): ZakatDetailedResult {
  const gold24k = safeNonNegative(input.gold24kRatePerGram);
  const silverRate = safeNonNegative(input.silverRatePerGram);

  const cashTotal = sumLineItems(input.cashItems);
  const investmentsTotal = sumLineItems(input.investmentItems);
  const businessTotal = sumLineItems(input.businessItems);
  const receivablesTotal = sumLineItems(input.receivableItems);
  const debtsTotal = sumLineItems(input.deductionItems);
  const prevYearUnpaidZakatTotal = sumLineItems(input.prevYearUnpaidZakatItems ?? []);
  const advanceZakatPaidTotal = sumLineItems(input.advanceZakatPaidItems ?? []);
  const totalDeductions = debtsTotal + prevYearUnpaidZakatTotal;

  const goldGramsTotal = input.goldItems.reduce((acc, g) => acc + parseIndianNumber(g.grams), 0);
  const goldValue = input.goldItems.reduce((acc, g) => {
    const grams = parseIndianNumber(g.grams);
    const effRate = gold24k * GOLD_PURITY_FACTORS[g.purity];
    return acc + grams * effRate;
  }, 0);

  const silverGramsTotal = sumLineItems(input.silverItems);
  const silverValue = silverGramsTotal * silverRate;

  const totalAssets =
    cashTotal + goldValue + silverValue + investmentsTotal + businessTotal + receivablesTotal;
  const netWealth = Math.max(0, totalAssets - totalDeductions);

  const nisabGrams =
    input.nisabStandard === "gold"
      ? APP_CONFIG.zakat.goldNisabGrams
      : APP_CONFIG.zakat.silverNisabGrams;

  const nisabThreshold =
    input.nisabStandard === "gold" ? nisabGrams * gold24k : nisabGrams * silverRate;

  const isAboveNisab = nisabThreshold > 0 && netWealth >= nisabThreshold;
  const isZakatable = isAboveNisab && input.heldForLunarYear;
  const zakatDue = isZakatable ? Math.round(netWealth * APP_CONFIG.zakat.rate) : 0;
  const finalZakatPayable = Math.max(0, Math.round(zakatDue + prevYearUnpaidZakatTotal - advanceZakatPaidTotal));

  return {
    cashTotal: Math.round(cashTotal),
    goldGramsTotal: Math.round(goldGramsTotal * 100) / 100,
    silverGramsTotal: Math.round(silverGramsTotal * 100) / 100,
    investmentsTotal: Math.round(investmentsTotal),
    businessTotal: Math.round(businessTotal),
    receivablesTotal: Math.round(receivablesTotal),
    debtsTotal: Math.round(debtsTotal),
    prevYearUnpaidZakatTotal: Math.round(prevYearUnpaidZakatTotal),
    advanceZakatPaidTotal: Math.round(advanceZakatPaidTotal),
    finalZakatPayable,
    goldValue: Math.round(goldValue),
    silverValue: Math.round(silverValue),
    totalAssets: Math.round(totalAssets),
    totalDeductions: Math.round(totalDeductions),
    netWealth: Math.round(netWealth),
    nisabThreshold: Math.round(nisabThreshold),
    nisabGrams,
    isAboveNisab,
    isZakatable,
    zakatDue,
  };
}
