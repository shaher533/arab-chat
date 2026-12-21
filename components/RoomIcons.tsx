// أيقونات الغرفة (مرسومة بالكود)
type P = { size?: number; className?: string };

export const SpeakerIcon = ({ size = 40, muted = false }: P & { muted?: boolean }) => (
  <svg viewBox="0 0 48 48" width={size} height={size}>
    <path d="M6 18 H13 L22 10 V38 L13 30 H6Z" fill="#4a9ad8" stroke="#2f6ea8" strokeWidth="2" strokeLinejoin="round" />
    {muted ? (
      <path d="M29 18 L41 30 M41 18 L29 30" stroke="#d33" strokeWidth="3.5" strokeLinecap="round" />
    ) : (
      <>
        <path d="M28 18 Q32 24 28 30" stroke="#2f6ea8" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M33 13 Q41 24 33 35" stroke="#2f6ea8" strokeWidth="3" fill="none" strokeLinecap="round" />
      </>
    )}
  </svg>
);

export const UsersIcon = ({ size = 40 }: P) => (
  <svg viewBox="0 0 48 48" width={size} height={size}>
    <circle cx="13" cy="20" r="6" fill="#a8c24a" stroke="#fff" strokeWidth="1.8" />
    <path d="M2 40 C2 28 24 28 24 40Z" fill="#a8c24a" stroke="#fff" strokeWidth="1.8" />
    <circle cx="35" cy="20" r="6" fill="#a8c24a" stroke="#fff" strokeWidth="1.8" />
    <path d="M24 40 C24 28 46 28 46 40Z" fill="#a8c24a" stroke="#fff" strokeWidth="1.8" />
    <circle cx="24" cy="14" r="7.5" fill="#c4d85c" stroke="#fff" strokeWidth="2" />
    <path d="M10 42 C10 27 38 27 38 42Z" fill="#c4d85c" stroke="#fff" strokeWidth="2" />
  </svg>
);

export const BubbleIcon = ({ size = 40 }: P) => (
  <svg viewBox="0 0 48 48" width={size} height={size}>
    <rect x="16" y="6" width="28" height="22" rx="3" fill="#cfcfcf" />
    <path d="M4 12 H34 V34 H16 L8 42 V34 H4Z" fill="#f5a31a" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

export const MenuIcon = ({ size = 40 }: P) => (
  <svg viewBox="0 0 48 48" width={size} height={size}>
    {[10, 19, 28, 37].map((y) => (
      <rect key={y} x="5" y={y} width="38" height="5" rx="2.5" fill="#fff" stroke="#999" strokeWidth="1" />
    ))}
  </svg>
);

export const MicIcon = ({ size = 44, off = false, live = false }: P & { off?: boolean; live?: boolean }) => (
  <svg viewBox="0 0 48 48" width={size} height={size}>
    <rect x="17" y="5" width="14" height="25" rx="7" fill={live ? "#3bb54a" : "#8fc54a"} stroke="#fff" strokeWidth="2" />
    <path d="M10 22 C10 36 38 36 38 22" fill="none" stroke="#e6e6e6" strokeWidth="3.5" strokeLinecap="round" />
    <path d="M24 34 V42 M16 42 H32" stroke="#e6e6e6" strokeWidth="3.5" strokeLinecap="round" />
    {off && <path d="M8 40 L40 8" stroke="#d33" strokeWidth="4" strokeLinecap="round" />}
  </svg>
);

export const DotsIcon = ({ size = 44 }: P) => (
  <svg viewBox="0 0 48 48" width={size} height={size}>
    <circle cx="24" cy="24" r="21" fill="#5db8e8" stroke="#fff" strokeWidth="2.5" />
    {[14, 24, 34].map((x) => (
      <circle key={x} cx={x} cy="24" r="3.6" fill="#fff" stroke="#3f8fc0" strokeWidth="1.2" />
    ))}
  </svg>
);

export const SmileIcon = ({ size = 44 }: P) => (
  <svg viewBox="0 0 48 48" width={size} height={size}>
    <circle cx="24" cy="24" r="21" fill="#f7c826" stroke="#fff" strokeWidth="2.5" />
    <circle cx="17" cy="19" r="3" fill="#6a4a1a" />
    <circle cx="31" cy="19" r="3" fill="#6a4a1a" />
    <path d="M11 28 Q24 42 37 28Z" fill="#fff" stroke="#6a4a1a" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

export const SendIcon = ({ size = 44 }: P) => (
  <svg viewBox="0 0 48 48" width={size} height={size}>
    <path d="M6 8 H42 V32 H22 L12 42 V32 H6Z" fill="#78c043" stroke="#fff" strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M24 28 V13 M17 20 L24 12 L31 20" stroke="#fff" strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const SaveIcon = ({ size = 40, dim = false }: P & { dim?: boolean }) => (
  <svg viewBox="0 0 48 48" width={size} height={size} opacity={dim ? 0.35 : 1}>
    <path d="M6 6 H34 L42 14 V42 H6Z" fill="#6d6d6d" />
    <rect x="12" y="6" width="18" height="12" fill="#e9e9e9" />
    <rect x="24" y="8" width="4" height="8" fill="#6d6d6d" />
    <rect x="11" y="26" width="26" height="16" rx="1" fill="#f2f2f2" />
    <path d="M15 31 H33 M15 35 H33 M15 39 H33" stroke="#6d6d6d" strokeWidth="2" />
  </svg>
);
