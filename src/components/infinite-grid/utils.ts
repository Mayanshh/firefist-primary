// Deterministic PRNG so SSR and client render identical markup (no hydration mismatch)
export function seededRandom(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

export function pick<T>(items: readonly T[], seed: number): T {
  return items[Math.floor(seededRandom(seed) * items.length) % items.length];
}

export const formatCoord = (val: number) =>
  `${val < 0 ? "−" : "+"}${Math.abs(val).toFixed(2).padStart(7, "0")}`;

export const formatSpeed = (val: number) => val.toFixed(1).padStart(4, "0");
