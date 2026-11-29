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
            gap: "16px",
            fontSize: 32,
            fontWeight: 700,
            color: "#ea8c44",
          }}
        >
          <svg width="48" height="48" viewBox="0 0 64 64" fill="none">
            <path
              d="M12 33C6.5 33 4 28.5 6.5 24C8 21.2 10.8 19.6 13.5 19.2C14.8 13.6 20 10 26 10.5C28 8.4 30.8 7.5 33.6 8C37.2 8.6 39.8 10.6 41.2 13C45.8 12.2 50.8 14.8 52.6 19.4C56.2 20.4 59 23.6 58.6 27.6C58.2 31.2 55 33.4 51 33.4C45.5 33.4 41.5 31.8 37.5 31.8C34.2 31.8 30 31.8 26.5 31.8C22 31.8 17.5 33 12 33Z"
              fill="#22c55e"
            />
            <path
              d="M20 53C24.5 51.5 27.5 49.5 28.5 44.5L29 36.5L21 29.5M44 53C39.5 51.5 36.5 49.5 35.5 44.5L35 36.5L43 29.5M32 52V28"
              stroke="#ea8c44"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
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
