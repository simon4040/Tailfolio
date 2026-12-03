import { OG_SIZE } from "@/lib/og-card";
import { renderTokenOg } from "@/lib/token-og";

export const alt = "Token price, risk check and chart on Tailfolio";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return renderTokenOg(id);
}
