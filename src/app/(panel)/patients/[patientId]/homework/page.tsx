import type { Metadata } from "next";

export const metadata: Metadata = { title: "Zadania domowe" };

// PLACEHOLDER (foundation). Package H5 replaces this whole file.
export default function Page() {
  return (
    <main style={{ flex: "999 1 560px", padding: "32px 40px" }}>
      <h1 className="display" style={{ margin: 0 }}>
        Zadania domowe
      </h1>
      <p className="body">TODO H5</p>
    </main>
  );
}
