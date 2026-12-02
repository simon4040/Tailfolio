import { ImageResponse } from "next/og";
import { LogoMark } from "@/components/brand/logo";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// iOS applies its own rounded mask, so the mark bleeds to the edges.
export default function AppleIcon() {
  return new ImageResponse(<div style={{ display: "flex" }}>{LogoMark({ size: 180, id: "apple", variant: "bleed", detail: false })}</div>, size);
}
