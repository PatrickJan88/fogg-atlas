export const themes = ["Follow system", "Light", "Dark"] as const;
export type Theme = (typeof themes)[number];
export const settingsZone = "Europe/Stockholm";

export function isDark(theme: Theme, systemDark: boolean) {
  return theme === "Follow system" ? systemDark : theme === "Dark";
}

export function readTheme(value: unknown): Theme {
  return themes.find((t) => t === value) ?? "Follow system";
}

// Stable stop IDs, independent of the order in the city gallery.
export const newYork = 60,
  london = 2;

// A stable permutation for a local calendar day keeps tabs and reloads in sync.
function shuffle(cities: readonly number[], day: number) {
  const order = [...cities];
  let seed = day;
  for (let i = order.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

export const rotationHours = 3;
export function cityAt(cities: readonly number[], now: Date) {
  const day =
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
  const order = shuffle(cities, day);
  // Avoid repeating the last city across midnight.
  if (order[0] === shuffle(cities, day - 1).at(-1))
    [order[0], order[1]] = [order[1], order[0]];
  const slot = Math.floor(now.getHours() / rotationHours);
  const next = new Date(now);
  next.setHours((slot + 1) * rotationHours, 0, 0, 0);
  return { scene: order[slot], delay: next.getTime() - now.getTime() };
}
