import { useEffect, useState } from "react";
import { qrSvgDataUrl } from "../lib/qr";

interface QrImageProps {
  value: string;
  className?: string;
}

export function QrImage({ value, className = "" }: QrImageProps) {
  const [src, setSrc] = useState("");

  useEffect(() => {
    let active = true;
    qrSvgDataUrl(value)
      .then((next) => {
        if (active) setSrc(next);
      })
      .catch(() => {
        if (active) setSrc("");
      });
    return () => {
      active = false;
    };
  }, [value]);

  return src ? (
    <img className={className} src={src} alt="二维码" />
  ) : (
    <span className={`qr-loading ${className}`}>QR</span>
  );
}
