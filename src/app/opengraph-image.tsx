import { ImageResponse } from "next/og";

export const alt = "ProTh!nk — protein per dollar";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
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
          padding: "64px",
        }}
      >
        <div style={{ display: "flex", fontSize: 28, letterSpacing: 4 }}>PROTEIN PER DOLLAR</div>
        <div style={{ display: "flex", fontSize: 120, fontWeight: 800, lineHeight: 0.9 }}>
          ProTh<span style={{ color: "#ff4b2b" }}>!</span>nk
        </div>
        <div style={{ display: "flex", fontSize: 36 }}>
          The foods that buy the most protein per $1.
        </div>
      </div>
    ),
    { ...size },
  );
}
