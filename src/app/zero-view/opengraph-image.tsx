import { ImageResponse } from "next/og";

export const alt = "SiteFindr | Active Construction Sites in Guwahati & Assam";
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
          padding: "56px 64px",
          background: "linear-gradient(135deg, #07090C 0%, #082848 65%, #0D263C 100%)",
          color: "#FCFCFD",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <div
            style={{
              width: "16px",
              height: "16px",
              borderRadius: "999px",
              background: "#38BDF8",
            }}
          />
          <span style={{ fontSize: 32, fontWeight: 800, letterSpacing: "-0.02em" }}>
            SiteFindr
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "960px" }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 58,
              fontWeight: 800,
              lineHeight: 1.1,
              letterSpacing: "-0.03em",
            }}
          >
            <span>Active Construction Sites</span>
            <span style={{ color: "#38BDF8" }}>Across Guwahati & Assam</span>
          </div>
          <div style={{ display: "flex", fontSize: 26, color: "rgba(252, 252, 253, 0.78)" }}>
            Satellite-detected projects by pin code, build stage & 15-to-30-day exclusive buyer lock.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(255,255,255,0.16)",
            paddingTop: "24px",
            fontSize: 22,
            color: "rgba(252,252,253,0.7)",
          }}
        >
          <span>sitefindr.dulfercement.co.in</span>
          <span style={{ color: "#F5C542", fontWeight: 700 }}>Guwahati · Northeast India</span>
        </div>
      </div>
    ),
    { ...size }
  );
}