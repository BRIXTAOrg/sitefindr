import { ImageResponse } from "next/og";

export const alt = "SiteFindr Guwahati — Get 1 Qualified Construction Site at ₹49 + GST";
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
        {/* Top bar */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "14px",
                height: "14px",
                borderRadius: "999px",
                background: "#38BDF8",
              }}
            />
            <span style={{ fontSize: 30, fontWeight: 800, letterSpacing: "-0.02em" }}>
              SiteFindr
            </span>
          </div>
          <div
            style={{
              display: "flex",
              padding: "10px 20px",
              borderRadius: "6px",
              border: "1px solid rgba(245, 197, 66, 0.55)",
              background: "rgba(245, 197, 66, 0.14)",
              color: "#F5C542",
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: "0.06em",
            }}
          >
            BELTOLA · PIN 781028
          </div>
        </div>

        {/* Main headline */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "18px",
            maxWidth: "980px",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 60,
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
            }}
          >
            <span>Get 1 active construction site location</span>
            <span>
              at <span style={{ color: "#F5C542" }}>₹49 + GST</span>
            </span>
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 28,
              color: "rgba(252, 252, 253, 0.8)",
              lineHeight: 1.35,
            }}
          >
            Exact Google Maps pin, construction stage & 15-day exclusive lock in Beltola (781028).
          </div>
        </div>

        {/* Bottom CTA strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,255,255,0.16)",
            paddingTop: "24px",
          }}
        >
          <span style={{ fontSize: 22, color: "rgba(252,252,253,0.75)" }}>
            Satellite-detected Guwahati leads · Delivered via Google Sheet & My Maps
          </span>
          <div
            style={{
              display: "flex",
              padding: "14px 28px",
              borderRadius: "6px",
              background: "#F5C542",
              color: "#082848",
              fontSize: 24,
              fontWeight: 800,
            }}
          >
            Get Site Now →
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}