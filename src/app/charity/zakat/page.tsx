"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  IconArchive,
  IconChevronDown,
  IconChevronUp,
  IconDownload,
  IconPlus,
  IconPrinter,
  IconRefresh,
  IconRotate,
  IconTrash,
} from "@tabler/icons-react";
import { APP_CONFIG } from "@/config/app";
import {
  calculateZakatDetailed,
  formatIndianNumberInput,
  getGoldRateForPurity,
  numberToIndianWords,
  parseIndianNumber,
  type GoldPurity,
  type NisabStandard,
  type ZakatGoldItem,
  type ZakatLineItem,
} from "@/lib/zakat";
import { downloadZakatSummaryPng } from "@/lib/zakat-export";
import { formatInr } from "@/lib/format";
import { useUiStore } from "@/store/ui-store";
import { TopBar } from "@/components/ui/navigation";
import { Button, Card, SegmentedControl, Switch } from "@/components/ui/primitives";
import { Badge } from "@/components/ui/feedback";

const ARCHIVE_KEY = "taawun_zakat_archive_v1";
const RATES_CACHE_KEY = "taawun_metal_rates_v1";
const DRAFT_KEY = "taawun_zakat_draft_v1";

interface CachedRates {
  gold24kPerGramInr: number;
  silverPerGramInr: number;
  updatedAt: string;
  source: "ibja" | "spot_india_est" | "live" | "default";
}

interface ZakatDraftState {
  cashItems: ZakatLineItem[];
  goldItems: ZakatGoldItem[];
  silverItems: ZakatLineItem[];
  investmentItems: ZakatLineItem[];
  businessItems: ZakatLineItem[];
  receivableItems: ZakatLineItem[];
  deductionItems: ZakatLineItem[];
  prevYearUnpaidZakatItems: ZakatLineItem[];
  advanceZakatPaidItems: ZakatLineItem[];
  nisabStandard: NisabStandard;
  goldRateInput: string;
  silverRateInput: string;
  heldForLunarYear: boolean;
}

interface SavedZakatYear {
  id: string;
  label: string;
  savedAt: string;
  zakatDue: number;
  netWealth: number;
  nisabStandard: NisabStandard;
  state: ZakatDraftState;
}

function makeEmptyLine(id: string): ZakatLineItem {
  return { id, label: "", amount: "" };
}

function makeEmptyGold(id: string): ZakatGoldItem {
  return { id, label: "", grams: "", purity: "22K" };
}

function createInitialDraft(): ZakatDraftState {
  return {
    cashItems: [makeEmptyLine("cash-1")],
    goldItems: [makeEmptyGold("gold-1")],
    silverItems: [makeEmptyLine("silver-1")],
    investmentItems: [makeEmptyLine("inv-1")],
    businessItems: [makeEmptyLine("biz-1")],
    receivableItems: [makeEmptyLine("rec-1")],
    deductionItems: [makeEmptyLine("ded-1")],
    prevYearUnpaidZakatItems: [makeEmptyLine("pyzu-1")],
    advanceZakatPaidItems: [makeEmptyLine("advz-1")],
    nisabStandard: "silver",
    goldRateInput: formatIndianNumberInput(String(APP_CONFIG.zakat.placeholderGoldPricePerGramInr)),
    silverRateInput: formatIndianNumberInput(String(APP_CONFIG.zakat.placeholderSilverPricePerGramInr)),
    heldForLunarYear: true,
  };
}

