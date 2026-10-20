import { Banner } from "@/components/ds/Banner";
import { Button } from "@/components/ds/Button";

/** Placeholder <main> while data loads. */
export function ScreenLoading() {
  return (
    <main aria-busy="true" style={{ flex: "999 1 560px" }}>
      <span className="th-sr">Wczytywanie…</span>
    </main>
  );
}

/** <main> with a retry when data failed to load. */
export function ScreenError({ onRetry }: { onRetry: () => void }) {
  return (
    <main style={{ flex: "999 1 560px", padding: "32px 40px" }}>
      <Banner tone="neutral">Nie udało się wczytać danych.</Banner>
      <Button variant="text" onClick={onRetry}>
        Spróbuj ponownie
      </Button>
    </main>
  );
}
