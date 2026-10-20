/** Joins truthy class names with a space (port of bundle.js `cx`). */
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
