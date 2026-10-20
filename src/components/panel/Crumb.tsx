import Link from "next/link";
import { Icon } from "@/components/ds/Icon";

/** Back link "Pacjenci" above every patient screen. */
export function Crumb() {
  return (
    <Link href="/patients" className="label t-crumb">
      <Icon name="arrow_back" size={20} />
      Pacjenci
    </Link>
  );
}
