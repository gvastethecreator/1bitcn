import * as React from "react";

import { BitMeter } from "@/components/1bitcn/bit-meter";
import { BitPattern, bitPatterns } from "@/components/1bitcn/bit-pattern";
import { HatchedBars } from "@/components/1bitcn/hatched-bars";
import { Knob, KnobValue } from "@/components/1bitcn/knob";
import { PhotoFrame } from "@/components/1bitcn/photo-frame";
import { SegmentDisplay } from "@/components/1bitcn/segment-display";
import { Segmented } from "@/components/1bitcn/segmented";
import { cn } from "@/lib/utils";
import { command, pairs, type Piece } from "./config";
import moon from "./moon.webp";
import { text, type Locale, type Text } from "./text";
import { Uses } from "./Uses";

const button =
  "rounded-(--bit-radius-control) bg-(--bit-tint-2) px-3 py-1.5 text-sm font-semibold hover:bg-(--bit-tint-3)";

function Mark() {
  return (
    <svg aria-hidden="true" className="size-9" viewBox="0 0 96 96">
      <path d="M3 3H93V93H3Z" fill="var(--bit-paper)" stroke="var(--bit-ink)" strokeWidth="6" />
      <path d="M6 6H48V90H6Z" fill="var(--bit-ink)" />
      <path d="M32 31 43 19h5v60H29V68h14V35l-7 7-4-11Z" fill="var(--bit-paper)" />
      <path d="M48 19h9v49h12v11H48Z" fill="var(--bit-ink)" />
    </svg>
  );
}

/** The nine pairs, and the swap. They dress the whole page. */
function Pairs({ t }: { t: Text }) {
  const [pair, setPair] = React.useState<{ id: string; swap: boolean } | null>(null);
  React.useEffect(() => {
    const { palette = "riso", invert } = document.documentElement.dataset;
    setPair({ id: palette, swap: invert === "on" });
  }, []);
  const wear = (id: string, swap: boolean) => {
    const root = document.documentElement;
    root.dataset.palette = id;
    if (swap) root.dataset.invert = "on";
    else delete root.dataset.invert;
    try {
      localStorage.setItem("pair", `${id} ${swap ? "on" : ""}`);
    } catch {}
    setPair({ id, swap });
  };
  return (
    <div
      aria-label={t.pairs}
      className="flex flex-wrap items-center gap-1"
      data-bit=""
      role="group"
    >
      {pairs.map(([id, ink, paper]) => (
        <button
          aria-label={id}
          aria-pressed={pair?.id === id}
          className="group grid size-9 place-items-center rounded-full"
          key={id}
          onClick={() => wear(id, pair?.swap ?? false)}
          title={id}
          type="button"
        >
          <span
            className="size-6 rounded-full transition-[scale] duration-(--bit-motion-moderate) ease-(--bit-ease) group-aria-pressed:scale-125"
            style={{
              background: `linear-gradient(90deg in srgb, ${ink} 50%, ${paper} 0)`,
              boxShadow: "0 0 0 1px var(--bit-rule)",
            }}
          />
        </button>
      ))}
      <button
        aria-label={t.swap}
        aria-pressed={pair?.swap ?? false}
        className="group ms-2 grid size-9 place-items-center rounded-full hover:bg-(--bit-tint-3)"
        onClick={() => pair && wear(pair.id, !pair.swap)}
        title={t.swap}
        type="button"
      >
        <svg
          aria-hidden="true"
          className="size-5 transition-[rotate] duration-(--bit-motion-slow) ease-(--bit-ease) group-aria-pressed:rotate-180"
          viewBox="0 0 20 20"
        >
          <circle cx="10" cy="10" fill="none" r="8" stroke="var(--bit-ink)" strokeWidth="2" />
          <path d="M10 2a8 8 0 0 1 0 16Z" fill="var(--bit-ink)" />
        </svg>
      </button>
    </div>
  );
}

