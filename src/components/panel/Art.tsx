/** T02-pusty illustration (160×120), verbatim from the mockup. */
export function EmptyPatientsArt() {
  return (
    <svg width="160" height="120" viewBox="0 0 160 120" aria-hidden="true">
      <circle cx="62" cy="64" r="44" fill="#d3ebe6" />
      <circle cx="108" cy="52" r="30" fill="#e7e0d2" />
      <path d="M80 92c0-26 14-44 34-50-4 22-16 40-34 50z" fill="#9dbfa4" />
      <path d="M80 92c-2-18-10-30-24-36 2 16 10 28 24 36z" fill="#a9d5ce" />
      <circle cx="40" cy="30" r="5" fill="#f2b98a" />
    </svg>
  );
}

/** T06-zablokowany illustration (240×200) with the padlock, verbatim from the mockup. */
export function SessionLockedArt() {
  return (
    <svg width="240" height="200" viewBox="0 0 240 200" aria-hidden="true" style={{ flex: "none" }}>
      <circle cx="104" cy="104" r="80" fill="#d3ebe6" />
      <circle cx="176" cy="70" r="40" fill="#e7e0d2" />
      <circle cx="58" cy="44" r="10" fill="#f2b98a" />
      <path d="M150 176c0-34 18-58 46-66-6 30-22 54-46 66z" fill="#9dbfa4" />
      <path d="M150 176c-2-22-12-38-30-46 2 20 12 36 30 46z" fill="#a9d5ce" />
      <rect x="74" y="90" width="64" height="54" rx="14" fill="#24675f" />
      <path d="M88 90v-12a18 18 0 0 1 36 0v12" fill="none" stroke="#24675f" strokeWidth="9" strokeLinecap="round" />
      <circle cx="106" cy="113" r="6" fill="#d3ebe6" />
      <rect x="103" y="116" width="6" height="14" rx="3" fill="#d3ebe6" />
    </svg>
  );
}
