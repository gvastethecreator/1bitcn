# 1bitcn

React pieces drawn with two colors, installed with shadcn from `/r/v1`. Read README.md first.

- Two colors per theme: `--bit-ink` and `--bit-paper`. Every other tone is mixed from them in `src/1bitcn.css`. Never write a color, a blur or a Tailwind palette class in a piece. `scripts/two-inks.mjs` checks it.
- Show state with shape, pattern, line, label or motion, never with a third color.
- Animate only `transform`, `translate` and `opacity`. Nothing moves without input. Respect reduced motion.
- Every piece works with mouse, touch and keyboard, and at 390 px.
- `src` is the source. Never edit `public/r/v1`: run `pnpm run registry`.
- A new piece needs a row in the README table, its name in `site/config.ts` and a live cell in `site/App.tsx`, with its texts in English and Spanish in `site/text.ts`.
- Published names and addresses do not change.
- Finish with `pnpm check` and `pnpm build`, and look at the page in both languages.
