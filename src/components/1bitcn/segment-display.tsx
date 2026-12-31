import * as React from "react";

import { cn } from "@/lib/utils";

/** Which segments light for each character. Letters are the ones seven segments can draw. */
const GLYPHS: Record<string, string> = {
  "0": "abcdef",
  "1": "bc",
  "2": "abdeg",
  "3": "abcdg",
  "4": "bcfg",
  "5": "acdfg",
  "6": "acdefg",
  "7": "abc",
  "8": "abcdefg",
  "9": "abcdfg",
  A: "abcefg",
  B: "cdefg",
  C: "adef",
  D: "bcdeg",
  E: "adefg",
  F: "aefg",
  G: "acdef",
  H: "bcefg",
  I: "ef",
  J: "bcde",
  L: "def",
  N: "ceg",
  O: "cdeg",
  P: "abefg",
  R: "eg",
  S: "acdfg",
  T: "defg",
  U: "bcdef",
  Y: "bcdfg",
  "-": "g",
  _: "d",
  "°": "abfg",
  " ": "",
};

/** Mitred bars on a 20 × 36 grid, with a one-unit gap where two of them meet. */
const SEGMENTS: Record<string, string> = {
  a: "M3 0H17L14 4H6Z",
  b: "M18 1L20 3V15L18 17L16 15V5Z",
  c: "M18 19L20 21V33L18 35L16 31V21Z",
  d: "M6 32H14L17 36H3Z",
  e: "M2 19L4 21V31L2 35L0 33V21Z",
  f: "M2 1L4 5V15L2 17L0 15V3Z",
  g: "M3 18L5 16H15L17 18L15 20H5Z",
};

function segmentGlyph(char: string) {
  return GLYPHS[char.toUpperCase()] ?? "";
}

type Cell = { char: string; point: boolean };

/** A point shares the cell of the character before it, as it does on a real display. */
function segmentCells(text: string, digits: number): Cell[] {
  const cells: Cell[] = [];
  let wide = 0;
  for (const char of text) {
    const last = cells.at(-1);
    if (char === "." && last && last.char !== ":" && !last.point) last.point = true;
    else {
      cells.push(char === "." ? { char: " ", point: true } : { char, point: false });
      if (char !== ":") wide++;
    }
  }
  while (wide > digits) if (cells.shift()!.char !== ":") wide--;
  if (cells[0]?.char === ":") cells.shift();
  return [...Array.from({ length: digits - wide }, () => ({ char: " ", point: false })), ...cells];
}

type SegmentDisplayProps = Omit<React.ComponentProps<"div">, "children"> & {
  value: string | number;
  /** How many characters fit. Points and colons do not count. */
  digits?: number;
  size?: "sm" | "md" | "lg";
  /** Show the segments that wait in a tint. Turn it off where only solid ink prints. */
  unlit?: boolean;
  /** Read every change aloud. Leave it off for a clock or a counter. */
  live?: boolean;
};

/**
 * Figures on seven segments, lit in ink over the ones that wait. Every
 * character keeps its width, so a number never moves as it changes.
 */
function SegmentDisplay({
  value,
  digits = 8,
  size = "md",
  unlit = true,
  live = false,
  className,
  ...props
}: SegmentDisplayProps) {
  const text = String(value);
  const off = unlit ? "fill-(--bit-tint-3)" : "fill-none";
  const ink = "data-lit:fill-(--bit-ink)";
  return (
    <div
      aria-live={live ? "polite" : undefined}
      className={cn(
        "inline-flex max-w-full min-w-0 items-center justify-end gap-[0.14em] rounded-(--bit-radius-surface) bg-(--bit-tint-1) px-[0.3em] py-[0.26em] leading-none",
        size === "sm" ? "text-[28px]" : size === "lg" ? "text-[72px]" : "text-[44px]",
        className,
      )}
      data-bit=""
      data-slot="segment-display"
      role={live ? "status" : "group"}
      {...props}
    >
      <span className="sr-only">{text}</span>
      {segmentCells(text, digits).map(({ char, point }, i, all) =>
        char === ":" ? (
          <svg
            aria-hidden="true"
            className="h-[1em] min-w-0 shrink fill-(--bit-ink)"
            key={all.length - i}
            viewBox="0 0 4 36"
          >
            <path d="M0 9H4V13H0ZM0 23H4V27H0Z" />
          </svg>
        ) : (
          <svg
            aria-hidden="true"
            className="h-[1em] min-w-0 shrink"
            data-slot="segment-display-digit"
            key={all.length - i}
            viewBox="0 0 26 36"
          >
            {Object.entries(SEGMENTS).map(([segment, path]) => (
              <path
                className={cn(off, ink)}
                d={path}
                data-lit={segmentGlyph(char).includes(segment) ? "" : undefined}
                data-slot="segment-display-segment"
                key={segment}
              />
            ))}
            <path className={cn(off, ink)} d="M22 32H26V36H22Z" data-lit={point ? "" : undefined} />
          </svg>
        ),
      )}
    </div>
  );
}

export { SegmentDisplay, segmentCells, segmentGlyph };
export type { SegmentDisplayProps };
