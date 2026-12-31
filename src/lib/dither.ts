/** How grey becomes ink: an even 8 × 8 grid, or error spread to the neighbours (Atkinson). */
export type DitherMode = "ordered" | "diffusion";

/** A pixel's turn, from 0 to 63, to take ink as an 8 × 8 tile gets darker (Bayer). */
function turn(x: number, y: number) {
  let order = 0;
  for (let bit = 0; bit < 3; bit++) {
    const a = (x >> bit) & 1;
    const b = (y >> bit) & 1;
    order |= (((a ^ b) << 1) | b) << (2 * (2 - bit));
  }
  return order;
}

/** Atkinson's neighbours: each one takes an eighth of the error. */
const SPREAD = [
  [1, 0],
  [2, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
  [0, 2],
] as const;

/**
 * One bit per pixel, 1 where the picture is dark: what a plate, a stamp, a
 * receipt printer or an e-ink screen needs. `pixels` is RGBA, as
 * `ImageData.data`; clear pixels count as white. The greys are stretched
 * first, so a flat photo still uses both ends.
 */
export function toBits(
  pixels: ArrayLike<number>,
  width: number,
  height: number,
  mode: DitherMode = "ordered",
): Uint8Array {
  const count = width * height;
  const grey = new Float32Array(count);
  const levels = new Uint32Array(256);
  for (let i = 0; i < count; i++) {
    const at = i * 4;
    const alpha = pixels[at + 3] / 255;
    const light = 0.2126 * pixels[at] + 0.7152 * pixels[at + 1] + 0.0722 * pixels[at + 2];
    grey[i] = light * alpha + 255 * (1 - alpha);
    levels[Math.round(grey[i])]++;
  }
  // The darkest and lightest hundredth become ink and paper.
  const edge = count / 100;
  let low = 0;
  let high = 255;
  for (let seen = levels[0]; low < 255 && seen <= edge; seen += levels[low]) low++;
  for (let seen = levels[255]; high > 0 && seen <= edge; seen += levels[high]) high--;
  if (high - low < 24) {
    low = 0;
    high = 255;
  }
  const bits = new Uint8Array(count);
  for (let i = 0; i < count; i++) grey[i] = (grey[i] - low) / (high - low);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const dark = grey[i] < (mode === "ordered" ? (turn(x & 7, y & 7) + 0.5) / 64 : 0.5);
      bits[i] = dark ? 1 : 0;
      if (mode === "ordered") continue;
      const error = (grey[i] - (dark ? 0 : 1)) / 8;
      for (const [dx, dy] of SPREAD) {
        const nx = x + dx;
        if (nx >= 0 && nx < width && y + dy < height) grey[i + dy * width + dx] += error;
      }
    }
  return bits;
}

/** The bits as a picture: white and opaque where they are 1, clear elsewhere. */
export function bitsToImage(bits: Uint8Array, width: number, height: number): ImageData {
  const image = new ImageData(width, height);
  for (let i = 0; i < bits.length; i++) if (bits[i]) image.data.fill(255, i * 4, i * 4 + 4);
  return image;
}
