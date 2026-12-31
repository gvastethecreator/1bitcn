export const site = "https://1bitcn.gvaste.dev";
export const pieces = [
  "photo-frame",
  "hatched-bars",
  "knob",
  "segment-display",
  "bit-meter",
  "bit-pattern",
  "segmented",
] as const;
export type Piece = (typeof pieces)[number];
export const command = (name: string) => `npx shadcn@latest add ${site}/r/v1/${name}.json`;

export const pairs = [
  ["riso", "#1e2a84", "#f3f0e8"],
  ["ditto", "#3b2178", "#f3f0f8"],
  ["rosewood", "#4a1630", "#fbe7ec"],
  ["oxblood", "#5a1424", "#f6eee9"],
  ["hazard", "#24140a", "#ffb463"],
  ["manila", "#3a2414", "#f6e7b4"],
  ["ledger", "#123f2f", "#ecf1e6"],
  ["petrol", "#0c3a44", "#e5efee"],
  ["amber", "#fbbf24", "#1c1917"],
] as const;
