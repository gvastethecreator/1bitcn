import * as React from "react";

import { cn } from "@/lib/utils";

const bitMeterVariants = ["blocks", "bar", "dots"] as const;
type BitMeterVariant = (typeof bitMeterVariants)[number];

type BitMeterProps = React.ComponentProps<"div"> & {
  value: number;
  max?: number;
  label: string;
  segments?: number;
  showValue?: boolean;
  variant?: BitMeterVariant;
};

function BitMeter({
  className,
  value,
  max = 100,
  label,
  segments = 10,
  showValue = true,
  variant = "blocks",
  ...props
}: BitMeterProps) {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 100;
  const safeSegments = Math.max(
    1,
    Math.min(40, Math.round(Number.isFinite(segments) ? segments : 10)),
  );
  const safeValue = Math.max(0, Math.min(Number.isFinite(value) ? value : 0, safeMax));
  const ratio = safeValue / safeMax;
  const filled = Math.round(ratio * safeSegments);
  const percent = Math.round(ratio * 100);

  return (
    <div
      className={cn("grid gap-2", className)}
      data-bit=""
      data-slot="bit-meter"
      data-variant={variant}
      {...props}
    >
      <div className="flex items-baseline justify-between gap-3 text-xs">
        <span className="font-semibold">{label}</span>
        {/* The meter role carries the value; the figure is not a live
            region, so a value that moves is never read out on its own. */}
        {showValue ? <span className="tabular-nums">{percent}%</span> : null}
      </div>

      {variant === "bar" ? (
        <div
          aria-label={`${label}: ${percent} percent`}
          aria-valuemax={safeMax}
          aria-valuemin={0}
          aria-valuenow={safeValue}
          className="h-3 w-full overflow-hidden rounded-(--bit-radius-control) border-2 border-(--bit-ink) bg-(--bit-tint-2)"
          data-slot="bit-meter-track"
          role="meter"
        >
          {/* Drawn full and scaled to the value: a change scales it on the
              compositor , with no layout. */}
          <div
            className="h-full w-full origin-left bg-(--bit-ink) transition-[scale] duration-(--bit-motion-moderate) ease-(--bit-ease) rtl:origin-right"
            data-slot="bit-meter-fill"
            style={{ scale: `${ratio} 1` }}
          />
        </div>
      ) : (
        <div
          aria-label={`${label}: ${percent} percent`}
          aria-valuemax={safeMax}
          aria-valuemin={0}
          aria-valuenow={safeValue}
          className={cn(
            "grid grid-flow-col",
            variant === "dots" ? "h-3 items-center gap-1" : "h-4 gap-1",
          )}
          role="meter"
          style={{
            // Dots keep a fixed pitch: spread over a wide row they stop reading as one meter.
            gridTemplateColumns:
              variant === "dots"
                ? `repeat(${safeSegments}, 0.75rem)`
                : `repeat(${safeSegments}, minmax(0, 1fr))`,
          }}
        >
          {/* A filled segment paints its ink on a layer that fades in, one
           */}
          {Array.from({ length: safeSegments }, (_, index) => (
            <span
              aria-hidden
              className={cn(
                "relative overflow-hidden rounded-[3px] border-2 border-(--bit-ink) bg-(--bit-paper)",
                // The ink of a segment arrives a little after the one before; they empty together.
                "before:absolute before:-inset-px before:bg-(--bit-ink) before:opacity-0 before:transition-opacity before:duration-(--bit-motion-fast) before:ease-(--bit-ease-in) data-filled:before:opacity-100 data-filled:before:delay-[calc(min(var(--bit-seg),12)*var(--bit-stagger)/2)] data-filled:before:ease-(--bit-ease)",
                variant === "dots" && "size-2.5 rounded-full",
              )}
              data-filled={index < filled ? "" : undefined}
              data-slot="bit-meter-segment"
              data-variant={variant}
              key={index}
              style={{ "--bit-seg": index } as React.CSSProperties}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export { BitMeter, bitMeterVariants, type BitMeterProps, type BitMeterVariant };
