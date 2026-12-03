import { ImageResponse } from "next/og";
import { LogoMark } from "@/components/brand/logo";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_ALT = "Tailfolio: every token you hold, every token worth finding";

const HEADLINE_A = "Every token you hold.";
const HEADLINE_B = "Every token worth finding.";
const CHIPS = ["Portfolio", "Long Tail Radar", "Watchlist and alerts", "AI assistant"];
const BRAND = "Tailfolio";

/** Fetches a Google Font subset (TTF) for the characters we draw. Falls back to the default font on failure. */
export async function loadFont(family: string, weight: number, text: string) {
  try {
    const cssUrl = `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@${weight}&text=${encodeURIComponent(text)}`;
    const css = await (await fetch(cssUrl)).text();
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    if (!url) return null;
    const res = await fetch(url);
    return res.ok ? { name: family, data: await res.arrayBuffer(), weight: weight as 400 | 500 | 700, style: "normal" as const } : null;
  } catch {
    return null;
  }
}

export async function renderOgCard(): Promise<ImageResponse> {
  const display = `${HEADLINE_A}${HEADLINE_B}${BRAND}`;
  const body = CHIPS.join("") + "Solana mainnet · Powered by CoinGecko API";
  const fonts = (await Promise.all([loadFont("Space Grotesk", 700, display), loadFont("Inter", 500, body)])).filter(
    (f): f is NonNullable<typeof f> => f !== null,
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          position: "relative",
          padding: "68px 76px",
          color: "#f5f5f7",
          fontFamily: "Inter, sans-serif",
          backgroundColor: "#08080a",
          backgroundImage:
            "radial-gradient(60% 70% at 12% 0%, rgba(153,69,255,0.34), rgba(8,8,10,0) 70%), radial-gradient(50% 60% at 95% 8%, rgba(20,241,149,0.20), rgba(8,8,10,0) 70%)",
        }}
      >
        {/* Decorative price curve along the bottom edge */}
        <svg width="1200" height="260" viewBox="0 0 1200 260" fill="none" style={{ position: "absolute", left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="og-line" x1="0" y1="0" x2="1200" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#a45cff" />
              <stop offset="0.55" stopColor="#5f8bff" />
              <stop offset="1" stopColor="#14f195" />
            </linearGradient>
            <linearGradient id="og-area" x1="0" y1="0" x2="0" y2="260" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#14f195" stopOpacity="0.16" />
              <stop offset="1" stopColor="#14f195" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M0 200 C110 176 190 214 310 170 S500 96 620 130 S810 70 930 92 S1110 36 1200 52 V260 H0 Z" fill="url(#og-area)" />
          <path d="M0 200 C110 176 190 214 310 170 S500 96 620 130 S810 70 930 92 S1110 36 1200 52" stroke="url(#og-line)" strokeWidth="4" strokeLinecap="round" />
          <circle cx="1200" cy="52" r="7" fill="#14f195" />
        </svg>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            {LogoMark({ size: 92, id: "og" })}
            <div style={{ display: "flex", fontFamily: "Space Grotesk, Inter, sans-serif", fontSize: 58, fontWeight: 700, letterSpacing: "-0.04em" }}>
              <span>Tail</span>
              <span style={{ color: "#6fe3c4", marginLeft: -6 }}>folio</span>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              padding: "10px 22px",
              borderRadius: 999,
              border: "1.5px solid rgba(255,255,255,0.16)",
              backgroundColor: "rgba(255,255,255,0.05)",
              fontSize: 22,
              color: "#c9c9d1",
            }}
          >
            Solana mainnet
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", fontFamily: "Space Grotesk, Inter, sans-serif", fontWeight: 700, fontSize: 82, lineHeight: 1.04, letterSpacing: "-0.04em" }}>
          <span>{HEADLINE_A}</span>
          <span style={{ color: "#8fb4ff" }}>{HEADLINE_B}</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          {CHIPS.map((chip) => (
            <div
              key={chip}
              style={{
                display: "flex",
                padding: "12px 24px",
                borderRadius: 999,
                border: "1.5px solid rgba(255,255,255,0.16)",
                backgroundColor: "rgba(10,10,14,0.92)",
                fontSize: 24,
                fontWeight: 500,
                color: "#e4e4ea",
              }}
            >
              {chip}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: fonts.length ? fonts : undefined },
  );
}
