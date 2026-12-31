import type { CSSProperties, ReactNode } from "react";

import { BitMeter } from "@/components/1bitcn/bit-meter";
import { BitPattern } from "@/components/1bitcn/bit-pattern";
import { HatchedBars } from "@/components/1bitcn/hatched-bars";
import { PhotoFrame } from "@/components/1bitcn/photo-frame";
import { SegmentDisplay } from "@/components/1bitcn/segment-display";
import moon from "./moon.webp";
import type { Text } from "./text";

const pair = (ink: string, paper: string) =>
  ({ "--bit-ink": ink, "--bit-paper": paper, colorScheme: "light" }) as CSSProperties;

function Use({ name, children }: { name: string; children: ReactNode }) {
  return (
    <figure className="flex min-w-0 flex-col items-center gap-4">
      <div className="grid w-full min-w-0 flex-1 grid-cols-[minmax(0,1fr)] place-items-center">
        {children}
      </div>
      <figcaption className="text-sm">{name}</figcaption>
    </figure>
  );
}

/** The same pieces on three things that only have one ink. */
export function Uses({ t }: { t: Text }) {
  return (
    <section aria-labelledby="uses" className="grid gap-10 pt-16">
      <h2 className="text-2xl font-semibold tracking-tight" id="uses">
        {t.uses}
      </h2>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-3 lg:gap-6">
        <Use name={t.poster}>
          <div
            className="flex w-[336px] max-w-full flex-col overflow-hidden"
            data-bit-root=""
            data-palette="hazard"
          >
            <PhotoFrame
              alt={t.moon}
              className="outline-0"
              height={136}
              scale={2}
              src={moon}
              style={{ width: "100%" }}
              width={168}
            />
            <BitPattern className="h-3" dot={2} pattern="checker" />
            <div className="grid gap-5 p-5">
              <p className="text-[56px] leading-[0.9] font-bold tracking-[-0.05em]">{t.night}</p>
              <p className="flex justify-between gap-3 text-sm font-semibold">
                <span>
                  {t.swim}
                  <br />
                  {t.where}
                </span>
                <span className="text-end">{t.when}</span>
              </p>
            </div>
          </div>
        </Use>
        <Use name={t.receipt}>
          <div
            className="grid w-64 gap-4 px-5 py-6 text-sm tabular-nums"
            data-bit-root=""
            style={pair("#161616", "#fbfbf9")}
          >
            <p className="text-center text-lg leading-tight font-bold">{t.shop}</p>
            <BitPattern className="h-1.5" dot={2} pattern="checker" />
            <dl className="grid grid-cols-[1fr_auto] gap-y-1">
              {t.items.map(([name, price]) => (
                <div className="contents" key={name}>
                  <dt>{name}</dt>
                  <dd>{price}</dd>
                </div>
              ))}
            </dl>
            <div className="flex items-center justify-between">
              <span className="font-bold">{t.total}</span>
              <SegmentDisplay
                aria-label={t.total}
                className="bg-transparent p-0"
                digits={4}
                size="sm"
                unlit={false}
                value="19.70"
              />
            </div>
            <BitMeter label={t.coffees} max={10} segments={10} showValue={false} value={7} />
            <p className="text-center">{t.thanks}</p>
          </div>
        </Use>
        <Use name={t.eink}>
          <div
            className="grid w-[400px] max-w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-5 rounded-[4px] p-6"
            data-bit-root=""
            style={pair("#23231f", "#dcdcd3")}
          >
            <div className="flex items-end justify-between gap-4">
              <SegmentDisplay
                aria-label="21:30"
                className="bg-transparent p-0"
                digits={4}
                size="lg"
                unlit={false}
                value="21:30"
              />
              <PhotoFrame
                alt={t.night}
                className="max-sm:hidden"
                dither="diffusion"
                height={72}
                src={moon}
                scale={1}
                width={72}
              />
            </div>
            <HatchedBars
              data={[
                ["18", 5],
                ["19", 10],
                ["20", 20],
                ["21", 45],
                ["22", 70],
                ["23", 60],
              ].map(([label, value]) => ({
                label: label as string,
                value: value as number,
                display: `${value}%`,
                state: label === "21" ? ("current" as const) : undefined,
              }))}
              height={84}
              max={100}
              series={t.rain}
              title="18–23 h"
            />
          </div>
        </Use>
      </div>
    </section>
  );
}
