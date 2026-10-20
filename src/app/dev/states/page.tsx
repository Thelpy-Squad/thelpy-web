import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DevStatesScreen } from "./DevStatesScreen";

export const metadata: Metadata = { title: "Stany makiet (dev)" };

/** Dev-only index of every mockup state. Mock mode only. */
export default function DevStatesPage() {
  if (process.env.NEXT_PUBLIC_API_MODE === "http") notFound();
  return <DevStatesScreen />;
}