function formatRateDate(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export default function ZakatCalculatorPage() {
  const pushToast = useUiStore((s) => s.pushToast);
  const idCounter = useRef(100);
  const nextId = useCallback((prefix: string) => {
    idCounter.current += 1;
    return `${prefix}-${idCounter.current}`;
  }, []);

  const [draft, setDraft] = useState<ZakatDraftState>(() => createInitialDraft());
  const [ratesMeta, setRatesMeta] = useState<{
    updatedAt?: string;
    source: "ibja" | "spot_india_est" | "cached" | "default";
  }>({
    source: "default",
  });
  const [fetchingRates, setFetchingRates] = useState(false);
  const [breakdownOpen, setBreakdownOpen] = useState(false);
  const [pillOpen, setPillOpen] = useState(false);
  const [isPillDetached, setIsPillDetached] = useState(false);
  const heroRef = useRef<HTMLElement | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [nisabOpen, setNisabOpen] = useState(true);
  const [additionsOpen, setAdditionsOpen] = useState(true);
  const [deductionsOpen, setDeductionsOpen] = useState(true);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiveLabel, setArchiveLabel] = useState(() => `${new Date().getFullYear()}`);
  const [savedYears, setSavedYears] = useState<SavedZakatYear[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const fetchLiveRates = useCallback(
    async (silent = false) => {
      setFetchingRates(true);
      try {
        const res = await fetch("/api/metal-rates");
        if (!res.ok) throw new Error("unavailable");
        const data = (await res.json()) as {
          gold24kPerGramInr?: number;
          silverPerGramInr?: number;
          updatedAt?: string;
          source?: "ibja" | "spot_india_est";
        };
        if (data.gold24kPerGramInr && data.silverPerGramInr) {
          const resolvedSource = data.source === "ibja" ? "ibja" : "spot_india_est";
          const cached: CachedRates = {
            gold24kPerGramInr: data.gold24kPerGramInr,
            silverPerGramInr: data.silverPerGramInr,
            updatedAt: data.updatedAt ?? new Date().toISOString(),
            source: resolvedSource,
          };
          try {
            window.localStorage.setItem(RATES_CACHE_KEY, JSON.stringify(cached));
          } catch {
            // ignore storage errors
          }
          setDraft((prev) => ({
            ...prev,
            goldRateInput: formatIndianNumberInput(String(cached.gold24kPerGramInr)),
            silverRateInput: formatIndianNumberInput(String(cached.silverPerGramInr)),
          }));
          setRatesMeta({ updatedAt: cached.updatedAt, source: resolvedSource });
          if (!silent) pushToast("Indian gold & silver rates updated", "success");
        }
      } catch {
        if (!silent) pushToast("Could not fetch live rates. You can edit them manually.", "info");
      } finally {
        setFetchingRates(false);
      }
    },
    [pushToast],
  );

  // Hydrate saved draft, archived years, and cached rates once on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      let hasDraft = false;
      try {
        const rawDraft = window.localStorage.getItem(DRAFT_KEY);
        if (rawDraft) {
          const parsed = JSON.parse(rawDraft) as Partial<ZakatDraftState>;
          setDraft((prev) => ({
            ...prev,
            ...parsed,
            prevYearUnpaidZakatItems:
              Array.isArray(parsed.prevYearUnpaidZakatItems) && parsed.prevYearUnpaidZakatItems.length > 0
                ? parsed.prevYearUnpaidZakatItems
                : prev.prevYearUnpaidZakatItems,
            advanceZakatPaidItems:
              Array.isArray(parsed.advanceZakatPaidItems) && parsed.advanceZakatPaidItems.length > 0
                ? parsed.advanceZakatPaidItems
                : prev.advanceZakatPaidItems,
          }));
          hasDraft = true;
        }
      } catch {
        // ignore corrupted draft
      }

      try {
        const rawArchive = window.localStorage.getItem(ARCHIVE_KEY);
        if (rawArchive) {
          const parsed = JSON.parse(rawArchive) as SavedZakatYear[];
          if (Array.isArray(parsed)) setSavedYears(parsed);
        }
      } catch {
        // ignore corrupted archive
      }

      try {
        const rawRates = window.localStorage.getItem(RATES_CACHE_KEY);
        if (rawRates) {
          const cached = JSON.parse(rawRates) as CachedRates;
          if (cached.gold24kPerGramInr && cached.silverPerGramInr) {
            setRatesMeta({ updatedAt: cached.updatedAt, source: "cached" });
            if (!hasDraft) {
              setDraft((prev) => ({
                ...prev,
                goldRateInput: formatIndianNumberInput(String(cached.gold24kPerGramInr)),
                silverRateInput: formatIndianNumberInput(String(cached.silverPerGramInr)),
              }));
            }
          }
        }
      } catch {
        // ignore
      }

      setHydrated(true);
      fetchLiveRates(true);
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchLiveRates]);

  // Auto-save working draft locally on device
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // ignore storage errors
    }
  }, [draft, hydrated]);

  // Smoothly detach compact pill once main summary card scrolls out of view
  useEffect(() => {
    const el = heroRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const detached = !entry.isIntersecting;
        setIsPillDetached(detached);
        if (!detached) setPillOpen(false);
      },
      { threshold: 0.15, rootMargin: "-56px 0px 0px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const gold24kRate = parseIndianNumber(draft.goldRateInput);
  const silverRate = parseIndianNumber(draft.silverRateInput);

  const result = useMemo(
    () =>
      calculateZakatDetailed({
        cashItems: draft.cashItems,
        goldItems: draft.goldItems,
        silverItems: draft.silverItems,
        investmentItems: draft.investmentItems,
        businessItems: draft.businessItems,
        receivableItems: draft.receivableItems,
        deductionItems: draft.deductionItems,
        prevYearUnpaidZakatItems: draft.prevYearUnpaidZakatItems,
        advanceZakatPaidItems: draft.advanceZakatPaidItems,
        nisabStandard: draft.nisabStandard,
        gold24kRatePerGram: gold24kRate,
        silverRatePerGram: silverRate,
        heldForLunarYear: draft.heldForLunarYear,
      }),
    [draft, gold24kRate, silverRate],
  );

  type AmountSectionKey =
    | "cashItems"
    | "silverItems"
    | "investmentItems"
    | "businessItems"
    | "receivableItems"
    | "deductionItems"
    | "prevYearUnpaidZakatItems"
    | "advanceZakatPaidItems";

  const updateLine = (key: AmountSectionKey, id: string, patch: Partial<ZakatLineItem>) => {
    setDraft((prev) => ({
      ...prev,
      [key]: prev[key].map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const addLine = (key: AmountSectionKey) => {
    setDraft((prev) => ({
      ...prev,
      [key]: [...prev[key], makeEmptyLine(nextId(key))],
    }));
  };

  const removeLine = (key: AmountSectionKey, id: string) => {
    setDraft((prev) => {
      const next = prev[key].filter((item) => item.id !== id);
      return { ...prev, [key]: next.length > 0 ? next : [makeEmptyLine(nextId(key))] };
    });
  };

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 4000);
      return;
    }
    const fresh = createInitialDraft();
    fresh.goldRateInput = draft.goldRateInput;
    fresh.silverRateInput = draft.silverRateInput;
    setDraft(fresh);
    setConfirmReset(false);
    pushToast("All entries cleared", "info");
  };

  const handleSaveYear = () => {
    const cleanLabel = archiveLabel.trim() || `${new Date().getFullYear()}`;
    const entry: SavedZakatYear = {
      id: `yr-${Date.now()}`,
      label: cleanLabel,
      savedAt: new Date().toISOString(),
      zakatDue: result.finalZakatPayable,
      netWealth: result.netWealth,
      nisabStandard: draft.nisabStandard,
      state: draft,
    };
    const next = [entry, ...savedYears].slice(0, 20);
    setSavedYears(next);
    try {
      window.localStorage.setItem(ARCHIVE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    setArchiveOpen(true);
    pushToast(`Saved "${cleanLabel}" on this device`, "success");
  };

  const handleDeleteYear = (id: string) => {
    const next = savedYears.filter((y) => y.id !== id);
    setSavedYears(next);
    try {
      window.localStorage.setItem(ARCHIVE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    pushToast("Saved year removed", "info");
  };

  const handleDownloadPng = () => {
    downloadZakatSummaryPng({
      label: archiveLabel.trim() || `${new Date().getFullYear()}`,
      dateFormatted: formatRateDate(new Date().toISOString()),
      nisabStandard: draft.nisabStandard,
      gold24kRate,
      silverRate,
      heldForLunarYear: draft.heldForLunarYear,
      result,
    });
    pushToast("Summary image downloaded", "success");
  };

  const renderAmountSection = (opts: {
    keyName: Exclude<AmountSectionKey, "silverItems">;
    title: string;
    subtitle?: string;
    hint: string;
    placeholderLabel: string;
    subtotal: number;
    isDeduction?: boolean;
  }) => (
    <Card className="space-y-2.5 border-[var(--border)] p-3.5 shadow-none">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-[14px] font-semibold text-[var(--ink)]">
            {opts.title}{" "}
            {opts.subtitle ? (
              <span className="font-normal text-[12px] text-[var(--ink-2)]">{opts.subtitle}</span>
            ) : null}
          </h3>
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-[var(--ink-2)]">{opts.hint}</p>
        </div>
        <span
          className={`shrink-0 rounded-lg px-2 py-1 text-[12px] font-semibold tabular-nums ${
            opts.isDeduction
              ? "bg-[var(--danger-bg)] text-[var(--danger)]"
              : "bg-[var(--page)] text-[var(--ink)]"
          }`}
        >
          {opts.isDeduction && opts.subtotal > 0 ? "- " : ""}
          {formatInr(opts.subtotal)}
        </span>
      </div>

      <div className="space-y-2.5">
        {draft[opts.keyName].map((item) => {
          const numVal = parseIndianNumber(item.amount);
          const words = numberToIndianWords(numVal);
          return (
            <div key={item.id} className="space-y-1">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={item.label}
                  onChange={(e) => updateLine(opts.keyName, item.id, { label: e.target.value })}
                  placeholder={opts.placeholderLabel}
                  aria-label={`${opts.title} item name`}
                  className="min-h-10 w-[42%] rounded-xl border border-[var(--border)] bg-[var(--page)] px-3 text-[13px] text-[var(--ink)] placeholder:text-[var(--ink-2)]/70 focus:border-[var(--indigo)] focus:outline-none"
                />
                <div className="flex min-h-10 flex-1 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-2.5">
                  <span className="pe-1.5 text-[13px] text-[var(--ink-2)]">₹</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={item.amount}
                    onChange={(e) =>
                      updateLine(opts.keyName, item.id, {
                        amount: formatIndianNumberInput(e.target.value),
                      })
                    }
                    placeholder="0"
                    aria-label={`${opts.title} amount`}
                    className="w-full bg-transparent text-[14px] tabular-nums text-[var(--ink)] focus:outline-none"
                  />
                </div>
                {draft[opts.keyName].length > 1 || item.amount || item.label ? (
                  <button
                    type="button"
                    onClick={() => removeLine(opts.keyName, item.id)}
                    aria-label="Remove item"
                    className="no-print inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--ink-2)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger)] cursor-pointer"
                  >
                    <IconTrash size={16} stroke={1.7} />
                  </button>
                ) : null}
              </div>
              {words ? (
                <p className="ps-1 text-end text-[11px] italic text-[var(--ink-2)]">{words}</p>
              ) : null}
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => addLine(opts.keyName)}
        className="no-print inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] font-medium text-[var(--indigo)] hover:bg-[var(--powder)]/35 cursor-pointer"
      >
        <IconPlus size={14} stroke={2} />
        Add another item
      </button>
    </Card>
  );

  return (
    <div className="min-h-dvh pb-24">
      <div className="no-print">
        <TopBar
          title="Zakat calculator"
          subtitle="100% private · stays on your device"
          backHref="/charity"
          right={
            <button
              type="button"
              onClick={handleReset}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[12px] font-medium cursor-pointer ${
                confirmReset
                  ? "bg-[var(--danger-bg)] text-[var(--danger)]"
                  : "text-[var(--ink-2)] hover:bg-[var(--page)] hover:text-[var(--ink)]"
              }`}
            >
              <IconRotate size={14} stroke={1.9} />
              {confirmReset ? "Tap again" : "Clear"}
            </button>
          }
        />
      </div>

      {/* Floating curved pill — smoothly detaches when scrolling past main summary card */}
      <div
        className={`no-print fixed start-1/2 top-[calc(env(safe-area-inset-top,0px)+64px)] z-30 w-[calc(100%-32px)] max-w-[448px] -translate-x-1/2 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isPillDetached
            ? "translate-y-0 scale-100 opacity-100 pointer-events-auto"
            : "-translate-y-6 scale-90 opacity-0 pointer-events-none"
        }`}
        aria-hidden={!isPillDetached}
      >
        <div className="mx-auto flex w-fit max-w-full items-center gap-3 rounded-full border border-white/15 bg-[var(--ink)]/95 px-4 py-2 text-white shadow-lg backdrop-blur-md">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex min-w-0 items-center gap-2.5 text-start cursor-pointer"
            title="Back to summary card"
          >
            <span className="flex items-baseline gap-1">
              <span className="text-[10px] uppercase tracking-wide text-white/65">Payable</span>
              <span className="text-[14px] font-semibold tabular-nums text-[var(--champagne)]">
                {formatInr(result.finalZakatPayable)}
              </span>
            </span>
            <span className="h-3.5 w-px bg-white/20" aria-hidden="true" />
            <span className="flex items-baseline gap-1 truncate">
              <span className="text-[10px] uppercase tracking-wide text-white/65">Net</span>
              <span className="text-[13px] font-medium tabular-nums text-white/95">
                {formatInr(result.netWealth)}
              </span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => setPillOpen((v) => !v)}
            aria-label={pillOpen ? "Hide calculation math" : "View calculation math"}
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/12 text-white hover:bg-white/20 cursor-pointer"
          >
            {pillOpen ? <IconChevronUp size={13} /> : <IconChevronDown size={13} />}
          </button>
        </div>

        {pillOpen && isPillDetached ? (
          <div className="mx-auto mt-2 max-w-[360px] space-y-1.5 rounded-2xl border border-white/15 bg-[var(--ink)]/98 p-3.5 text-[12px] text-white/90 shadow-xl backdrop-blur-md">
            <div className="flex justify-between">
              <span className="text-white/70">Total Assets</span>
              <span className="font-medium tabular-nums">{formatInr(result.totalAssets)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/70">Minus: Debts due now</span>
              <span className="tabular-nums">- {formatInr(result.totalDeductions)}</span>
            </div>
            <div className="flex justify-between border-t border-white/15 pt-1.5 font-semibold">
              <span>Net Wealth</span>
              <span className="tabular-nums">{formatInr(result.netWealth)}</span>
            </div>
            <div className="flex justify-between text-[11px] text-white/70">
              <span>Nisab ({result.nisabGrams} g {draft.nisabStandard})</span>
              <span className="tabular-nums">{formatInr(result.nisabThreshold)}</span>
            </div>
            <div className="flex justify-between border-t border-white/15 pt-1.5 font-semibold text-[var(--champagne)]">
              <span>{result.isZakatable ? "This year (2.5%)" : "This year's Zakat"}</span>
              <span className="tabular-nums">{formatInr(result.zakatDue)}</span>
            </div>
            {result.prevYearUnpaidZakatTotal > 0 ? (
              <div className="flex justify-between text-[11px] text-white/85">
                <span>+ Previous year unpaid Zakat</span>
                <span className="tabular-nums">+ {formatInr(result.prevYearUnpaidZakatTotal)}</span>
              </div>
            ) : null}
            {result.advanceZakatPaidTotal > 0 ? (
              <div className="flex justify-between text-[11px] text-white/85">
                <span>− Advance / excess paid</span>
                <span className="tabular-nums">- {formatInr(result.advanceZakatPaidTotal)}</span>
              </div>
            ) : null}
            {result.prevYearUnpaidZakatTotal > 0 || result.advanceZakatPaidTotal > 0 ? (
              <div className="flex justify-between border-t border-white/15 pt-1.5 font-bold text-[var(--champagne)]">
                <span>Final Payable Now</span>
                <span className="tabular-nums">{formatInr(result.finalZakatPayable)}</span>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="space-y-4 p-4">
        {/* Main Estimated Zakat summary card (merges seamlessly with the floating pill) */}
        <section
          ref={heroRef}
          className={`rounded-2xl bg-[var(--ink)] p-5 text-white shadow-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isPillDetached ? "scale-[0.98] opacity-85" : "scale-100 opacity-100"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] uppercase tracking-wide text-white/65">
                Total Zakat Payable Now
              </div>
              <div className="mt-0.5 text-[28px] font-semibold leading-tight tracking-tight tabular-nums text-[var(--champagne)]">
                {formatInr(result.finalZakatPayable)}
              </div>
              {result.prevYearUnpaidZakatTotal > 0 || result.advanceZakatPaidTotal > 0 ? (
                <div className="mt-1 text-[11px] text-white/75 tabular-nums">
                  This year {formatInr(result.zakatDue)}
                  {result.prevYearUnpaidZakatTotal > 0 ? ` + Pending ${formatInr(result.prevYearUnpaidZakatTotal)}` : ""}
                  {result.advanceZakatPaidTotal > 0 ? ` − Paid ${formatInr(result.advanceZakatPaidTotal)}` : ""}
                </div>
              ) : null}
            </div>
            <div className="text-end">
              <div className="text-[11px] text-white/65">Net wealth</div>
              <div className="text-[16px] font-semibold tabular-nums">
                {formatInr(result.netWealth)}
              </div>
              <div className="text-[11px] text-white/70 tabular-nums">
                Nisab {formatInr(result.nisabThreshold)}
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/15 pt-2.5 text-[12px]">
            <span className="truncate text-white/80">
              {!draft.heldForLunarYear
                ? "Applies after 1 full lunar year above nisab."
                : result.isAboveNisab
                  ? "Above nisab · 2.5% applies"
                  : "Below nisab threshold"}
            </span>
            <button
              type="button"
              onClick={() => setBreakdownOpen((v) => !v)}
              className="no-print inline-flex shrink-0 items-center gap-1 rounded-full bg-white/12 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-white/20 cursor-pointer"
            >
              <span>{breakdownOpen ? "Hide math" : "View math"}</span>
              {breakdownOpen ? <IconChevronUp size={13} /> : <IconChevronDown size={13} />}
            </button>
          </div>

          {breakdownOpen ? (
            <div className="mt-3 space-y-1.5 rounded-xl bg-white/10 p-3 text-[12px] text-white/90">
              <div className="flex justify-between">
                <span className="text-white/70">Cash & bank balances</span>
                <span className="tabular-nums">{formatInr(result.cashTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/70">Gold ({result.goldGramsTotal} g)</span>
                <span className="tabular-nums">{formatInr(result.goldValue)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/70">Silver ({result.silverGramsTotal} g)</span>
                <span className="tabular-nums">{formatInr(result.silverValue)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/70">Investments & retirement</span>
                <span className="tabular-nums">{formatInr(result.investmentsTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/70">Business & resale property</span>
                <span className="tabular-nums">{formatInr(result.businessTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/70">Money owed to you</span>
                <span className="tabular-nums">{formatInr(result.receivablesTotal)}</span>
              </div>
              <div className="flex justify-between border-t border-white/15 pt-1.5 font-semibold">
                <span>Total Additions</span>
                <span className="tabular-nums">{formatInr(result.totalAssets)}</span>
              </div>
              <div className="flex justify-between text-white/80">
                <span>Minus: Debts & bills due now</span>
                <span className="tabular-nums">- {formatInr(result.debtsTotal)}</span>
              </div>
              {result.prevYearUnpaidZakatTotal > 0 ? (
                <div className="flex justify-between text-white/80">
                  <span>Minus: Previous year unpaid Zakat</span>
                  <span className="tabular-nums">- {formatInr(result.prevYearUnpaidZakatTotal)}</span>
                </div>
              ) : null}
              <div className="flex justify-between border-t border-white/15 pt-1.5 font-semibold">
                <span>Net Wealth</span>
                <span className="tabular-nums">{formatInr(result.netWealth)}</span>
              </div>
              <div className="flex justify-between pt-0.5 font-semibold text-white">
                <span>
                  {result.isZakatable
                    ? `This year (${formatInr(result.netWealth)} × 2.5%)`
                    : "This year's Zakat"}
                </span>
                <span className="tabular-nums">{formatInr(result.zakatDue)}</span>
              </div>
              {result.prevYearUnpaidZakatTotal > 0 ? (
                <div className="flex justify-between text-white/85">
                  <span>Plus: Previous year unpaid Zakat</span>
                  <span className="tabular-nums">+ {formatInr(result.prevYearUnpaidZakatTotal)}</span>
                </div>
              ) : null}
              {result.advanceZakatPaidTotal > 0 ? (
                <div className="flex justify-between text-white/85">
                  <span>Minus: Advance / excess Zakat paid</span>
                  <span className="tabular-nums">- {formatInr(result.advanceZakatPaidTotal)}</span>
                </div>
              ) : null}
              <div className="flex justify-between border-t border-white/15 pt-1.5 font-bold text-[var(--champagne)]">
                <span>Final Zakat Payable Now</span>
                <span className="tabular-nums">{formatInr(result.finalZakatPayable)}</span>
              </div>
            </div>
          ) : null}
        </section>

        {/* STEP 1: Collapsible Nisab & Rates */}
        <section className="overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-sm">
          <button
            type="button"
            onClick={() => setNisabOpen((v) => !v)}
            aria-expanded={nisabOpen}
            className="flex w-full items-center justify-between gap-2 bg-[var(--powder)]/40 px-4 py-3.5 text-start cursor-pointer hover:bg-[var(--powder)]/55 transition-colors"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-5 items-center rounded-md bg-[var(--indigo)] px-1.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  Setup
                </span>
                <h2 className="text-[14px] font-bold uppercase tracking-wide text-[var(--ink)]">
                  Nisab & today’s rates
                </h2>
              </div>
              <p className="mt-0.5 truncate text-[11.5px] text-[var(--ink-2)]">
                {draft.nisabStandard === "silver" ? "Silver" : "Gold"} nisab · 24K {formatInr(gold24kRate)}/g · Silver {formatInr(silverRate)}/g
              </p>
            </div>
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/80 text-[var(--ink)]">
              {nisabOpen ? <IconChevronUp size={16} /> : <IconChevronDown size={16} />}
            </span>
          </button>

          {nisabOpen ? (
            <div className="space-y-3 border-t border-[var(--border)] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-[var(--ink-2)]">
                  {ratesMeta.source === "ibja"
                    ? `IBJA India · ${formatRateDate(ratesMeta.updatedAt)}`
                    : ratesMeta.source === "spot_india_est"
                      ? `India est. · ${formatRateDate(ratesMeta.updatedAt)}`
                      : ratesMeta.source === "cached"
                        ? `Updated ${formatRateDate(ratesMeta.updatedAt)}`
                        : "Default estimate"}
                </span>
                <button
                  type="button"
                  onClick={() => fetchLiveRates(false)}
                  disabled={fetchingRates}
                  className="no-print inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1 text-[12px] font-medium text-[var(--ink)] hover:bg-[var(--page)] disabled:opacity-60 cursor-pointer"
                >
                  <IconRefresh size={13} stroke={1.9} className={fetchingRates ? "animate-spin" : ""} />
                  {fetchingRates ? "Updating…" : "Refresh"}
                </button>
              </div>

          <SegmentedControl<NisabStandard>
            options={[
              { value: "silver", label: "Silver (612.36 g)" },
              { value: "gold", label: "Gold (87.48 g)" },
            ]}
            value={draft.nisabStandard}
            onChange={(val) => setDraft((prev) => ({ ...prev, nisabStandard: val }))}
          />
          <p className="rounded-xl bg-[var(--page)] p-2.5 text-[12px] leading-relaxed text-[var(--ink-2)]">
            {draft.nisabStandard === "silver"
              ? "Silver nisab is the lower and safer threshold — especially when you hold cash, investments, or mixed assets — so more people in need benefit."
              : "Gold nisab has a much higher threshold. If you own cash, silver, or investments alongside gold, using the silver nisab is generally recommended as the safer option."}
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="z-gold-rate" className="mb-1 block text-[12px] font-medium text-[var(--ink)]">
                24K Gold rate / g
              </label>
              <div className="flex min-h-10 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-2.5">
                <span className="pe-1 text-[13px] text-[var(--ink-2)]">₹</span>
                <input
                  id="z-gold-rate"
                  type="text"
                  inputMode="decimal"
                  value={draft.goldRateInput}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      goldRateInput: formatIndianNumberInput(e.target.value),
                    }))
                  }
                  className="w-full bg-transparent text-[14px] tabular-nums text-[var(--ink)] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label htmlFor="z-silver-rate" className="mb-1 block text-[12px] font-medium text-[var(--ink)]">
                Silver rate / g
              </label>
              <div className="flex min-h-10 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-2.5">
                <span className="pe-1 text-[13px] text-[var(--ink-2)]">₹</span>
                <input
                  id="z-silver-rate"
                  type="text"
                  inputMode="decimal"
                  value={draft.silverRateInput}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      silverRateInput: formatIndianNumberInput(e.target.value),
                    }))
                  }
                  className="w-full bg-transparent text-[14px] tabular-nums text-[var(--ink)] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="text-[11px] text-[var(--ink-2)]">
            22K: {formatInr(getGoldRateForPurity(gold24kRate, "22K"))}/g · 18K:{" "}
            {formatInr(getGoldRateForPurity(gold24kRate, "18K"))}/g
          </div>
          <p className="text-[11px] text-[var(--ink-2)]">
            {ratesMeta.source === "ibja"
              ? "Official IBJA India benchmark rate (excl. 3% GST & making charges). Edit anytime for your local jeweller’s rate."
              : "Estimated India rate adjusted for 15% import duty (excl. 3% GST & making charges). Edit anytime for your local jeweller’s rate."}
          </p>

          <Switch
            label="Held above nisab for 1 lunar year (hawl)"
            checked={draft.heldForLunarYear}
            onChange={(val) => setDraft((prev) => ({ ...prev, heldForLunarYear: val }))}
          />
            </div>
          ) : null}
        </section>

        {/* STEP 2: Collapsible ADDITIONS (Assets) */}
        <section className="overflow-hidden rounded-2xl border border-[var(--green)]/30 bg-[var(--surface)] shadow-sm">
          <button
            type="button"
            onClick={() => setAdditionsOpen((v) => !v)}
            aria-expanded={additionsOpen}
            className="flex w-full items-center justify-between gap-2 bg-[var(--green-tint)] px-4 py-3.5 text-start cursor-pointer hover:opacity-95 transition-opacity"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[var(--green)] text-[15px] font-black text-white">
                  +
                </span>
                <h2 className="text-[16px] font-black uppercase tracking-wider text-[var(--green-dark)]">
                  ADDITIONS
                </h2>
              </div>
              <p className="mt-0.5 text-[11.5px] text-[var(--green-dark)]/80">
                Cash, gold, silver, investments, business & amounts owed to you
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="rounded-lg bg-white/85 px-2.5 py-1 text-[12px] font-bold tabular-nums text-[var(--green-dark)]">
                {formatInr(result.totalAssets)}
              </span>
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/75 text-[var(--green-dark)]">
                {additionsOpen ? <IconChevronUp size={16} /> : <IconChevronDown size={16} />}
              </span>
            </div>
          </button>

          {additionsOpen ? (
            <div className="space-y-3 border-t border-[var(--green)]/20 bg-[var(--page)]/50 p-3">
        {/* Cash & Bank */}
        {renderAmountSection({
          keyName: "cashItems",
          title: "Cash & bank balances",
          hint: "Include cash at home/wallet, savings & current accounts, fixed deposits (FD), and saved net rental income. Do not include your personal home or unpaid rent not yet received.",
          placeholderLabel: "e.g. HDFC savings",
          subtotal: result.cashTotal,
        })}

        {/* Gold with purity selector per row */}
        <Card className="space-y-2.5 border-[var(--border)] p-3.5 shadow-none">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-[14px] font-semibold text-[var(--ink)]">Gold</h3>
              <p className="mt-0.5 text-[11.5px] leading-relaxed text-[var(--ink-2)]">
                Include all gold jewelry (worn or stored), coins, and bars at current gold weight (excluding stone weight). Select purity per item.
              </p>
            </div>
            <span className="shrink-0 rounded-lg bg-[var(--page)] px-2 py-1 text-[12px] font-semibold tabular-nums text-[var(--ink)]">
              {formatInr(result.goldValue)}
            </span>
          </div>

          <div className="space-y-2.5">
            {draft.goldItems.map((item) => {
              const grams = parseIndianNumber(item.grams);
              const effRate = getGoldRateForPurity(gold24kRate, item.purity);
              const rowValue = Math.round(grams * effRate);
              return (
                <div key={item.id} className="space-y-1">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          goldItems: prev.goldItems.map((g) =>
                            g.id === item.id ? { ...g, label: e.target.value } : g,
                          ),
                        }))
                      }
                      placeholder="e.g. Bangles"
                      aria-label="Gold item name"
                      className="min-h-10 min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--page)] px-2.5 text-[13px] text-[var(--ink)] focus:border-[var(--indigo)] focus:outline-none"
                    />
                    <select
                      aria-label="Gold purity"
                      value={item.purity}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          goldItems: prev.goldItems.map((g) =>
                            g.id === item.id ? { ...g, purity: e.target.value as GoldPurity } : g,
                          ),
                        }))
                      }
                      className="min-h-10 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-2 text-[13px] font-medium text-[var(--ink)]"
                    >
                      <option value="24K">24K</option>
                      <option value="22K">22K</option>
                      <option value="18K">18K</option>
                    </select>
                    <div className="flex min-h-10 w-24 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-2">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={item.grams}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            goldItems: prev.goldItems.map((g) =>
                              g.id === item.id
                                ? { ...g, grams: e.target.value.replace(/[^0-9.]/g, "") }
                                : g,
                            ),
                          }))
                        }
                        placeholder="0"
                        aria-label="Gold weight in grams"
                        className="w-full bg-transparent text-[14px] tabular-nums text-[var(--ink)] focus:outline-none"
                      />
                      <span className="ps-1 text-[12px] text-[var(--ink-2)]">g</span>
                    </div>
                    {draft.goldItems.length > 1 || item.grams || item.label ? (
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => {
                            const next = prev.goldItems.filter((g) => g.id !== item.id);
                            return {
                              ...prev,
                              goldItems: next.length > 0 ? next : [makeEmptyGold(nextId("gold"))],
                            };
                          })
                        }
                        aria-label="Remove gold item"
                        className="no-print inline-flex h-9 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--ink-2)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger)] cursor-pointer"
                      >
                        <IconTrash size={15} stroke={1.7} />
                      </button>
                    ) : null}
                  </div>
                  <p className="text-end text-[11px] italic text-[var(--ink-2)]">
                    {item.purity} @ {formatInr(effRate)}/g
                    {rowValue > 0 ? ` = ${formatInr(rowValue)} (${numberToIndianWords(rowValue)})` : ""}
                  </p>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() =>
              setDraft((prev) => ({
                ...prev,
                goldItems: [...prev.goldItems, makeEmptyGold(nextId("gold"))],
              }))
            }
            className="no-print inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] font-medium text-[var(--indigo)] hover:bg-[var(--powder)]/35 cursor-pointer"
          >
            <IconPlus size={14} stroke={2} />
            Add another gold item
          </button>
        </Card>

        {/* Silver */}
        <Card className="space-y-2.5 border-[var(--border)] p-3.5 shadow-none">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-[14px] font-semibold text-[var(--ink)]">Silver</h3>
              <p className="mt-0.5 text-[11.5px] leading-relaxed text-[var(--ink-2)]">
                Include all silver jewelry, utensils, coins, and bars by weight in grams.
              </p>
            </div>
            <span className="shrink-0 rounded-lg bg-[var(--page)] px-2 py-1 text-[12px] font-semibold tabular-nums text-[var(--ink)]">
              {formatInr(result.silverValue)}
            </span>
          </div>

          <div className="space-y-2.5">
            {draft.silverItems.map((item) => {
              const grams = parseIndianNumber(item.amount);
              const rowValue = Math.round(grams * silverRate);
              return (
                <div key={item.id} className="space-y-1">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) => updateLine("silverItems", item.id, { label: e.target.value })}
                      placeholder="e.g. Anklets / coins"
                      aria-label="Silver item name"
                      className="min-h-10 w-[50%] rounded-xl border border-[var(--border)] bg-[var(--page)] px-3 text-[13px] text-[var(--ink)] focus:border-[var(--indigo)] focus:outline-none"
                    />
                    <div className="flex min-h-10 flex-1 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-2.5">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={item.amount}
                        onChange={(e) =>
                          updateLine("silverItems", item.id, {
                            amount: e.target.value.replace(/[^0-9.]/g, ""),
                          })
                        }
                        placeholder="0"
                        aria-label="Silver weight in grams"
                        className="w-full bg-transparent text-[14px] tabular-nums text-[var(--ink)] focus:outline-none"
                      />
                      <span className="ps-1 text-[12px] text-[var(--ink-2)]">g</span>
                    </div>
                    {draft.silverItems.length > 1 || item.amount || item.label ? (
                      <button
                        type="button"
                        onClick={() => removeLine("silverItems", item.id)}
                        aria-label="Remove silver item"
                        className="no-print inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--ink-2)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger)] cursor-pointer"
                      >
                        <IconTrash size={16} stroke={1.7} />
                      </button>
                    ) : null}
                  </div>
                  {rowValue > 0 ? (
                    <p className="text-end text-[11px] italic text-[var(--ink-2)]">
                      = {formatInr(rowValue)} ({numberToIndianWords(rowValue)})
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => addLine("silverItems")}
            className="no-print inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] font-medium text-[var(--indigo)] hover:bg-[var(--powder)]/35 cursor-pointer"
          >
            <IconPlus size={14} stroke={2} />
            Add another silver item
          </button>
        </Card>

        {/* Investments & Retirement */}
        {renderAmountSection({
          keyName: "investmentItems",
          title: "Investments & retirement",
          hint: "Include shares/stocks, mutual funds (MF), ETFs, tradable crypto, bonds, and accessible/withdrawable PF or EPF balance. For long-term shares you don’t trade, consult a scholar if deducting non-zakatable assets.",
          placeholderLabel: "e.g. Mutual funds",
          subtotal: result.investmentsTotal,
        })}

        {/* Business Assets & Resale Property */}
        {renderAmountSection({
          keyName: "businessItems",
          title: "Business assets & resale property",
          hint: "Include current stock-in-trade, raw materials, finished goods, business cash, and plots/property bought to resell. Do not include shop buildings, machinery, tools, furniture, or vehicles used for work.",
          placeholderLabel: "e.g. Shop stock",
          subtotal: result.businessTotal,
        })}

        {/* Money owed to you */}
        {renderAmountSection({
          keyName: "receivableItems",
          title: "Money owed to you",
          subtitle: "(money you need to get from others)",
          hint: "Include loans you expect to recover, unpaid customer invoices, and refundable security deposits. Skip bad/doubtful debts unlikely to be repaid (count only if received later).",
          placeholderLabel: "e.g. Customer due",
          subtotal: result.receivablesTotal,
        })}
            </div>
          ) : null}
        </section>

        {/* STEP 3: Collapsible DEDUCTIONS (Debts & Obligations) */}
        <section className="overflow-hidden rounded-2xl border border-[var(--danger)]/30 bg-[var(--surface)] shadow-sm">
          <button
            type="button"
            onClick={() => setDeductionsOpen((v) => !v)}
            aria-expanded={deductionsOpen}
            className="flex w-full items-center justify-between gap-2 bg-[var(--danger-bg)] px-4 py-3.5 text-start cursor-pointer hover:opacity-95 transition-opacity"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[var(--danger)] text-[16px] font-black text-white">
                  −
                </span>
                <h2 className="text-[16px] font-black uppercase tracking-wider text-[var(--danger)]">
                  DEDUCTIONS
                </h2>
              </div>
              <p className="mt-0.5 text-[11.5px] text-[var(--danger)]/85">
                Immediate debts, bills due now & previous year unpaid Zakat
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="rounded-lg bg-white/85 px-2.5 py-1 text-[12px] font-bold tabular-nums text-[var(--danger)]">
                {result.totalDeductions > 0 ? "- " : ""}
                {formatInr(result.totalDeductions)}
              </span>
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/75 text-[var(--danger)]">
                {deductionsOpen ? <IconChevronUp size={16} /> : <IconChevronDown size={16} />}
              </span>
            </div>
          </button>

          {deductionsOpen ? (
            <div className="space-y-3 border-t border-[var(--danger)]/20 bg-[var(--page)]/50 p-3">
        {/* Immediate deductions */}
        {renderAmountSection({
          keyName: "deductionItems",
          title: "Immediate debts & bills due now",
          hint: "Include short-term loans, credit card balances, pending bills/taxes, staff salaries, supplier dues, and only the current due installment of long-term loans (not the entire multi-year balance).",
          placeholderLabel: "e.g. Credit card",
          subtotal: result.debtsTotal,
          isDeduction: true,
        })}

        {/* Previous year unpaid Zakat (Deduction) */}
        {renderAmountSection({
          keyName: "prevYearUnpaidZakatItems",
          title: "Previous year unpaid Zakat",
          subtitle: "(still pending to pay)",
          hint: "Subtracted from your net wealth before 2.5% (so you don’t pay Zakat on unpaid Zakat), and automatically added to your Final Zakat Payable below.",
          placeholderLabel: "e.g. 2025 pending",
          subtotal: result.prevYearUnpaidZakatTotal,
          isDeduction: true,
        })}
            </div>
          ) : null}
        </section>

        {/* STEP 4: Final Zakat Payable Settlement Card */}
        <section className="overflow-hidden rounded-2xl border border-[var(--champagne)]/45 bg-[var(--surface)] shadow-sm">
          <div className="flex items-center justify-between gap-2 bg-[var(--cream)] px-4 py-3">
            <h2 className="text-[14px] font-extrabold uppercase tracking-wider text-[var(--ink)]">
              Final Zakat Payable
            </h2>
            <span className="rounded-lg bg-[var(--ink)] px-2.5 py-1 text-[13px] font-bold tabular-nums text-[var(--champagne)]">
              {formatInr(result.finalZakatPayable)}
            </span>
          </div>
          <div className="space-y-3 p-4">
            <div className="space-y-1.5 text-[13px]">
              <div className="flex justify-between">
                <span className="text-[var(--ink-2)]">This year’s Zakat (2.5%)</span>
                <span className="font-semibold tabular-nums text-[var(--ink)]">
                  {formatInr(result.zakatDue)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--ink-2)]">
                  + Previous year unpaid Zakat <span className="text-[11px]">(auto-added)</span>
                </span>
                <span className="font-semibold tabular-nums text-[var(--ink)]">
                  + {formatInr(result.prevYearUnpaidZakatTotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--ink-2)]">− Advance / excess Zakat already paid</span>
                <span className="font-semibold tabular-nums text-[var(--ink)]">
                  − {formatInr(result.advanceZakatPaidTotal)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[var(--border)] pt-2 text-[15px] font-bold text-[var(--ink)]">
                <span>Total to pay now</span>
                <span className="tabular-nums">{formatInr(result.finalZakatPayable)}</span>
              </div>
            </div>

            <div className="border-t border-[var(--border)] pt-3">
              {renderAmountSection({
                keyName: "advanceZakatPaidItems",
                title: "Advance / excess Zakat already paid",
                subtitle: "(optional)",
                hint: "If you paid extra last year or gave advance Zakat during this year, enter it here to deduct directly from your final payable amount.",
                placeholderLabel: "e.g. Excess paid",
                subtotal: result.advanceZakatPaidTotal,
                isDeduction: true,
              })}
            </div>
          </div>
        </section>

        {/* Save / Archive year & Export on device */}
        <Card className="no-print space-y-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-[var(--ink)]">Save & export (on device)</h2>
            <Badge variant="neutral">Private</Badge>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={archiveLabel}
              onChange={(e) => setArchiveLabel(e.target.value)}
              placeholder="e.g. 2026 / Ramadan 1447"
              aria-label="Year or label to save"
              className="min-h-10 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[14px] text-[var(--ink)]"
            />
            <Button size="sm" variant="secondary" onClick={handleSaveYear}>
              <IconArchive size={16} stroke={1.8} />
              Save year
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button size="sm" variant="secondary" fullWidth onClick={handleDownloadPng}>
              <IconDownload size={16} stroke={1.8} />
              Download image
            </Button>
            <Button size="sm" variant="secondary" fullWidth onClick={() => window.print()}>
              <IconPrinter size={16} stroke={1.8} />
              Print / PDF
            </Button>
          </div>

          {savedYears.length > 0 ? (
            <div className="border-t border-[var(--border)] pt-2.5">
              <button
                type="button"
                onClick={() => setArchiveOpen((v) => !v)}
                className="flex w-full items-center justify-between text-[13px] font-medium text-[var(--ink)] cursor-pointer"
              >
                <span>Saved years ({savedYears.length})</span>
                {archiveOpen ? <IconChevronUp size={16} /> : <IconChevronDown size={16} />}
              </button>
              {archiveOpen ? (
                <div className="mt-2.5 space-y-2">
                  {savedYears.map((yr) => (
                    <div
                      key={yr.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--page)] p-2.5"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-semibold text-[var(--ink)]">
                          {yr.label}
                        </div>
                        <div className="text-[11px] text-[var(--ink-2)]">
                          Zakat {formatInr(yr.zakatDue)} · Net {formatInr(yr.netWealth)} ·{" "}
                          {formatRateDate(yr.savedAt)}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setDraft(yr.state);
                            setArchiveLabel(yr.label);
                            pushToast(`Loaded "${yr.label}"`, "info");
                          }}
                        >
                          Load
                        </Button>
                        <button
                          type="button"
                          onClick={() => handleDeleteYear(yr.id)}
                          aria-label={`Delete ${yr.label}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-2)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger)] cursor-pointer"
                        >
                          <IconTrash size={14} stroke={1.8} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </Card>

        <div className="no-print">
          <Link href="/charity/campaigns">
            <Button fullWidth size="lg">Give now to verified campaigns</Button>
          </Link>
        </div>

        <p className="text-center text-[12px] text-[var(--ink-2)]">
          Nothing entered here leaves your device. Please consult a qualified scholar for special cases.
        </p>
      </div>
    </div>
  );
}
