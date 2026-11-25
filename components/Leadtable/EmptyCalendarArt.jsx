'use client';
// A small friendly calendar "emoji" for empty lists. mood: 'sleepy' (nothing ahead), 'done' (nothing completed yet),
// 'happy' (nothing missed). Pure SVG, no images; looks right on light and dark backgrounds.
const EmptyCalendarArt = ({ mood = 'sleepy', size = 120 }) => {
  const ink = '#1e3a8a';
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-hidden="true" focusable="false">
      <circle cx="60" cy="62" r="52" fill="#dbeafe" opacity="0.7" />
      {/* calendar */}
      <rect x="26" y="30" width="68" height="62" rx="12" fill="#ffffff" stroke="#93c5fd" strokeWidth="3" />
      <path d="M26 46c0-8 4-16 12-16h44c8 0 12 8 12 16v2H26v-2z" fill="#3b82f6" />
      <rect x="42" y="22" width="7" height="16" rx="3.5" fill="#1d4ed8" />
      <rect x="71" y="22" width="7" height="16" rx="3.5" fill="#1d4ed8" />

      {mood === 'sleepy' && (
        <>
          <path d="M44 66q5 5 10 0" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" />
          <path d="M66 66q5 5 10 0" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="60" cy="79" rx="4" ry="3.2" fill={ink} opacity="0.85" />
          <circle cx="42" cy="75" r="3.6" fill="#fda4af" opacity="0.7" />
          <circle cx="78" cy="75" r="3.6" fill="#fda4af" opacity="0.7" />
          <text x="86" y="30" fontSize="13" fontWeight="700" fill="#60a5fa" fontFamily="system-ui, sans-serif">z</text>
          <text x="96" y="20" fontSize="10" fontWeight="700" fill="#93c5fd" fontFamily="system-ui, sans-serif">z</text>
        </>
      )}

      {mood === 'done' && (
        <>
          <path d="M44 68q5-7 10 0" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" />
          <path d="M66 68q5-7 10 0" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" />
          <path d="M50 77q10 10 20 0" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" />
          <circle cx="88" cy="88" r="13" fill="#22c55e" stroke="#ffffff" strokeWidth="3" />
          <path d="M82 88l4.5 4.5L95 83" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}

      {mood === 'happy' && (
        <>
          <circle cx="49" cy="67" r="3.6" fill={ink} />
          <circle cx="71" cy="67" r="3.6" fill={ink} />
          <path d="M48 76q12 12 24 0z" fill={ink} />
          <path d="M54 80q6 4 12 0" fill="none" stroke="#fda4af" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="41" cy="75" r="3.6" fill="#fda4af" opacity="0.7" />
          <circle cx="79" cy="75" r="3.6" fill="#fda4af" opacity="0.7" />
          {/* sparkles */}
          <path d="M96 30l2.2 5.8L104 38l-5.8 2.2L96 46l-2.2-5.8L88 38l5.8-2.2z" fill="#fbbf24" />
          <path d="M20 52l1.6 4.2L26 58l-4.4 1.8L20 64l-1.6-4.2L14 58l4.4-1.8z" fill="#fbbf24" opacity="0.9" />
          <circle cx="100" cy="64" r="2.4" fill="#60a5fa" />
          <circle cx="18" cy="84" r="2.4" fill="#60a5fa" />
        </>
      )}
    </svg>
  );
};

export default EmptyCalendarArt;
