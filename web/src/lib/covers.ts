/**
 * Generated covers for movies and books (Aaroh stores no third-party artwork). The same
 * title always gets the same palette, so a shelf looks stable and varied at once.
 */
const PALETTES: [string, string, string][] = [
  ["#2b1d4f", "#7b5cff", "#f3e9ff"],
  ["#0f3b3a", "#2fb8a4", "#e6fff9"],
  ["#4a1426", "#f0567a", "#fff0f3"],
  ["#3b2a0e", "#e3a23b", "#fff7e6"],
  ["#11263f", "#3d8ef0", "#eaf3ff"],
  ["#2a2f12", "#a3b83a", "#f6ffe0"],
  ["#3d1a0f", "#ef7a45", "#fff1ea"],
  ["#1d1d24", "#8e8ea8", "#f2f2f7"],
];

export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function coverStyle(title: string): React.CSSProperties {
  const h = hash(title || "?");
  const [deep, mid, light] = PALETTES[h % PALETTES.length];
  const angle = (h >> 8) % 360;
  return {
    background: `radial-gradient(120% 80% at ${20 + (h % 60)}% 0%, ${mid}cc, transparent 60%), linear-gradient(${angle}deg, ${deep}, ${mid}66), ${deep}`,
    color: light,
  };
}
