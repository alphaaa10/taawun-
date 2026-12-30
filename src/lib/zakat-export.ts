import { formatInr } from "@/lib/format";
import type { NisabStandard, ZakatDetailedResult } from "@/lib/zakat";

export interface ZakatExportSnapshot {
  label: string;
  dateFormatted: string;
  nisabStandard: NisabStandard;
  gold24kRate: number;
  silverRate: number;
  heldForLunarYear: boolean;
  result: ZakatDetailedResult;
}

/**
 * Generates a crisp PNG summary statement completely client-side (zero server calls).
 */
export function downloadZakatSummaryPng(snapshot: ZakatExportSnapshot): void {
  const width = 900;
  const rows: Array<{ label: string; value: string; bold?: boolean; muted?: boolean }> = [
    { label: "Cash & bank balances", value: formatInr(snapshot.result.cashTotal) },
    {
      label: `Gold (${snapshot.result.goldGramsTotal} g total)`,
      value: formatInr(snapshot.result.goldValue),
    },
    {
      label: `Silver (${snapshot.result.silverGramsTotal} g total)`,
      value: formatInr(snapshot.result.silverValue),
    },
    { label: "Investments & retirement", value: formatInr(snapshot.result.investmentsTotal) },
    {
      label: "Business assets & resale property",
      value: formatInr(snapshot.result.businessTotal),
    },
    { label: "Money owed to you", value: formatInr(snapshot.result.receivablesTotal) },
    { label: "Total Additions (Assets)", value: formatInr(snapshot.result.totalAssets), bold: true },
    {
      label: "Less: Immediate debts & bills due",
      value: `- ${formatInr(snapshot.result.debtsTotal)}`,
      muted: true,
    },
    ...(snapshot.result.prevYearUnpaidZakatTotal > 0
      ? [
          {
            label: "Less: Previous year unpaid Zakat",
            value: `- ${formatInr(snapshot.result.prevYearUnpaidZakatTotal)}`,
            muted: true,
          },
        ]
      : []),
    { label: "Net Zakatable Wealth", value: formatInr(snapshot.result.netWealth), bold: true },
    {
      label: `Nisab (${snapshot.result.nisabGrams} g ${snapshot.nisabStandard})`,
      value: formatInr(snapshot.result.nisabThreshold),
      muted: true,
    },
    { label: "This year's Zakat (2.5%)", value: formatInr(snapshot.result.zakatDue) },
    ...(snapshot.result.prevYearUnpaidZakatTotal > 0
      ? [
          {
            label: "Plus: Previous year unpaid Zakat",
            value: `+ ${formatInr(snapshot.result.prevYearUnpaidZakatTotal)}`,
          },
        ]
      : []),
    ...(snapshot.result.advanceZakatPaidTotal > 0
      ? [
          {
            label: "Less: Advance / excess Zakat paid",
            value: `- ${formatInr(snapshot.result.advanceZakatPaidTotal)}`,
            muted: true,
          },
        ]
      : []),
    {
      label: "Final Zakat Payable Now",
      value: formatInr(snapshot.result.finalZakatPayable),
      bold: true,
    },
  ];

  const height = 390 + rows.length * 46;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Background
  ctx.fillStyle = "#F6F6FC";
  ctx.fillRect(0, 0, width, height);

  // Card
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "#E2E6F0";
  ctx.lineWidth = 2;
  roundRect(ctx, 40, 36, width - 80, height - 72, 24);
  ctx.fill();
  ctx.stroke();

  // Header band
  ctx.fillStyle = "#1E2A4A";
  roundRectTop(ctx, 40, 36, width - 80, 148, 24);
  ctx.fill();

  ctx.fillStyle = "#D8B982";
  ctx.font = "600 18px system-ui, -apple-system, sans-serif";
  ctx.fillText("TAAWUN · PRIVATE ZAKAT STATEMENT", 76, 82);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 34px system-ui, -apple-system, sans-serif";
  ctx.fillText(`Total Zakat Payable: ${formatInr(snapshot.result.finalZakatPayable)}`, 76, 130);

  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = "400 16px system-ui, -apple-system, sans-serif";
  ctx.fillText(
    `${snapshot.label}  ·  ${snapshot.dateFormatted}  ·  24K Gold: ${formatInr(snapshot.gold24kRate)}/g  ·  Silver: ${formatInr(snapshot.silverRate)}/g`,
    76,
    162,
  );

  // Line items
  let y = 232;
  for (const row of rows) {
    if (row.bold) {
      ctx.fillStyle = "#F1F3FA";
      ctx.fillRect(68, y - 28, width - 136, 40);
    }
    ctx.fillStyle = row.bold ? "#1E2A4A" : row.muted ? "#5B6478" : "#2D3648";
    ctx.font = `${row.bold ? "700" : "500"} 18px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(row.label, 80, y);

    ctx.textAlign = "right";
    ctx.fillText(row.value, width - 80, y);
    y += 46;
  }

  // Status + privacy footer
  ctx.textAlign = "left";
  ctx.fillStyle = snapshot.result.isZakatable ? "#25452E" : "#5B6478";
  ctx.font = "600 17px system-ui, -apple-system, sans-serif";
  const statusText = !snapshot.heldForLunarYear
    ? "Note: Lunar year (hawl) toggle is off — this year's Zakat is ₹0."
    : snapshot.result.isAboveNisab
      ? `Final payable now: ${formatInr(snapshot.result.finalZakatPayable)} (above ${snapshot.nisabStandard} nisab)`
      : `Net wealth is below the ${snapshot.nisabStandard} nisab threshold.`;
  ctx.fillText(statusText, 76, y + 28);

  ctx.fillStyle = "#6B7487";
  ctx.font = "400 14px system-ui, -apple-system, sans-serif";
  ctx.fillText(
    "Generated privately on your device by Taawun. Nothing was sent to any server. Consult a scholar for special cases.",
    76,
    y + 62,
  );

  const safeSlug = snapshot.label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "statement";
  const link = document.createElement("a");
  link.download = `taawun-zakat-${safeSlug}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function roundRectTop(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
