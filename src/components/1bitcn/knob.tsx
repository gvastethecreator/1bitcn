"use client";

import * as React from "react";
import {
  clamp,
  fractionOf,
  scrubTo,
  stepBy,
  stepFromKey,
  valueAt,
  type NumberRange,
} from "@ui-sdk/core/number";

import { cn } from "@/lib/utils";

type KnobChangeReason = "drag" | "wheel" | "keyboard" | "reset";
type KnobDrag = "vertical" | "horizontal" | "circular";
type KnobRange = NumberRange & { reset: number };

/** The dial turns through 270 degrees, from -135 (min) to 135 (max). */
const KNOB_SWEEP = 270;

/** The indicator's angle in degrees for a value: -135 at min, 135 at max. */
function knobAngle(value: number, range: { min: number; max: number }) {
  return -KNOB_SWEEP / 2 + fractionOf(value, range) * KNOB_SWEEP;
}

/**
 * The value a key asks for, or null for keys the knob leaves alone: the
 * numeric key map (arrows, Shift large, Alt small, Page, Home, End), and
 * Delete or Backspace to reset.
 */
function knobKeyValue(
  event: { key: string; shiftKey?: boolean; altKey?: boolean },
  value: number,
  range: KnobRange,
) {
  if (event.key === "Delete" || event.key === "Backspace") return range.reset;
  const move = stepFromKey(event);
  return move ? stepBy(value, move, range) : null;
}

/**
 * The value a linear drag lands on: `distance` pixels (up or right is
 * positive) over `sensitivity` pixels for the whole range. A fine drag
 * moves a tenth as far and lands on the small step.
 */
function knobDragValue(
  start: number,
  distance: number,
  range: KnobRange,
  { sensitivity = 200, fine = false } = {},
) {
  const fraction = fractionOf(start, range) + (distance / sensitivity) * (fine ? 0.1 : 1);
  const raw = valueAt(clamp(fraction, 0, 1), range);
  const step = fine ? (range.smallStep ?? range.step) : range.step;
  return scrubTo(raw, { ...range, step }).value;
}

/**
 * The value a circular drag lands on: the pointer's angle around the
 * dial's centre, clockwise from the top, held to the sweep.
 */
function knobCircularValue(
  pointer: { x: number; y: number },
  center: { x: number; y: number },
  range: KnobRange,
) {
  const degrees = (Math.atan2(pointer.x - center.x, center.y - pointer.y) * 180) / Math.PI;
  const fraction = clamp((degrees + KNOB_SWEEP / 2) / KNOB_SWEEP, 0, 1);
  return scrubTo(valueAt(fraction, range), range).value;
}

/** An SVG arc on the dial's 100-unit box, between two knob angles. */
function knobArc(from: number, to: number, radius = 42) {
  if (Math.abs(to - from) < 0.01) return "";
  const point = (angle: number) => {
    const rad = ((angle - 90) * Math.PI) / 180;
    return `${(50 + radius * Math.cos(rad)).toFixed(2)} ${(50 + radius * Math.sin(rad)).toFixed(2)}`;
  };
  const [start, end] = from < to ? [from, to] : [to, from];
  const large = end - start > 180 ? 1 : 0;
  return `M ${point(start)} A ${radius} ${radius} 0 ${large} 1 ${point(end)}`;
}

function useControllable<T>(value: T | undefined, defaultValue: T, onChange?: (next: T) => void) {
  const [own, setOwn] = React.useState(defaultValue);
  const current = value === undefined ? own : value;
  const set = React.useCallback(
    (next: T) => {
      if (value === undefined) setOwn(next);
      onChange?.(next);
    },
    [value, onChange],
  );
  return [current, set] as const;
}

