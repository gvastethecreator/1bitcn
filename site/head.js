// Runs before the first paint: the language on a first visit, and the pair.
(() => {
  const root = document.documentElement;
  const saved = (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  addEventListener("click", (event) => {
    const link = event.target.closest?.("[data-language]");
    if (!link) return;
    try {
      localStorage.setItem("language", link.dataset.language);
    } catch {}
  });
  const robot = /bot|crawl|spider|slurp|facebookexternalhit|preview|lighthouse/i;
  const inside = document.referrer.startsWith(`${location.origin}/`);
  if (location.pathname === "/" && !inside && !robot.test(navigator.userAgent)) {
    const wanted =
      saved("language") ||
      (navigator.languages || [navigator.language])
        .map((tag) => tag.slice(0, 2).toLowerCase())
        .find((tag) => tag === "es" || tag === "en");
    if (wanted === "es") return location.replace(`/es/${location.search}`);
  }
  const [palette, invert] = (saved("pair") ?? "").split(" ");
  if (palette) root.dataset.palette = palette;
  if (palette ? invert : matchMedia("(prefers-color-scheme: dark)").matches)
    root.dataset.invert = "on";
})();
