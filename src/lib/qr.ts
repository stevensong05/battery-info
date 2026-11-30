import QRCode from "qrcode";
import type { SiteSettings } from "./types";

export function currentPublicBaseUrl(): string {
  return window.location.href.split("#")[0];
}

export function normalizedBaseUrl(value: string): string {
  return value.trim().replace(/#.*$/, "").replace(/\/+$/, "");
}

export function getBeijingDateParts(date = new Date()): {
  year: string;
  month: string;
} {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);
  return {
    year: parts.find((part) => part.type === "year")?.value ?? "",
    month: parts.find((part) => part.type === "month")?.value ?? "",
  };
}

export function getCurrentBatch(
  prefix: string,
  date = new Date(),
): string {
  const { year, month } = getBeijingDateParts(date);
  const cleanPrefix =
    prefix.replace(/[^a-z0-9-]/gi, "").toUpperCase().slice(0, 8) || "B";
  return `${cleanPrefix}${year}${month}`;
}

export function getBatchMonthLabel(date = new Date()): string {
  const { year, month } = getBeijingDateParts(date);
  return `${year}-${month}`;
}

export function productPublicUrl(
  settings: SiteSettings,
  slug: string,
  batch = getCurrentBatch(settings.batchPrefix),
): string {
  const base =
    normalizedBaseUrl(settings.publicBaseUrl) || currentPublicBaseUrl();
  return `${base}/#/p/${encodeURIComponent(slug)}/${encodeURIComponent(batch)}`;
}

export async function qrSvgDataUrl(
  value: string,
  size = 280,
): Promise<string> {
  const svg = await QRCode.toString(value, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 1,
    width: size,
    color: {
      dark: "#111111",
      light: "#ffffff",
    },
  });
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function downloadText(
  content: string,
  filename: string,
  type: string,
): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export async function downloadQrSvg(
  value: string,
  filename: string,
): Promise<void> {
  const svg = await QRCode.toString(value, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 2,
    width: 1000,
    color: {
      dark: "#111111",
      light: "#ffffff",
    },
  });
  downloadText(svg, filename, "image/svg+xml");
}
