# 1bitcn

React pieces drawn with two colors: one ink, one paper.

State is shape, pattern, line and motion, so a piece keeps working with one color printed on another: a dark theme, a poster, a receipt, an e-ink screen.

## Install

With [shadcn](https://ui.shadcn.com), React 19 and Tailwind CSS 4, in a project with `src/` and the `@/` alias:

```sh
npx shadcn@latest add https://1bitcn.gvaste.dev/r/v1/photo-frame.json
```

Import the theme after Tailwind:

```css
@import "tailwindcss";
@import "./1bitcn.css";
```

## Pieces

| Name              | What it does                                                       |
| ----------------- | ------------------------------------------------------------------ |
| `photo-frame`     | Prints any picture in the ink of the page, dot by dot.             |
| `hatched-bars`    | A bar chart with hatched, solid and missing bars, and a goal line. |
| `knob`            | A dial for drag, wheel and keyboard.                               |
| `segment-display` | Figures on seven segments that never change width.                 |
| `bit-meter`       | A value as blocks, a bar or dots.                                  |
| `bit-pattern`     | Fills an area with a pattern, or with any amount of ink.           |
| `segmented`       | One choice of a few. The words invert as the ink passes over them. |

## Colors

Set `data-palette` on `<html>`, or on any element with `data-bit-root`: `riso`, `ditto`, `rosewood`, `oxblood`, `hazard`, `manila`, `ledger`, `petrol` or `amber`. `data-invert="on"` swaps ink and paper.

For a pair of your own:

```css
[data-bit-root].ticket {
  --bit-ink: #161616;
  --bit-paper: #fbfbf9;
}
```

Keep them at 4.5:1 or more. Text uses both.

## Develop

```sh
pnpm install
pnpm dev
pnpm check
pnpm build
```

`src` is the source. `public/r/v1` is generated from it.

## License

Free to use in your projects, commercial ones too, with credit. Not to be sold or redistributed on its own. See [LICENSE.md](LICENSE.md).
