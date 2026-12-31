import { prerender } from "react-dom/static";
import { App } from "./App";
import { site } from "./config";
import { text, type Locale } from "./text";

const paths = { en: "/", es: "/es/" } as const;
export const locales: Locale[] = ["en", "es"];

export async function page(locale: Locale) {
  const { title, description } = text[locale];
  const url = site + paths[locale];
  const head = [
    `<title>1bitcn</title>`,
    `<meta name="description" content="${description}" />`,
    `<link rel="canonical" href="${url}" />`,
    ...locales.map((id) => `<link rel="alternate" hreflang="${id}" href="${site + paths[id]}" />`),
    `<link rel="alternate" hreflang="x-default" href="${site}/" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="1bitcn" />`,
    `<meta property="og:title" content="1bitcn: ${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:locale" content="${locale === "en" ? "en_US" : "es_AR"}" />`,
    `<meta property="og:image" content="${site}/social.${locale}.png" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${title}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ].join("\n    ");
  const { prelude } = await prerender(<App locale={locale} />);
  return { path: paths[locale], head, html: await new Response(prelude).text() };
}
