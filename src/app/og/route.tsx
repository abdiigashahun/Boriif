import { ImageResponse } from "next/og";
import { getDictionary } from "@/i18n";

export async function GET() {
  const dict = getDictionary("om");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background:
            "linear-gradient(135deg, #1b1917 0%, #292524 60%, #7c2d12 100%)",
          color: "#faf8f5",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            fontSize: 28,
            fontWeight: 700,
            color: "#ea8c44",
          }}
        >
          {dict.brand.name}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 800,
              lineHeight: 1.15,
              maxWidth: "980px",
            }}
          >
            {dict.home.heroTitle}
          </div>
          <div
            style={{
              fontSize: 28,
              color: "#d6cfc2",
              maxWidth: "900px",
              lineHeight: 1.4,
            }}
          >
            {dict.brand.tagline}
          </div>
        </div>

        <div style={{ fontSize: 22, color: "#b8b0a4" }}>
          {dict.home.heroBadge}
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
