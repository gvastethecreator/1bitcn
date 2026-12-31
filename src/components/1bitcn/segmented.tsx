"use client";

import * as React from "react";

import { useSlab as useTravel } from "@/hooks/use-slab";
import { cn } from "@/lib/utils";

const SLAB = {
  slab: ':scope > [data-slot="segmented-slab"]',
  active: ':scope > [role="radio"][aria-checked="true"]',
  // The slab carries an inverted copy of the labels while it travels.
  labels: ':scope > [role="radio"]',
};

type SlabBox = { left: number; top: number; width: number; height: number };

const useIsoLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

/**
 * The ink slab sits under the chosen option, measured after hydration and on
 * every resize. Before that (prerendered HTML) the option paints its own ink.
 */
function useSlab(
  root: React.RefObject<HTMLDivElement | null>,
  chosen: React.RefObject<(HTMLButtonElement | null)[]>,
  index: number,
  options: readonly unknown[],
) {
  const [box, setBox] = React.useState<SlabBox | null>(null);
  useIsoLayoutEffect(() => {
    const node = root.current;
    if (!node) return;
    const measure = () => {
      const option = chosen.current[index];
      if (!option || option.offsetWidth === 0) return setBox(null);
      setBox((last) => {
        const next = {
          left: option.offsetLeft,
          top: option.offsetTop,
          width: option.offsetWidth,
          height: option.offsetHeight,
        };
        return last &&
          last.left === next.left &&
          last.top === next.top &&
          last.width === next.width &&
          last.height === next.height
          ? last
          : next;
      });
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [root, chosen, index, options]);
  useTravel(root, SLAB);
  return box;
}

type SegmentedOption<T extends string | number> = {
  value: T;
  label: React.ReactNode;
  /** The option's accessible name when its label is a glyph or a number. */
  name?: string;
};

type SegmentedProps<T extends string | number> = Omit<
  React.ComponentProps<"div">,
  "onChange" | "defaultValue" | "role"
> & {
  value: T;
  options: readonly SegmentedOption<T>[];
  onValueChange: (value: T) => void;
  size?: "sm" | "default";
};

const STEP: Record<string, number> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

/**
 * A radio group drawn as one segmented control: a single tab stop, arrow
 * keys move and choose (Home and End too), and the chosen option is the ink
 * segment, a slab that travels to each new choice. Name it with
 * `aria-label` or `aria-labelledby`.
 */
function Segmented<T extends string | number>({
  value,
  options,
  onValueChange,
  size = "default",
  className,
  onKeyDown,
  ref,
  ...props
}: SegmentedProps<T>) {
  const root = React.useRef<HTMLDivElement | null>(null);
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const slab = useSlab(root, refs, index, options);

  const choose = (next: number) => {
    onValueChange(options[next].value);
    refs.current[next]?.focus();
  };

  return (
    <div
      data-bit=""
      data-slot="segmented"
      data-slab={slab ? "" : undefined}
      ref={(node: HTMLDivElement | null) => {
        root.current = node;
        if (typeof ref === "function") return ref(node);
        if (ref) ref.current = node;
      }}
      role="radiogroup"
      tabIndex={-1}
      className={cn(
        "group/segmented relative isolate inline-flex max-w-full flex-wrap gap-0.5 rounded-(--bit-radius-control) border-2 border-(--bit-ink) bg-(--bit-paper) p-0.5",
        className,
      )}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented) return;
        const last = options.length - 1;
        const next =
          event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : event.key in STEP
                ? (index + STEP[event.key] + options.length) % options.length
                : -1;
        if (next < 0) return;
        event.preventDefault();
        choose(next);
      }}
      {...props}
    >
      {slab ? (
        <span
          aria-hidden
          className="pointer-events-none absolute origin-top-left rounded-(--bit-radius-inner-control) bg-(--bit-ink) group-data-slab-travel/segmented:z-20 group-data-slab-travel/segmented:overflow-hidden"
          data-slot="segmented-slab"
          style={slab}
        />
      ) : null}
      {options.map((option, i) => (
        <button
          aria-checked={option.value === value}
          aria-label={option.name}
          className={cn(
            "relative rounded-(--bit-radius-inner-control) px-3 text-sm font-semibold hover:not-aria-checked:bg-(--bit-tint-2) aria-checked:text-(--bit-paper) group-not-data-slab/segmented:aria-checked:bg-(--bit-ink) group-data-slab-travel/segmented:text-(--bit-ink)",
            size === "sm" ? "min-h-7" : "min-h-8",
          )}
          key={String(option.value)}
          onClick={() => onValueChange(option.value)}
          ref={(node) => {
            refs.current[i] = node;
          }}
          role="radio"
          tabIndex={i === index ? 0 : -1}
          type="button"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export { Segmented };
export type { SegmentedOption, SegmentedProps };
