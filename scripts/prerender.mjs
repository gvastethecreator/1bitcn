// Writes / and /es/ as static files, ready for any static host.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { minifySync } from "vite";

const root = path.resolve(import.meta.dirname, "..");
const dist = path.join(root, "dist");
const server = path.join(root, "node_modules/.site-server");
const { page, locales } = await import(pathToFileURL(path.join(server, "prerender.js")).href);
const shell = fs.readFileSync(path.join(dist, "index.html"), "utf8");
const { code } = minifySync(
  "head.js",
  fs.readFileSync(path.join(root, "site/head.js"), "utf8"),
  {},
);
for (const locale of locales) {
  const { path: where, head, html } = await page(locale);
  const out = shell
    .replace('<html lang="en">', `<html lang="${locale}">`)
    .replace("<!--head-->", () => `${head}\n    <script>${code}</script>`)
    .replace("<!--app-->", () => html);
  const file = path.join(dist, where, "index.html");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, out);
  console.log(where, `${(out.length / 1024).toFixed(0)} kB`);
}
// A wrong address keeps the look of the page, without its code.
const lost = shell
  .replace("<!--head-->", '<title>1bitcn</title><meta name="robots" content="noindex" />')
  .replace(/<script[\s\S]*?<\/script>/g, "")
  .replace(
    "<!--app-->",
    '<main style="display:grid;place-content:center;min-height:100vh;gap:16px;text-align:center"><h1 style="font-size:96px;font-weight:600">404</h1><a href="/">1bitcn</a></main>',
  );
fs.writeFileSync(path.join(dist, "404.html"), lost);
fs.rmSync(server, { recursive: true, force: true });
