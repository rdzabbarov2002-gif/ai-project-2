import { ImageResponse } from "next/og";
import { site } from "@/config/site";

/**
 * The link preview image (Open Graph and X) for every page — the pages
 * name it through config/site.ts. Built once, at build time, in the brand
 * colors (config/design-tokens.md).
 */
export const alt = site.title;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px 80px",
        background: "#1E56E0",
        color: "#FFFFFF",
      }}
    >
      <div style={{ display: "flex", fontSize: 34, fontWeight: 600, opacity: 0.85 }}>
        {site.name}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div
          style={{ fontSize: 70, fontWeight: 700, lineHeight: 1.06, letterSpacing: -2 }}
        >
          Weekly SMM campaigns built on your client&apos;s Brand Brain.
        </div>
        <div style={{ fontSize: 32, opacity: 0.88 }}>
          Anti-AI Brand Editor · Anti-repetition memory · No-login Client Approval link.
        </div>
      </div>
      <div style={{ display: "flex", fontSize: 28, opacity: 0.85 }}>
        Brand Brain → Weekly Campaign Agent → Client Approval
      </div>
    </div>,
    size,
  );
}
