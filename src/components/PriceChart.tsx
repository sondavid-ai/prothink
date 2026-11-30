import { formatDate, formatMoney } from "@/lib/format";
import type { Currency, PricePoint } from "@/lib/types";

export function PriceChart({ prices, currency }: { prices: PricePoint[]; currency: Currency }) {
  const width = 640;
  const height = 180;
  const pad = 28;
  const values = prices.map((price) => price.priceLocal);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const flat = max === min;
  const points = prices.map((price, index) => {
    const x = prices.length === 1 ? width / 2 : pad + (index * (width - pad * 2)) / (prices.length - 1);
    const y = flat
      ? height / 2
      : height - pad - ((price.priceLocal - min) / (max - min)) * (height - pad * 2);
    return { x, y, price };
  });
  const path = points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");

  return (
    <figure className="border-2 border-ink bg-card p-4 shadow-[4px_4px_0_#141414]">
      <figcaption className="mb-3 flex items-baseline justify-between gap-3">
        <span className="font-display text-xl font-bold">Price history</span>
        <span className="font-mono text-xs uppercase tracking-wide text-muted">Local currency</span>
      </figcaption>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" className="h-44 w-full" aria-label="Checked prices over time">
        <path d={path} fill="none" stroke="#141414" strokeWidth="4" />
        {points.map((point) => (
          <g key={`${point.price.checkedOn}-${point.price.priceLocal}`}>
            <circle cx={point.x} cy={point.y} r="7" fill="#dff25a" stroke="#141414" strokeWidth="3" />
          </g>
        ))}
      </svg>
      <ol className="mt-2 space-y-1 text-sm">
        {prices.map((price) => (
          <li key={`${price.checkedOn}-${price.sourceUrl}`} className="flex justify-between gap-3">
            <span>{formatDate(price.checkedOn)}</span>
            <span className="font-mono">{formatMoney(price.priceLocal, price.currency || currency)}</span>
          </li>
        ))}
      </ol>
      {prices.length === 1 ? (
        <p className="mt-3 text-sm text-muted">One verified price so far. The next check will draw a line.</p>
      ) : null}
    </figure>
  );
}
