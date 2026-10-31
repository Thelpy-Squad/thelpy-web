import Link from "next/link";
import { Icon } from "@/components/ds/Icon";

export interface CrumbProps {
  href?: string;
  label?: string;
}

/** Back link above every patient screen (defaults to "Pacjenci" -> /patients). */
export function Crumb({ href = "/patients", label = "Pacjenci" }: CrumbProps = {}) {
  return (
    <Link href={href} className="label t-crumb">
      <Icon name="arrow_back" size={20} />
      {label}
    </Link>
  );
}
