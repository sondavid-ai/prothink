import { ImageResponse } from "next/og";
import { localScore, resolvePair, winnerLine } from "@/lib/compare";
import { formatProteinPerUsd, unitLabel } from "@/lib/format";
import { getCatalog } from "@/lib/store";

export const alt = "Food comparison";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function VersusImage({ params }: { params: Promise<{ pair: string }> }) {
  const { pair } = await params;
  const catalog = await getCatalog();
  const slugs = resolvePair(
    pair,
    catalog.entries.map((entry) => entry.slug),
  );
  const left = slugs ? catalog.entries.find((entry) => entry.slug === slugs[0]) : null;
  const right = slugs ? catalog.entries.find((entry) => entry.slug === slugs[1]) : null;
  const unit = left ? unitLabel(left.currency) : "$1";
  const line = left && right ? winnerLine(left, right) : "Compare two foods";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#f3f0e6",
          color: "#141414",
          padding: "48px",
        }}
      >
        <div style={{ display: "flex", fontSize: 28, letterSpacing: 3 }}>PROTH!NK</div>
        <div style={{ display: "flex", marginTop: 24, fontSize: 42, fontWeight: 800, lineHeight: 1.1 }}>{line}</div>
        <div style={{ display: "flex", marginTop: 36, gap: 24 }}>
          <Score name={left?.name ?? ""} score={left ? formatProteinPerUsd(localScore(left)) : "—"} unit={unit} />
          <Score name={right?.name ?? ""} score={right ? formatProteinPerUsd(localScore(right)) : "—"} unit={unit} />
        </div>
      </div>
    ),
    { ...size },
  );
}

function Score({ name, score, unit }: { name: string; score: string; unit: string }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "520px",
        border: "4px solid #141414",
        background: "#fffdf8",
        padding: "24px",
      }}
    >
      <div style={{ display: "flex", fontSize: 28, lineHeight: 1.2 }}>{name}</div>
      <div style={{ display: "flex", marginTop: 16, fontSize: 72, fontWeight: 800, background: "#dff25a" }}>{score}</div>
      <div style={{ display: "flex", marginTop: 8, fontSize: 22 }}>{`g protein per ${unit}`}</div>
    </div>
  );
}
