/** Money is always shown with its currency (USD). */

const whole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 });

/** Values in tables: 48500 -> $48,500, 1234.5 -> $1,234.50. */
export function formatMoney(value: number): string {
  return Number.isInteger(value) ? whole.format(value) : cents.format(value);
}

function trim(n: number): string {
  return (Math.round(n * 10) / 10).toFixed(1).replace(/\.0$/, "");
}

/** Short form for chart axes and headline figures: 1240000 -> $1.2M, 86500 -> $86.5k. */
export function shortMoney(value: number): string {
  const sign = value < 0 ? "-" : "";
  const v = Math.abs(value);
  if (v >= 1_000_000) return `${sign}$${trim(v / 1_000_000)}M`;
  if (v >= 1_000) {
    const k = trim(v / 1_000);
    return k === "1000" ? `${sign}$1M` : `${sign}$${k}k`;
  }
  return `${sign}$${Math.round(v)}`;
}
