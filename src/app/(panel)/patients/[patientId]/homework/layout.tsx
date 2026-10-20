import type { ReactNode } from "react";
import { HomeworkScreen } from "@/features/homework/HomeworkScreen";

export default function HomeworkLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <HomeworkScreen />
      {children}
    </>
  );
}
