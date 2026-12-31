// Fails when a piece brings a color of its own, a blur or a soft shadow.
import { readFileSync, readdirSync } from "node:fs";

const folder = new URL("../src/", import.meta.url);
const files = readdirSync(folder, { recursive: true })
  .map(String)
  .filter((file) => /\.(tsx?|css)$/.test(file));
const rules = [
  [/#[0-9a-f]{3,8}\b/gi, "a color"],
  [/\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\(/g, "a color"],
  [
    /\b(?:bg|text|border|fill|stroke|outline|ring|from|to|via)-(?:black|white|(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone)-\d+)/g,
    "a Tailwind color",
  ],
  [/\bopacity-(?!0\b|100\b)\d+/g, "partial opacity"],
  [/\bblur\b|\bshadow-(?:xs|sm|md|lg|xl|2xl)\b/g, "blur"],
];
let found = 0;
for (const file of files) {
  let source = readFileSync(new URL(file.replaceAll("\\", "/"), folder), "utf8");
  source = source.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");
  // The pairs are the only place where a color is written.
  if (file === "1bitcn.css") source = source.replace(/--bit-(?:ink|paper): #[0-9a-f]{6};/g, "");
  for (const [rule, what] of rules)
    for (const [match] of source.matchAll(rule)) {
      found++;
      console.log(`${file}: ${what}, ${match}`);
    }
}
console.log(found ? `${found} found` : `Only two inks in ${files.length} files`);
process.exitCode = found ? 1 : 0;