function Cell({
  name,
  t,
  className,
  children,
}: {
  name: Piece;
  t: Text;
  className?: string;
  children: React.ReactNode;
}) {
  const [copied, setCopied] = React.useState(false);
  React.useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1400);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <section
      aria-label={name}
      className={cn("flex min-w-0 flex-col rounded-[14px] bg-(--bit-paper) p-5", className)}
      data-piece={name}
    >
      <div className="flex min-h-0 flex-1 flex-wrap items-center justify-center gap-5 pb-5">
        {children}
      </div>
      <button
        aria-label={`${t.copy} ${name}`}
        className="grid w-fit rounded text-start text-sm text-(--bit-quiet) hover:text-(--bit-ink)"
        data-bit=""
        onClick={() =>
          navigator.clipboard?.writeText(command(name)).then(
            () => setCopied(true),
            () => {},
          )
        }
        title={command(name)}
        type="button"
      >
        {[name, t.copied].map((word, i) => (
          <span
            aria-hidden="true"
            className={cn(
              "[grid-area:1/1] transition-opacity duration-(--bit-motion-fast)",
              copied === (i === 1) ? "opacity-100" : "opacity-0",
            )}
            key={i}
          >
            {word}
          </span>
        ))}
      </button>
      <span className="sr-only" role="status">
        {copied ? t.copied : ""}
      </span>
    </section>
  );
}

function Photo({ t }: { t: Text }) {
  const [src, setSrc] = React.useState<string>(moon);
  const [name, setName] = React.useState("");
  const [grain, setGrain] = React.useState<"ordered" | "diffusion">("ordered");
  const box = React.useRef<HTMLDivElement>(null);
  const [scale, setScale] = React.useState(3);
  // A dot is a whole number of pixels, so the print never blurs.
  React.useEffect(() => {
    const node = box.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) =>
      setScale(entry.contentRect.width >= 720 ? 3 : entry.contentRect.width >= 480 ? 2 : 1),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  React.useEffect(() => () => void (src.startsWith("blob:") && URL.revokeObjectURL(src)), [src]);
  return (
    <div className="grid w-full justify-items-center gap-4" ref={box}>
      <PhotoFrame
        alt={name || t.moon}
        className="outline-0"
        dither={grain}
        height={150}
        scale={scale}
        src={src}
        width={240}
      />
      <div className="flex flex-wrap justify-center gap-3">
        <Segmented
          aria-label={t.grain}
          onValueChange={setGrain}
          options={[
            { value: "ordered", label: t.ordered },
            { value: "diffusion", label: t.diffusion },
          ]}
          value={grain}
        />
        <label
          className={cn(
            button,
            "grid place-items-center has-focus-visible:outline-2 has-focus-visible:outline-offset-3",
          )}
        >
          {t.photo}
          <input
            accept="image/*"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              setSrc(URL.createObjectURL(file));
              setName(file.name);
            }}
            type="file"
          />
        </label>
      </div>
    </div>
  );
}

function Bars({ t }: { t: Text }) {
  const number = (value: number) =>
    String(value).replace(/\B(?=(\d{3})+$)/, t === text.es ? "." : ",");
  const [range, setRange] = React.useState<"week" | "month">("week");
  const data =
    range === "week"
      ? [820, 640, 910, 1240, 1080, 760, 0].map((value, i) => ({
          label: t.days[i],
          value,
          display: number(value),
          state: i === 5 ? ("current" as const) : i === 6 ? ("missing" as const) : undefined,
        }))
      : [5100, 6400, 5800, 5450].map((value, i) => ({
          label: t.weeks[i],
          value,
          display: number(value),
          state: i === 3 ? ("current" as const) : undefined,
        }));
  return (
    <div className="grid w-full gap-6">
      <HatchedBars
        data={data}
        height={290}
        max={range === "week" ? 1300 : 6800}
        series={t.copies}
        target={
          range === "week"
            ? { value: 1000, label: `${t.target} ${number(1000)}` }
            : { value: 5600, label: `${t.target} ${number(5600)}` }
        }
        title={range === "week" ? t.week : t.month}
      />
      <Segmented
        aria-label={t.range}
        className="justify-self-center"
        onValueChange={setRange}
        options={[
          { value: "week", label: t.week },
          { value: "month", label: t.month },
        ]}
        value={range}
      />
    </div>
  );
}

