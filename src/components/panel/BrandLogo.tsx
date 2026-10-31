import Image from "next/image";
import logoOnDark from "@/assets/brand/thelpy-logo-on-dark.png";
import logo from "@/assets/brand/thelpy-logo.png";

/** Thelpy logo; switches to the on-dark variant in dark mode (CSS in panel.css). */
export function BrandLogo({ width, isMark = false }: { width: number; isMark?: boolean }) {
  const height = Math.round((width * logo.height) / logo.width);
  const style = { width: `${width}px`, height: "auto", display: "block" } as const;
  return (
    <>
      <Image className="t-logo-light" src={logo} alt="Thelpy" width={width} height={height} style={style} priority />
      <Image className="t-logo-dark" src={logoOnDark} alt="Thelpy" width={width} height={height} style={style} priority />
    </>
  );
}
