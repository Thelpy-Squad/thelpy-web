import type { Metadata } from "next";
import { NotesScreen } from "@/features/notes/NotesScreen";

export const metadata: Metadata = { title: "Notatki" };

export default function Page() {
  return <NotesScreen />;
}