/** Two dials, and the two pieces that show what they say. */
function Climate({ t }: { t: Text }) {
  const [heat, setHeat] = React.useState(21.5);
  const [damp, setDamp] = React.useState(45);
  return (
    <>
      <Cell className="lg:col-span-4" name="knob" t={t}>
        {[
          { name: t.heat, value: heat, set: setHeat, min: 10, max: 30, step: 0.5, unit: "°" },
          { name: t.damp, value: damp, set: setDamp, min: 0, max: 100, step: 1, unit: "%" },
        ].map((dial) => (
          <Knob
            aria-label={dial.name}
            format={(value) =>
              (dial.step < 1 ? value.toFixed(1).replace(".", t.point) : value) + dial.unit
            }
            key={dial.name}
            max={dial.max}
            min={dial.min}
            onValueChange={dial.set}
            size="lg"
            step={dial.step}
            value={dial.value}
          >
            <span className="grid text-sm">
              <b className="font-semibold">{dial.name}</b>
              <KnobValue className="text-sm" />
            </span>
          </Knob>
        ))}
      </Cell>
      <Cell className="lg:col-span-4" name="segment-display" t={t}>
        <SegmentDisplay aria-label={t.heat} digits={3} size="lg" value={heat.toFixed(1)} />
      </Cell>
      <Cell className="lg:col-span-4" name="bit-meter" t={t}>
        <BitMeter className="w-full" label={t.damp} max={100} segments={16} value={damp} />
      </Cell>
    </>
  );
}

function Patterns({ t }: { t: Text }) {
  const [tone, setTone] = React.useState(40);
  return (
    <div className="grid w-full gap-4">
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {bitPatterns.map((pattern) => (
          <BitPattern
            className="h-28 rounded-lg lg:h-52"
            dot={3}
            key={pattern}
            label={pattern}
            pattern={pattern}
            tone={tone / 100}
          />
        ))}
      </div>
      <input
        aria-label={t.tone}
        className="w-full"
        data-bit=""
        max={100}
        min={0}
        onChange={(event) => setTone(Number(event.target.value))}
        type="range"
        value={tone}
      />
    </div>
  );
}

function Sizes({ t }: { t: Text }) {
  const [size, setSize] = React.useState("A3");
  return (
    <Segmented
      aria-label={t.size}
      onValueChange={setSize}
      options={["A5", "A4", "A3", "A2"].map((value) => ({ value, label: value }))}
      value={size}
    />
  );
}

export function App({ locale }: { locale: Locale }) {
  const t = text[locale];
  return (
    <main className="mx-auto grid max-w-[1400px] gap-8 px-5 py-6 md:px-10 md:py-10">
      <header className="flex flex-wrap items-center justify-between gap-6">
        <p className="flex items-center gap-3 text-xl font-bold">
          <Mark />
          1bitcn
        </p>
        <Pairs t={t} />
      </header>
      <h1 className="max-w-[14ch] py-6 text-[clamp(2.5rem,6vw,5rem)] leading-[0.95] font-semibold tracking-[-0.045em] text-balance">
        {t.title}
      </h1>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-12">
        <Cell className="lg:col-span-7" name="photo-frame" t={t}>
          <Photo t={t} />
        </Cell>
        <Cell className="lg:col-span-5" name="hatched-bars" t={t}>
          <Bars t={t} />
        </Cell>
        <Climate t={t} />
        <Cell className="lg:col-span-8" name="bit-pattern" t={t}>
          <Patterns t={t} />
        </Cell>
        <Cell className="lg:col-span-4" name="segmented" t={t}>
          <Sizes t={t} />
        </Cell>
      </div>
      <Uses t={t} />
      <footer className="flex justify-end pt-10 text-sm text-(--bit-quiet)">
        <a
          className="rounded hover:text-(--bit-ink)"
          data-bit=""
          href={t.other}
          hrefLang={locale === "en" ? "es" : "en"}
          lang={locale === "en" ? "es" : "en"}
          data-language={locale === "en" ? "es" : "en"}
        >
          {t.language}
        </a>
      </footer>
    </main>
  );
}
