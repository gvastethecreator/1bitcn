"use client";

import * as React from "react";

import { bitsToImage, toBits, type DitherMode } from "@/lib/dither";
import { cn } from "@/lib/utils";

type PhotoFrameProps = Omit<React.ComponentProps<"span">, "role" | "children"> & {
  /** Any picture. With `dither="none"`, a 1-bit mask: white prints in ink, black stays paper. */
  src: string;
  alt: string;
  /** The size of the print in dots. The picture fills it and its edges are cut. */
  width?: number;
  height?: number;
  /** Whole-pixel size of a dot, or a CSS value such as a custom property. */
  scale?: number | string;
  /** "ordered" has an even grain, "diffusion" keeps more detail. */
  dither?: DitherMode | "none";
  selected?: boolean;
};

/** Draws the picture at the size of the print and returns its dots as an image address. */
async function print(src: string, width: number, height: number, mode: DitherMode) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = src;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  const fit = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const w = image.naturalWidth * fit;
  const h = image.naturalHeight * fit;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
  const { data } = context.getImageData(0, 0, width, height);
  context.putImageData(bitsToImage(toBits(data, width, height, mode), width, height), 0, 0);
  return canvas.toDataURL();
}

/**
 * A picture printed in the current ink on the current paper: it changes with
 * the pair like the text does, and carries no other color. The dark parts
 * always take the darker of the two, so a swapped pair never shows a
 * negative. The dots are whole pixels and stay crisp.
 */
function PhotoFrame({
  src,
  alt,
  width = 96,
  height = 64,
  scale = 3,
  dither = "ordered",
  selected = false,
  className,
  style,
  ...props
}: PhotoFrameProps) {
  const [plate, setPlate] = React.useState<{ key: string; image: string | null } | null>(null);
  const key = `${dither} ${width} ${height} ${src}`;
  React.useEffect(() => {
    if (dither === "none") return;
    let live = true;
    print(src, width, height, dither).then(
      (image) => live && setPlate({ key, image }),
      // Not a picture, or one from a site that does not let pages read it.
      () => live && setPlate({ key, image: null }),
    );
    return () => {
      live = false;
    };
  }, [src, width, height, dither, key]);
  // While the next picture is on its way, the last one stays.
  const image = dither === "none" ? src : plate?.image;
  const failed = dither !== "none" && plate?.key === key && plate.image === null;

  return (
    <span
      aria-label={alt}
      className={cn(
        "relative block shrink-0 overflow-hidden outline-1 outline-(--bit-ink) outline-solid data-selected:outline-3 data-selected:outline-offset-2",
        // A mask is ink on paper as it comes. A picture keeps its lights light.
        dither === "none"
          ? "bg-(--bit-paper) [--photo-dot:var(--bit-ink)]"
          : "[background:light-dark(var(--bit-paper),var(--bit-ink))] [--photo-dot:light-dark(var(--bit-ink),var(--bit-paper))]",
        !image && "bg-(--bit-tint-2)! bg-none",
        className,
      )}
      data-bit=""
      data-selected={selected || undefined}
      data-slot="photo-frame"
      data-state={failed ? "failed" : image ? "ready" : "loading"}
      role="img"
      style={
        {
          "--photo-scale": scale,
          width: `calc(${width}px * var(--photo-scale))`,
          height: `calc(${height}px * var(--photo-scale))`,
          ...style,
        } as React.CSSProperties
      }
      {...props}
    >
      {image ? (
        <span
          aria-hidden
          className="absolute inset-0 bg-(--photo-dot) [image-rendering:pixelated]"
          data-slot="photo-frame-dots"
          style={{
            mask: `url("${image}") 0 0 / 100% 100% no-repeat ${dither === "none" ? "luminance" : "alpha"}`,
          }}
        />
      ) : null}
      {failed ? (
        <span
          aria-hidden
          className="absolute inset-0 bg-(--bit-rule) [mask:var(--bit-hatch)_0_0/6px_6px]"
        />
      ) : null}
    </span>
  );
}

export { PhotoFrame };
export type { PhotoFrameProps };
