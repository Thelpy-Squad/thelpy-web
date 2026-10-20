import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import type { ReactNode } from "react";
import "@/styles/tokens.css";
import "@/styles/ds.css";
import "@/styles/panel.css";
import { Providers } from "./providers";

const figtree = Figtree({
  weight: ["400", "500", "600"],
  subsets: ["latin", "latin-ext"],
  variable: "--font-figtree",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Thelpy – panel terapeuty", template: "%s · Thelpy" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pl" className={figtree.variable}>
      <head>
        {/* display=block on purpose: icon ligature names must never flash as text. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font, @next/next/google-font-display */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,300,0..1,0&display=block"
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
