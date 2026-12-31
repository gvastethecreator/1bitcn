import * as React from "react";

import { cn } from "@/lib/utils";

const bitPatterns = ["dots", "checker", "grid", "hatch", "stripes", "tone"] as const;
type Pattern = (typeof bitPatterns)[number];

/** Side of the repeated tile, in dots. */
const TILE: Record<Pattern, number> = {
  dots: 3,
  checker: 2,
  grid: 4,
  hatch: 4,
  stripes: 3,
  tone: 8,
};

/** A pixel's turn, from 0 to 63, to take ink as the tile gets darker (Bayer). */
function turn(x: number, y: number) {
  let order = 0;
  for (let bit = 0; bit < 3; bit++) {
    const a = (x >> bit) & 1;
    const b = (y >> bit) & 1;
    order |= (((a ^ b) << 1) | b) << (2 * (2 - bit));
  }
  return order;
}

function inked(pattern: Pattern, x: number, y: number, tone: number) {
  switch (pattern) {
    case "checker":
      return (x + y) % 2 === 0;
    case "grid":
      return x === 0 || y === 0;
    case "hatch":
      return (x + y) % 4 === 3;
    case "stripes":
      return x === 0;
    case "tone":
      return turn(x, y) < Math.round(tone * 64);
    default:
      return x === 0 && y === 0;
  }
}

/** One tile of the pattern as a mask, drawn in whole pixels. */
function bitTile(pattern: Pattern, tone = 0.5) {
  const side = TILE[pattern];
  let path = "";
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++) if (inked(pattern, x, y, tone)) path += `M${x} ${y}h1v1h-1z`;
  return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${side}' height='${side}' shape-rendering='crispEdges'%3E%3Cpath d='${path}'/%3E%3C/svg%3E")`;
}

type BitPatternProps = React.ComponentProps<"div"> & {
  pattern?: Pattern;
  /** Size of a dot in whole pixels. */
  dot?: number;
  /** With `pattern="tone"`, how much ink: 0 is paper, 1 is solid, in 64 steps. */
  tone?: number;
  /** Names the area as an image. Without it the pattern is decoration. */
  label?: string;
};

/**
 * An area filled with ink marks. Its size is the size of the box, and the
 * content sits on top. A pattern does the work of a second color, and
 * `tone` the work of a grey.
 */
function BitPattern({
  className,
  pattern = "dots",
  dot = 2,
  tone = 0.5,
  label,
  children,
  ...props
}: BitPatternProps) {
  const size = Math.max(1, Math.round(dot));
  const side = TILE[pattern] * size;
  return (
    <div
      aria-hidden={label || children ? undefined : true}
      aria-label={label}
      className={cn("relative isolate bg-(--bit-paper)", className)}
      data-bit=""
      data-pattern={pattern}
      data-slot="bit-pattern"
      role={label ? "img" : undefined}
      {...props}
    >
      <span
        aria-hidden
        className="absolute inset-0 -z-10 bg-(--bit-ink) [image-rendering:pixelated]"
        data-slot="bit-pattern-ink"
        style={{ mask: `${bitTile(pattern, tone)} 0 0 / ${side}px ${side}px` }}
      />
      {children}
    </div>
  );
}

export { BitPattern, bitPatterns, bitTile };
export type { BitPatternProps, Pattern };
