"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { APP_CONFIG } from "@/config/app";
import { calculateZakat, type NisabStandard } from "@/lib/zakat";
import { formatInr } from "@/lib/format";
import { TopBar } from "@/components/ui/navigation";
import { Button, Card, SegmentedControl, Switch } from "@/components/ui/primitives";

export default function ZakatCalculatorPage() {
  const [cashAndBank, setCashAndBank] = useState("");
  const [goldGrams, setGoldGrams] = useState("");
  const [silverGrams, setSilverGrams] = useState("");
  const [investments, setInvestments] = useState("");
  const [businessInventory, setBusinessInventory] = useState("");
  const [moneyOwedToYou, setMoneyOwedToYou] = useState("");
  const [shortTermDebts, setShortTermDebts] = useState("");
  const [nisabStandard, setNisabStandard] = useState<NisabStandard>("silver");
  const [goldPrice, setGoldPrice] = useState(String(APP_CONFIG.zakat.placeholderGoldPricePerGramInr));
  const [silverPrice, setSilverPrice] = useState(String(APP_CONFIG.zakat.placeholderSilverPricePerGramInr));
  const [heldForLunarYear, setHeldForLunarYear] = useState(true);

  const result = useMemo(
    () =>
      calculateZakat({
        cashAndBank: Number(cashAndBank) || 0,
        goldGrams: Number(goldGrams) || 0,
        silverGrams: Number(silverGrams) || 0,
        investments: Number(investments) || 0,
        businessInventory: Number(businessInventory) || 0,
        moneyOwedToYou: Number(moneyOwedToYou) || 0,
        shortTermDebts: Number(shortTermDebts) || 0,
        nisabStandard,
        goldPricePerGram: Number(goldPrice) || 0,
        silverPricePerGram: Number(silverPrice) || 0,
        heldForLunarYear,
      }),
    [
      cashAndBank,
      goldGrams,
      silverGrams,
      investments,
      businessInventory,
      moneyOwedToYou,
      shortTermDebts,
      nisabStandard,
      goldPrice,
      silverPrice,
      heldForLunarYear,
    ],
  );

  const numField = (id: string, label: string, val: string, set: (v: string) => void, suffix: string) => (
    <div>
      <label htmlFor={id} className="mb-1 block text-[13px] font-medium text-[var(--ink)]">
        {label}
      </label>
      <div className="flex min-h-11 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3">
        <span className="pe-2 text-[13px] text-[var(--ink-2)]">{suffix}</span>
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={0}
          value={val}
          onChange={(e) => set(e.target.value)}
          placeholder="0"
          className="w-full bg-transparent text-[15px] text-[var(--ink)] focus:outline-none"
        />
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh pb-20">
      <TopBar title="Zakat calculator" subtitle="Calculated privately on your device" backHref="/charity" />

      <div className="space-y-4 p-4">
        {/* Live result card */}
        <section className="rounded-2xl bg-[var(--ink)] p-5 text-white">
          <div className="text-[12px] text-white/70">Estimated Zakat due (2.5%)</div>
          <div className="mt-1 text-[30px] font-semibold tracking-tight text-[var(--champagne)]">
            {formatInr(result.zakatDue)}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 border-t border-white/15 pt-3 text-[13px]">
            <div>
              <div className="text-white/65">Net wealth</div>
              <div className="font-semibold">{formatInr(result.netWealth)}</div>
            </div>
            <div>
              <div className="text-white/65">Nisab ({result.nisabGrams} g {nisabStandard})</div>
              <div className="font-semibold">{formatInr(result.nisabThreshold)}</div>
            </div>
          </div>
          <p className="mt-3 text-[12px] text-white/75">
            {!heldForLunarYear
              ? "Zakat applies once net wealth stays above nisab for a full lunar year."
              : result.isAboveNisab
                ? "Your net wealth is at or above nisab."
                : "Your net wealth is currently below the nisab threshold."}
          </p>
        </section>

        <Card className="space-y-3 p-4">
          <h2 className="text-[16px] font-semibold text-[var(--ink)]">Nisab standard</h2>
          <SegmentedControl<NisabStandard>
            options={[
              { value: "silver", label: "Silver (612.36 g)" },
              { value: "gold", label: "Gold (87.48 g)" },
            ]}
            value={nisabStandard}
            onChange={setNisabStandard}
          />
          <p className="text-[12px] text-[var(--ink-2)]">
            Rates below are editable placeholder values from config (not live market prices). Update with today’s local rate.
          </p>
          <div className="grid grid-cols-2 gap-3">
            {numField("z-gold-rate", "Gold rate / g", goldPrice, setGoldPrice, "₹")}
            {numField("z-silver-rate", "Silver rate / g", silverPrice, setSilverPrice, "₹")}
          </div>
          <Switch
            label="Held above nisab for 1 lunar year (hawl)"
            checked={heldForLunarYear}
            onChange={setHeldForLunarYear}
          />
        </Card>

        <Card className="space-y-3 p-4">
          <h2 className="text-[16px] font-semibold text-[var(--ink)]">Assets</h2>
          {numField("z-cash", "Cash & bank balance", cashAndBank, setCashAndBank, "₹")}
          <div className="grid grid-cols-2 gap-3">
            {numField("z-gold", "Gold (grams)", goldGrams, setGoldGrams, "g")}
            {numField("z-silver", "Silver (grams)", silverGrams, setSilverGrams, "g")}
          </div>
          {numField("z-inv", "Investments & savings", investments, setInvestments, "₹")}
          {numField("z-biz", "Business inventory", businessInventory, setBusinessInventory, "₹")}
          {numField("z-owed", "Money owed to you", moneyOwedToYou, setMoneyOwedToYou, "₹")}
        </Card>

        <Card className="space-y-3 p-4">
          <h2 className="text-[16px] font-semibold text-[var(--ink)]">Deductions</h2>
          {numField("z-debt", "Short-term debts & bills due", shortTermDebts, setShortTermDebts, "₹")}
        </Card>

        <Link href="/charity/campaigns">
          <Button fullWidth size="lg">Give now to verified campaigns</Button>
        </Link>

        <p className="text-center text-[12px] text-[var(--ink-2)]">
          Nothing entered here leaves your device. Please consult a qualified scholar for special cases.
        </p>
      </div>
    </div>
  );
}
