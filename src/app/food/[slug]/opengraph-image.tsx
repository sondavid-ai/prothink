import { ImageResponse } from "next/og";
import { formatGrams, formatMoney, formatProteinPerUsd, perLocal, unitLabel } from "@/lib/format";
import { applyGoal } from "@/lib/rank";
import { getCatalog } from "@/lib/store";
import type { Goal } from "@/lib/types";

export const alt = "Protein per dollar, ranked";
export const size = { width: 1080, height: 1920 };
export const contentType = "image/png";

export function generateImageMetadata() {
  return [{ id: "all" }, { id: "cut" }, { id: "bulk" }];
}

export default async function FoodShareImage({
  params,
  id,
}: {
  params: Promise<{ slug: string }>;
  id: Promise<string | number>;
}) {
  const [{ slug }, imageId] = await Promise.all([params, id]);
  const goal: Goal = imageId === "cut" || imageId === "bulk" ? imageId : "all";
  const catalog = await getCatalog();
  const food = catalog.entries.find((entry) => entry.slug === slug);
  const ranked = food ? applyGoal(catalog.entries, goal, "proteinPerUsd").rows : [];
  const place = food ? ranked.findIndex((entry) => entry.slug === food.slug) : -1;
  const badge =
    goal === "cut" && food?.proteinPer100kcal != null
      ? `${formatGrams(food.proteinPer100kcal)} g protein / 100 kcal`
      : goal === "bulk" && food?.kcalPerUsd != null
        ? `${formatGrams(perLocal(food.kcalPerUsd, food))} kcal per ${unitLabel(food.currency)}`
        : "";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#f3f0e6",
          color: "#141414",
          padding: "72px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 36, letterSpacing: 3 }}>PROTH!NK</div>
          <div style={{ display: "flex", marginTop: 28, fontSize: 42 }}>
            {place >= 0 ? `#${place + 1}` : "Protein per dollar"}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 220, fontWeight: 800, lineHeight: 0.85, background: "#dff25a" }}>
            {food ? formatProteinPerUsd(perLocal(food.proteinPerUsd, food)) : "—"}
          </div>
          <div style={{ display: "flex", marginTop: 12, fontSize: 36 }}>
            {`g protein per ${food ? unitLabel(food.currency) : "$1"}`}
          </div>
          {badge ? (
            <div style={{ display: "flex", marginTop: 28, fontSize: 32, background: "#141414", color: "#dff25a", padding: "12px 16px" }}>
              {badge}
            </div>
          ) : null}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", fontSize: 56, fontWeight: 800, lineHeight: 1.05 }}>{food?.name ?? "Not on the board"}</div>
          <div style={{ display: "flex", fontSize: 36 }}>
            {food ? `${formatMoney(food.priceLocal, food.currency)} · ${food.store}` : ""}
          </div>
          <div style={{ display: "flex", marginTop: 24, fontSize: 32 }}>protein per dollar, ranked</div>
        </div>
      </div>
    ),
    { ...size },
  );
}