type KnobProps = Omit<React.ComponentProps<"div">, "defaultValue" | "onChange" | "children"> & {
  value?: number;
  defaultValue?: number;
  /** Where double-click and Delete go. Default: defaultValue, or the centre when bipolar. */
  resetValue?: number;
  min?: number;
  max?: number;
  step?: number;
  largeStep?: number;
  smallStep?: number;
  /** How a drag maps to the value. */
  drag?: KnobDrag;
  /** Pixels of a linear drag for the whole range. */
  sensitivity?: number;
  /** The arc fills from the centre, for pan and detune. */
  bipolar?: boolean;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  /** Turn with the mouse wheel while the pointer is over the dial. */
  wheel?: boolean;
  name?: string;
  format?: (value: number) => string;
  onValueChange?: (value: number, details: { reason: KnobChangeReason }) => void;
  onValueCommit?: (value: number) => void;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  children?: React.ReactNode;
};

const knobSizes = { sm: "size-10", md: "size-14", lg: "size-20" } as const;

function Knob({
  value: valueProp,
  defaultValue,
  resetValue,
  min = 0,
  max = 100,
  step = 1,
  largeStep,
  smallStep,
  drag = "vertical",
  sensitivity = 200,
  bipolar = false,
  size = "md",
  disabled = false,
  wheel = true,
  name,
  format,
  onValueChange,
  onValueCommit,
  className,
  children,
  "aria-label": label,
  "aria-labelledby": labelledBy,
  ...props
}: KnobProps) {
  const center = (min + max) / 2;
  const initial = defaultValue ?? (bipolar ? center : min);
  const reason = React.useRef<KnobChangeReason>("keyboard");
  const [value, setValue] = useControllable(
    valueProp,
    initial,
    React.useCallback(
      (next: number) => onValueChange?.(next, { reason: reason.current }),
      [onValueChange],
    ),
  );
  const range: KnobRange = {
    min,
    max,
    step,
    largeStep: largeStep ?? step * 10,
    smallStep: smallStep ?? step / 10,
    reset: resetValue ?? initial,
  };
  const rangeRef = React.useRef(range);
  React.useLayoutEffect(() => {
    rangeRef.current = range;
  });
  const valueRef = React.useRef(value);
  React.useLayoutEffect(() => {
    valueRef.current = value;
  });
  const [dragging, setDragging] = React.useState(false);
  const dial = React.useRef<HTMLDivElement>(null);
  const gesture = React.useRef<{
    id: number;
    x: number;
    y: number;
    start: number;
    cx: number;
    cy: number;
  } | null>(null);

  const change = React.useCallback(
    (next: number, why: KnobChangeReason) => {
      if (next === valueRef.current) return;
      reason.current = why;
      valueRef.current = next;
      setValue(next);
    },
    [setValue],
  );

  // The wheel listener is native: React's is passive and cannot keep the
  // page from scrolling under the dial.
  React.useEffect(() => {
    const node = dial.current;
    if (!node || !wheel || disabled) return;
    const onWheel = (event: WheelEvent) => {
      if (event.deltaY === 0) return;
      event.preventDefault();
      const next = stepBy(
        valueRef.current,
        {
          direction: event.deltaY < 0 ? 1 : -1,
          size: event.shiftKey ? "small" : "step",
        },
        rangeRef.current,
      );
      change(next, "wheel");
      onValueCommit?.(next);
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [wheel, disabled, change, onValueCommit]);

  const angle = knobAngle(value, range);
  const from = bipolar ? 0 : -KNOB_SWEEP / 2;
  const text = format ? format(value) : String(value);

  return (
    <div
      data-bit=""
      data-slot="knob"
      data-size={size}
      data-drag={drag}
      data-bipolar={bipolar ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      data-dragging={dragging ? "" : undefined}
      className={cn("inline-grid justify-items-center gap-2 text-center", className)}
      {...props}
    >
      <div
        ref={dial}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-labelledby={labelledBy}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={text}
        aria-orientation={drag === "horizontal" ? "horizontal" : "vertical"}
        aria-disabled={disabled || undefined}
        data-slot="knob-dial"
        data-dragging={dragging ? "" : undefined}
        style={{ "--knob-angle": `${angle}deg` } as React.CSSProperties}
        className={cn(
          "relative shrink-0 cursor-grab touch-none rounded-full border-2 border-(--bit-ink) bg-(--bit-paper) select-none data-dragging:cursor-grabbing",
          disabled && "cursor-not-allowed border-dashed",
          knobSizes[size],
        )}
        onKeyDown={(event) => {
          if (disabled) return;
          const next = knobKeyValue(event, valueRef.current, range);
          if (next === null) return;
          event.preventDefault();
          const reset = event.key === "Delete" || event.key === "Backspace";
          change(next, reset ? "reset" : "keyboard");
          onValueCommit?.(next);
        }}
        onDoubleClick={() => {
          if (disabled) return;
          change(range.reset, "reset");
          onValueCommit?.(range.reset);
        }}
        onPointerDown={(event) => {
          if (disabled || event.button !== 0 || gesture.current !== null) return;
          event.preventDefault();
          event.currentTarget.focus();
          if (event.nativeEvent.isTrusted) event.currentTarget.setPointerCapture(event.pointerId);
          // One layout read per gesture, at its start.
          const box = event.currentTarget.getBoundingClientRect();
          gesture.current = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            start: valueRef.current,
            cx: box.left + box.width / 2,
            cy: box.top + box.height / 2,
          };
          setDragging(true);
        }}
        onPointerMove={(event) => {
          const g = gesture.current;
          if (!g || g.id !== event.pointerId) return;
          const next =
            drag === "circular"
              ? knobCircularValue(
                  { x: event.clientX, y: event.clientY },
                  { x: g.cx, y: g.cy },
                  range,
                )
              : knobDragValue(
                  g.start,
                  drag === "horizontal" ? event.clientX - g.x : g.y - event.clientY,
                  range,
                  { sensitivity, fine: event.shiftKey },
                );
          change(next, "drag");
        }}
        onPointerUp={(event) => {
          if (gesture.current?.id !== event.pointerId) return;
          gesture.current = null;
          setDragging(false);
          onValueCommit?.(valueRef.current);
        }}
        onLostPointerCapture={() => {
          gesture.current = null;
          setDragging(false);
        }}
        onPointerCancel={() => {
          gesture.current = null;
          setDragging(false);
        }}
      >
        <svg
          aria-hidden="true"
          data-slot="knob-arc"
          viewBox="0 0 100 100"
          className="pointer-events-none absolute inset-0 size-full overflow-visible"
          fill="none"
        >
          <path
            d={knobArc(-KNOB_SWEEP / 2, KNOB_SWEEP / 2)}
            className="stroke-(--bit-rule)"
            strokeWidth={8}
            strokeLinecap="butt"
          />
          <path
            d={knobArc(from, angle)}
            className="stroke-(--bit-ink)"
            strokeWidth={8}
            strokeLinecap="butt"
          />
          {bipolar ? (
            <path d="M 50 2 L 50 12" className="stroke-(--bit-ink)" strokeWidth={3} />
          ) : null}
        </svg>
        <span
          aria-hidden="true"
          data-slot="knob-indicator"
          className="pointer-events-none absolute inset-[22%] rotate-(--knob-angle) rounded-full border-2 border-(--bit-ink) bg-(--bit-paper)"
        >
          <span className="absolute top-0.5 left-1/2 h-[38%] w-0.75 -translate-x-1/2 rounded-full bg-(--bit-ink)" />
        </span>
      </div>
      <KnobContext.Provider value={text}>{children}</KnobContext.Provider>
      {name ? <input type="hidden" name={name} value={value} /> : null}
    </div>
  );
}

const KnobContext = React.createContext("");

/** The knob's formatted value, for under the dial. Children replace it. */
function KnobValue({ className, children, ...props }: React.ComponentProps<"output">) {
  const text = React.useContext(KnobContext);
  return (
    <output data-slot="knob-value" className={cn("text-xs tabular-nums", className)} {...props}>
      {children ?? text}
    </output>
  );
}

export {
  Knob,
  KnobValue,
  knobAngle,
  knobArc,
  knobCircularValue,
  knobDragValue,
  knobKeyValue,
  KNOB_SWEEP,
};
export type { KnobChangeReason, KnobDrag, KnobProps, KnobRange };
