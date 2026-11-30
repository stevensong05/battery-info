import QRCode from "qrcode";

export function currentPublicBaseUrl(): string {
  return window.location.href.split("#")[0].replace(/\/+$/, "");
}

export function productPublicUrl(slug: string): string {
  return `${currentPublicBaseUrl()}/#/p/${encodeURIComponent(slug)}`;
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
