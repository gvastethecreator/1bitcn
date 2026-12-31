// Writes public/r/v1/<name>.json from src. `--check` only compares.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "public/r/v1");
const site = "https://1bitcn.gvaste.dev/r/v1/";
const folder = "src/components/1bitcn/";
const theme = "theme";
const { dependencies: versions } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

const read = (path) => readFileSync(join(root, path), "utf8").replaceAll("\r\n", "\n");
const names = readdirSync(join(root, folder)).map((file) => file.replace(".tsx", ""));
const described = Object.fromEntries(
  [...read("README.md").matchAll(/^\| `([a-z-]+)` +\| (.+?) +\|$/gm)].map((row) => [
    row[1],
    row[2],
  ]),
);

/** Every file a piece needs, its packages, and the other pieces it uses. */
function closure(name) {
  const own = `${folder}${name}.tsx`;
  const files = new Set();
  const packages = new Set();
  const links = new Set([theme]);
  const visit = (path) => {
    if (files.has(path)) return;
    if (path !== own && path.startsWith(folder)) {
      links.add(path.slice(folder.length, -4));
      return;
    }
    files.add(path);
    for (const [, wanted] of read(path).matchAll(/from\s+"([^"]+)"/g)) {
      if (wanted.startsWith("@/")) {
        const base = `src/${wanted.slice(2)}`;
        visit([`${base}.tsx`, `${base}.ts`].find((file) => existsSync(join(root, file))));
        continue;
      }
      const bare = wanted
        .split("/")
        .slice(0, wanted.startsWith("@") ? 2 : 1)
        .join("/");
      if (bare === "react") continue;
      if (!versions[bare]) throw new Error(`${path}: no version for ${bare}`);
      packages.add(`${bare}@${versions[bare]}`);
    }
  };
  visit(own);
  return { files: [...files].sort(), packages: [...packages].sort(), links: [...links].sort() };
}

const file = (path, target = path) => ({
  path,
  type: "registry:file",
  target,
  content: read(path),
});
const json = (value) => `${JSON.stringify(value)}\n`;
const item = (type, name, description, dependencies, registryDependencies, files) => ({
  $schema: "https://ui.shadcn.com/schema/registry-item.json",
  name,
  type,
  description,
  dependencies,
  registryDependencies,
  files,
});

const items = [
  item(
    "registry:style",
    theme,
    "The nine pairs of colors and the tones between them.",
    [],
    [],
    [
      file("src/1bitcn.css"),
      file("LICENSE.md", "licenses/1bitcn/LICENSE.md"),
      file("THIRD_PARTY_NOTICES.md", "licenses/1bitcn/THIRD_PARTY_NOTICES.md"),
    ],
  ),
  ...names.map((name) => {
    if (!described[name]) throw new Error(`README.md does not describe ${name}`);
    const { files, packages, links } = closure(name);
    return item(
      "registry:ui",
      name,
      described[name],
      packages,
      links.map((link) => `${site}${link}.json`),
      files.map((path) => file(path)),
    );
  }),
];
const written = new Map(items.map((entry) => [`${entry.name}.json`, json(entry)]));
written.set(
  "registry.json",
  json({
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name: "1bitcn",
    homepage: "https://1bitcn.gvaste.dev",
    items: items.map(({ $schema: _schema, files, ...entry }) => ({
      ...entry,
      files: files.map(({ content: _content, ...rest }) => rest),
    })),
  }),
);

const check = process.argv.includes("--check");
mkdirSync(out, { recursive: true });
const stale = [];
for (const [name, content] of written) {
  const path = join(out, name);
  if (existsSync(path) && readFileSync(path, "utf8").replaceAll("\r\n", "\n") === content) continue;
  stale.push(name);
  if (!check) writeFileSync(path, content);
}
const extra = readdirSync(out).filter((name) => !written.has(name));
console.log(`${items.length} entries, ${stale.length} ${check ? "out of date" : "written"}`);
if (extra.length) console.log(`Without a source: ${extra.join(" ")}`);
if (extra.length || (check && stale.length)) {
  console.log(stale.join(" "));
  process.exitCode = 1;
}
