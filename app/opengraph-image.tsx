/**
 * Link preview image: logo, headline and three proof numbers, read from the
 * evidence at build time (statically generated, no request-time data).
 * Colours echo the hero artwork: sky above, sand below.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { proofNumbers } from "./_home/home-data";

export const alt = "Tessera: verified coding tasks for AI agents, with numbers from one full run";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  const logo = `data:image/svg+xml;base64,${readFileSync(join(process.cwd(), "public", "logo.svg")).toString("base64")}`;
  const [accepted, mutants, , solved] = proofNumbers();
  const stats = [
    { value: `${accepted.value}${accepted.suffix}`, label: accepted.label },
    { value: `${mutants.value}${mutants.suffix}`, label: mutants.label },
    { value: `${solved.value}${solved.suffix}`, label: solved.label },
  ];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "linear-gradient(180deg, #0a7fc0 0%, #1b9ad6 55%, #46b8e6 78%, #d9b98a 78%, #c9a574 100%)",
          color: "white",
          padding: "56px 72px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 40, fontWeight: 600 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse needs a plain img */}
          <img src={logo} width={30} height={33} alt="" />
          tessera
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 44, fontSize: 76, fontWeight: 700, lineHeight: 1.02, letterSpacing: -1.5 }}>
          <span>Verified coding</span>
          <span>tasks for AI agents</span>
        </div>
        <div style={{ display: "flex", gap: 20, marginTop: "auto" }}>
          {stats.map((s) => (
            <div
              key={s.label}
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                padding: "18px 22px",
                borderRadius: 18,
                background: "rgba(0,0,0,0.38)",
                border: "1px solid rgba(255,255,255,0.22)",
              }}
            >
              <span style={{ fontSize: 46, fontWeight: 700 }}>{s.value}</span>
              <span style={{ fontSize: 21, opacity: 0.88, marginTop: 4 }}>{s.label}</span>
            </div>
          ))}
        </div>
      </div>
    ),
    size
  );
}
