import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Nie ma takiej strony" };

export default function NotFound() {
  return (
    <main
      style={{
        minHeight: "100vh",
        boxSizing: "border-box",
        padding: "64px 24px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "12px",
        background: "var(--background)",
        color: "var(--text-primary)",
        fontFamily: "var(--font-sans)",
      }}
    >
      <h1 className="headline" style={{ margin: 0 }}>
        Nie ma takiej strony
      </h1>
      <Link href="/patients" className="label t-crumb">
        Pacjenci
      </Link>
    </main>
  );
}
