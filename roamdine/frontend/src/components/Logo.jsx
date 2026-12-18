const BG = 'var(--logo-bg, #ece5d6)';
// Compact mark: ring + location pin (used in navbar / sidebars)
export function LogoMark({ size = 40 }) {
  return (
    <svg className="logomark" width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round"><path d="M9 34A43 43 0 0 1 91 34" /><path d="M9 66A43 43 0 0 0 91 66" /></g>
      <path d="M50 79C50 79 30 60 30 46A20 20 0 0 1 70 46C70 60 50 79 50 79Z" fill="currentColor" />
      <circle cx="50" cy="46" r="10" fill={BG} /><path d="M46 41v6a2 2 0 0 0 4 0v-6M48 41v14M54 55V41c3 2 4 8 0 11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
// Full badge (ring + pin + wordmark + tagline), inspired by a lit lounge sign
export function LogoBadge({ size = 140 }) {
  return (
    <svg className="logobadge" width={size} height={size} viewBox="0 0 400 400" role="img" aria-label="RoamDine">
      <g fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round"><path d="M33.7 164.7A170 170 0 0 1 366.3 164.7" /><path d="M38.3 252.5A170 170 0 0 0 361.7 252.5" /></g>
      <path d="M200 150C200 150 150 112 150 88A50 50 0 0 1 250 88C250 112 200 150 200 150Z" fill="currentColor" /><circle cx="200" cy="88" r="31" fill={BG} />
      <g fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round"><path d="M188 72v12a4 4 0 0 0 8 0V72M192 72v34" /><path d="M208 106V72c7 4 9 16 0 24" /></g>
      <text x="200" y="222" textAnchor="middle" fill="currentColor" fontFamily="Inter, Arial Black, Arial, sans-serif" fontWeight="900" fontSize="58" textLength="290" lengthAdjust="spacingAndGlyphs">ROAMDINE</text>
      <text x="200" y="246" textAnchor="middle" fill="currentColor" fontFamily="Inter, Arial, sans-serif" fontSize="13" letterSpacing="6">— TABLE BOOKING —</text>
      <text x="200" y="283" textAnchor="middle" fill="currentColor" fontFamily="Inter, Arial, sans-serif" fontSize="14" letterSpacing="2.5">DISCOVER · BOOK · DINE</text>
    </svg>
  );
}
