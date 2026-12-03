import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";

const COLORS = ["#9945ff", "#14f195", "#38bdf8", "#f472b6", "#fbbf24"];

const num = (v: string | null): number | null => {
  if (v == null) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/**
 * Renders a 1200×630 share image. Everything comes from query params (no wallet data is
 * fetched here), so users choose what to reveal (for example, omit `v` to hide the balance).
 *   v = total USD (optional) · c = 24h change % · h = "SOL:62.1,JUP:20" · a = short address
 */
export function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const value = num(sp.get("v"));
  const change = num(sp.get("c")) ?? 0;
  const address = (sp.get("a") ?? "").replace(/[^A-Za-z0-9….]/g, "").slice(0, 12);
  const rows = (sp.get("h") ?? "")
    .split(",")
    .slice(0, 5)
    .map((entry) => {
      const [symbol = "", pct = "0"] = entry.split(":");
      return { symbol: symbol.replace(/[^A-Za-z0-9]/g, "").slice(0, 8) || "?", pct: Math.min(100, Math.max(0, Number(pct) || 0)) };
    })
    .filter((r) => r.pct > 0);

  const up = change >= 0;
  const changeColor = up ? "#34d399" : "#fb7185";
  const changeText = `${up ? "+" : "−"}${Math.abs(change).toFixed(2)}% today`;
  const headline = value != null ? `$${Math.round(value).toLocaleString("en-US")}` : `${up ? "+" : "−"}${Math.abs(change).toFixed(2)}%`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 56,
          color: "#f5f5f7",
          backgroundColor: "#08080a",
          backgroundImage:
            "radial-gradient(circle at 12% 0%, rgba(153,69,255,0.40), rgba(8,8,10,0) 55%), radial-gradient(circle at 95% 10%, rgba(20,241,149,0.26), rgba(8,8,10,0) 50%)",
        }}
      >
        {/* header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#000",
                fontSize: 26,
                fontWeight: 700,
                backgroundImage: "linear-gradient(135deg, #9945ff, #14f195)",
              }}
            >
              T
            </div>
            <div style={{ display: "flex", marginLeft: 14, fontSize: 30, fontWeight: 600 }}>Tailfolio</div>
          </div>
          {address ? (
            <div style={{ display: "flex", padding: "8px 18px", borderRadius: 999, border: "1px solid rgba(255,255,255,0.15)", color: "#9ca3af", fontSize: 22 }}>
              {address}
            </div>
          ) : null}
        </div>

        {/* body */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 24, color: "#8b8b95", letterSpacing: 3 }}>PORTFOLIO</div>
            <div style={{ display: "flex", fontSize: 104, fontWeight: 700, letterSpacing: -3, marginTop: 8 }}>{headline}</div>
            <div style={{ display: "flex", marginTop: 14 }}>
              <div style={{ display: "flex", padding: "10px 22px", borderRadius: 999, fontSize: 30, fontWeight: 600, color: changeColor, backgroundColor: up ? "rgba(52,211,153,0.14)" : "rgba(251,113,133,0.14)" }}>
                {changeText}
              </div>
            </div>
          </div>

          {rows.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", width: 430, padding: 28, borderRadius: 28, border: "1px solid rgba(255,255,255,0.10)", backgroundColor: "rgba(255,255,255,0.04)" }}>
              <div style={{ display: "flex", fontSize: 20, color: "#8b8b95", letterSpacing: 2, marginBottom: 18 }}>ALLOCATION</div>
              {rows.map((r, i) => (
                <div key={r.symbol + i} style={{ display: "flex", flexDirection: "column", marginTop: i === 0 ? 0 : 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, fontWeight: 600 }}>
                    <div style={{ display: "flex" }}>{r.symbol}</div>
                    <div style={{ display: "flex", color: "#9ca3af" }}>{`${r.pct.toFixed(1)}%`}</div>
                  </div>
                  <div style={{ display: "flex", height: 8, marginTop: 8, borderRadius: 99, backgroundColor: "rgba(255,255,255,0.08)" }}>
                    <div style={{ display: "flex", width: `${Math.max(r.pct, 2)}%`, height: 8, borderRadius: 99, backgroundColor: COLORS[i % COLORS.length] }} />
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        {/* footer */}
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, color: "#8b8b95" }}>
          <div style={{ display: "flex" }}>Every token you hold. Every token worth finding.</div>
          <div style={{ display: "flex" }}>Powered by CoinGecko API</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "cache-control": "public, max-age=3600, s-maxage=3600" } },
  );
}
