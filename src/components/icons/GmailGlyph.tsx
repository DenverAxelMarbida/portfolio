/**
 * Monochrome envelope-M glyph for the footer mail link. Stroke follows the
 * inherited `currentColor` (no hue of its own) and the whole node is
 * `aria-hidden`: the link's `aria-label` carries the accessible name.
 * Sized to 24px by `.footer-icon-link svg` in global.css.
 */
export function GmailGlyph() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
      <path d="M3 6.5 12 13.5 21 6.5" />
      <path d="M3 6.5v11" />
      <path d="M21 6.5v11" />
    </svg>
  );
}
