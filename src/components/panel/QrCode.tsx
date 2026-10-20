"use client";

import QRCode from "qrcode";
import { useMemo } from "react";

/** A real QR code (error correction M) as one SVG path; the 12px white frame around it is the quiet zone. */
export function QrCode({ value, label, size = 164 }: { value: string; label: string; size?: number }) {
  const { n, d } = useMemo(() => {
    const qr = QRCode.create(value, { errorCorrectionLevel: "M" });
    const count = qr.modules.size;
    let path = "";
    for (let y = 0; y < count; y++) {
      for (let x = 0; x < count; x++) {
        if (qr.modules.get(y, x)) path += `M${x} ${y}h1v1h-1z`;
      }
    }
    return { n: count, d: path };
  }, [value]);
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${n} ${n}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
      style={{ display: "block" }}
    >
      <path d={d} fill="#252c31" />
    </svg>
  );
}
