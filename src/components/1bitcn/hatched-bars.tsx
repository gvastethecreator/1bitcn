import * as React from "react";

import { cn } from "@/lib/utils";

type HatchedBar = {
  label: string;
  value: number;
  /** The figure printed over the bar, when the number alone says less. */
  display?: string;
  /**
   * "current": the period still running (today), drawn solid ink.
   * "missing": not counted yet, or not at all: a tint 2 zone with a dashed
   * edge over the whole scale, no figure, and "no data" in the figure's name.
   */
  state?: "current" | "missing";
};

/**
 * A value as en-US writes it ("1,200"). Whole numbers skip Intl: its first
 * number format loads the locale's data, about 50 ms on a slow phone.
 */
const figure = (value: number) =>
  Number.isSafeInteger(value)
    ? String(value).replace(/\B(?=(\d{3})+$)/g, ",")
    : value.toLocaleString("en-US");

type HatchedBarsProps = Omit<React.ComponentProps<"figure">, "children"> & {
  data: readonly HatchedBar[];
  title: React.ReactNode;
  /**
   * The title as a heading of this level, in a page or block whose outline
   * it belongs to (a chart under its block's title: one level below it).
   * Without it the title is a paragraph that names the figure.
   */
  titleLevel?: 2 | 3 | 4 | 5 | 6;
  /** The series, in words: "Late copies". */
  series: string;
  /** The top of the scale; the largest value when not given. */
  max?: number;
  /** A limit drawn as a dashed rule across the bars. */
  target?: { value: number; label: string };
  /** Bar area height in px; bars land on whole pixels. */
  height?: number;
  caption?: React.ReactNode;
};

/**
 * Bars as a printer draws them in one ink: a hatched fill on whole pixels,
 * the limit as a dashed rule in the mid step, figures and days in text that
 * keeps its size on a phone (days in the quiet step). The bars are drawing;
 * the figure's name lists every value. On a tinted ground, set
 * `--hatched-bars-ground` to that tone: the figures sit on it.
 */
function HatchedBars({
  data,
  title,
  titleLevel,
  series,
  max,
  target,
  height = 132,
  caption,
  className,
  ...props
}: HatchedBarsProps) {
  const top = Math.max(max ?? 0, ...data.map((bar) => bar.value), 1);
  const px = (value: number) => Math.round((value / top) * height);
  const titleId = React.useId();
  const Title = titleLevel ? (`h${titleLevel}` as const) : "p";
  const summary = `${series}: ${data
    .map((bar) => (bar.state === "missing" ? `${bar.label} no data` : `${bar.label} ${bar.value}`))
    .join(", ")}.${target ? ` ${target.label}.` : ""}`;
  const columns = {
    gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))`,
  };
  return (
    <figure
      aria-labelledby={titleId}
      data-bit=""
      data-slot="hatched-bars"
      className={cn("grid min-w-0 gap-2", className)}
      {...props}
    >
      <div className="grid gap-1">
        <Title className="font-semibold" id={titleId}>
          {title}
        </Title>
        <p aria-hidden className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
          <span className="inline-flex items-center gap-2">
            <i className="relative inline-block h-2.5 w-4 overflow-hidden border border-(--bit-ink)">
              <i className="absolute inset-0 bg-(--bit-ink) [mask:var(--bit-hatch)_0_0/6px_6px]" />
            </i>
            {series}
          </span>
          {target ? (
            <span className="inline-flex items-center gap-2">
              <i className="inline-block w-4 [border-block-start:1px_dashed_var(--bit-mid)]" />
              {target.label}
            </span>
          ) : null}
        </p>
      </div>
      <div
        aria-label={summary}
        className="relative grid items-end gap-2 [border-block-end:var(--bit-hair)]"
        role="img"
        style={{ ...columns, height: height + 22 }}
      >
        {target ? (
          <span
            aria-hidden
            className="absolute inset-x-0 [border-block-start:1px_dashed_var(--bit-mid)]"
            style={{ bottom: px(target.value) }}
          />
        ) : null}
        {data.map((bar) => {
          const drawn = bar.state === "missing" ? 0 : px(bar.value);
          return (
            <span aria-hidden className="relative h-full" key={bar.label}>
              {/* The bar slides up behind the baseline, so its hatch never stretches. */}
              <span className="absolute inset-x-0 bottom-0 overflow-hidden" style={{ height }}>
                <span
                  className={cn(
                    "absolute inset-0 mx-auto w-[min(3.5rem,70%)] border border-b-0 border-(--bit-ink) transition-[translate] duration-(--bit-motion-slow) ease-(--bit-ease) starting:[translate:0_100%]!",
                    bar.state === "current" ? "bg-(--bit-ink)" : "bg-(--bit-paper)",
                  )}
                  style={{ translate: `0 ${height - drawn}px` }}
                >
                  {bar.state === "current" ? null : (
                    <span className="absolute inset-0 bg-(--bit-ink) [mask:var(--bit-hatch)_0_0/6px_6px]" />
                  )}
                </span>
                {bar.state === "missing" ? (
                  <span className="absolute inset-0 mx-auto w-[min(3.5rem,70%)] border border-b-0 border-dashed border-(--bit-ink) bg-(--bit-tint-2)" />
                ) : null}
              </span>
              {bar.state === "missing" ? null : (
                <span
                  className="absolute inset-x-0 bottom-0 text-center text-xs whitespace-nowrap tabular-nums transition-[translate] duration-(--bit-motion-slow) ease-(--bit-ease) starting:[translate:0_-3px]!"
                  style={{ translate: `0 ${-drawn - 3}px` }}
                >
                  <span className="bg-(--hatched-bars-ground,var(--bit-paper)) px-1">
                    {bar.display ?? figure(bar.value)}
                  </span>
                </span>
              )}
            </span>
          );
        })}
      </div>
      <p aria-hidden className="grid gap-2 text-center text-xs text-(--bit-quiet)" style={columns}>
        {data.map((bar) => (
          <span key={bar.label}>{bar.label}</span>
        ))}
      </p>
      {caption ? <figcaption className="max-w-[33em] text-xs">{caption}</figcaption> : null}
    </figure>
  );
}

export { HatchedBars };
export type { HatchedBar, HatchedBarsProps };
