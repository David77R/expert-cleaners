import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { RECEIPT_COPY, type ReceiptData } from "@/domain/booking-receipt";
import { brandIcon, type Brand } from "@/domain/companies";
import { DEFAULT_BRAND_COLOR, DEFAULT_RAIL_COLOR } from "@/domain/company-form";
import { formatMoney } from "@/domain/invoice";

const WIDTH = 1080;
const FONT_DIR = join(process.cwd(), "src/server/fonts");

let fonts: Promise<[Buffer, Buffer]> | null = null;

function loadFonts() {
  fonts ??= Promise.all([
    readFile(join(FONT_DIR, "ibm-plex-sans-400.woff")),
    readFile(join(FONT_DIR, "ibm-plex-sans-700.woff")),
  ]);
  return fonts;
}

async function loadLogo(origin: string, brand: Brand): Promise<string | null> {
  try {
    const response = await fetch(new URL(brandIcon(brand, "icon-512.png"), origin), { cache: "force-cache" });
    if (!response.ok) return null;
    const bytes = Buffer.from(await response.arrayBuffer());
    return `data:image/png;base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}

function receiptHeight(receipt: ReceiptData, hasContact: boolean) {
  const lines = receipt.lines.reduce((total, line) => total + 96 + line.details.length * 40, 0);
  return 1060 + lines + (hasContact ? 120 : 0);
}

export async function renderReceiptImage(receipt: ReceiptData, brand: Brand, origin: string) {
  const copy = RECEIPT_COPY[receipt.locale];
  const [[regular, bold], logo] = await Promise.all([loadFonts(), loadLogo(origin, brand)]);
  const accent = brand.theme["--brand"] ?? DEFAULT_BRAND_COLOR;
  const rail = brand.theme["--rail"] ?? DEFAULT_RAIL_COLOR;
  const contact = [brand.contact.phone, brand.contact.email].filter((value) => value.trim() !== "");
  const muted = "#6e747c";
  const ink = "#151a21";

  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: "#f4f5f7" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 32,
          padding: "56px 64px",
          background: rail,
          borderBottom: `10px solid ${accent}`,
        }}
      >
        {logo && <img src={logo} width={128} height={128} alt="" style={{ borderRadius: 28, background: "#ffffff" }} />}
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ fontSize: 46, fontWeight: 700, color: "#ffffff" }}>{brand.shortName}</div>
          <div style={{ fontSize: 26, color: "rgba(255,255,255,0.72)", marginTop: 4 }}>{brand.location.label}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
          <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: 3, color: accent }}>{copy.heading}</div>
          <div style={{ fontSize: 34, fontWeight: 700, color: "#ffffff", marginTop: 6 }}>{receipt.code}</div>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", padding: "52px 64px 0", flex: 1 }}>
        <div style={{ fontSize: 40, fontWeight: 700, color: ink }}>
          {copy.hello(receipt.firstName || receipt.customerName)}
        </div>

        <div
          style={{
            display: "flex",
            marginTop: 36,
            padding: "32px 36px",
            borderRadius: 28,
            background: "#ffffff",
            border: `3px solid ${accent}`,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", flex: 3 }}>
            <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: 2, color: accent }}>
              {copy.date.toUpperCase()}
            </div>
            <div style={{ fontSize: 34, fontWeight: 700, color: ink, marginTop: 8 }}>{receipt.dateLabel}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 2, alignItems: "flex-end" }}>
            <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: 2, color: accent }}>
              {copy.time.toUpperCase()}
            </div>
            <div style={{ fontSize: 34, fontWeight: 700, color: ink, marginTop: 8 }}>{receipt.timeLabel}</div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: 40 }}>
          <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: 2, color: muted }}>
            {copy.address.toUpperCase()}
          </div>
          <div style={{ fontSize: 32, color: ink, marginTop: 10 }}>{receipt.address}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: 40 }}>
          <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: 2, color: muted }}>
            {copy.services.toUpperCase()}
          </div>
          {receipt.lines.map((line, index) => (
            <div
              key={index}
              style={{
                display: "flex",
                flexDirection: "column",
                padding: "24px 0",
                borderBottom: "2px solid #e3e1da",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <div style={{ fontSize: 36, fontWeight: 700, color: ink }}>{line.name}</div>
                <div style={{ fontSize: 36, fontWeight: 700, color: ink }}>{formatMoney(line.priceCents)}</div>
              </div>
              {line.details.map((detail, detailIndex) => (
                <div key={detailIndex} style={{ fontSize: 27, color: muted, marginTop: 8 }}>
                  {detail}
                </div>
              ))}
            </div>
          ))}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 36 }}>
          <div
            style={{
              display: "flex",
              padding: "12px 22px",
              borderRadius: 999,
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: 1,
              color: receipt.paid ? "#1e824c" : accent,
              border: `3px solid ${receipt.paid ? "#1e824c" : accent}`,
            }}
          >
            {receipt.paid ? copy.paid : copy.pending}
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
            <div style={{ fontSize: 26, fontWeight: 700, color: muted }}>{copy.total.toUpperCase()}</div>
            <div style={{ fontSize: 64, fontWeight: 700, color: ink }}>{formatMoney(receipt.priceCents)}</div>
          </div>
        </div>

        {contact.length > 0 && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              marginTop: 44,
              padding: "26px 32px",
              borderRadius: 24,
              background: "#ffffff",
            }}
          >
            <div style={{ fontSize: 26, fontWeight: 700, color: ink }}>{copy.contact}</div>
            <div style={{ fontSize: 28, color: muted, marginTop: 6 }}>{contact.join("  ·  ")}</div>
          </div>
        )}
      </div>

      <div style={{ display: "flex", justifyContent: "center", padding: "40px 64px 52px" }}>
        <div style={{ fontSize: 26, color: muted }}>{copy.thanks(brand.name)}</div>
      </div>
    </div>,
    {
      width: WIDTH,
      height: receiptHeight(receipt, contact.length > 0),
      fonts: [
        { name: "Plex", data: regular, weight: 400, style: "normal" },
        { name: "Plex", data: bold, weight: 700, style: "normal" },
      ],
    },
  );
}
