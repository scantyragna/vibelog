export const CURRENCIES = [
  { code: "GHS", label: "Ghanaian Cedi (GHS)" },
  { code: "USD", label: "US Dollar (USD)" },
  { code: "EUR", label: "Euro (EUR)" },
  { code: "GBP", label: "British Pound (GBP)" },
  { code: "CAD", label: "Canadian Dollar (CAD)" },
  { code: "AUD", label: "Australian Dollar (AUD)" },
  { code: "NGN", label: "Nigerian Naira (NGN)" },
  { code: "INR", label: "Indian Rupee (INR)" },
  { code: "JPY", label: "Japanese Yen (JPY)" },
  { code: "ZAR", label: "South African Rand (ZAR)" },
  { code: "KES", label: "Kenyan Shilling (KES)" },
] as const;

export function formatMoney(cents: number, currency = "GHS"): string {
  try {
    return new Intl.NumberFormat("en-GH", {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
    }).format(cents / 100);
  } catch {
    return `GH₵${(cents / 100).toFixed(2)}`;
  }
}

export function formatMoneyInput(cents: number): string {
  return (cents / 100).toFixed(2);
}

/**
 * Parses a human-entered price ("GH₵24.50", "1,200", "24") into integer cents.
 * Returns null when the value is not a valid non-negative number.
 */
export function parseMoneyToCents(input: string): number | null {
  const cleaned = input.replace(/[^0-9.,-]/g, "").replace(/,/g, "").trim();
  if (!cleaned || cleaned === "-") return null;

  const value = Number(cleaned);
  if (!Number.isFinite(value) || value < 0) return null;

  return Math.round(value * 100);
}
