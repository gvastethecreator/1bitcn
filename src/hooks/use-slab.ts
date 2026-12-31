"use client";

import * as React from "react";

type Box = { x: number; y: number; w: number; h: number };

function parseTime(value: string) {
  const text = value.trim();
  const number = Number.parseFloat(text);
  if (!Number.isFinite(number)) return 0;
  return text.endsWith("ms") ? number : text.endsWith("s") ? number * 1000 : 0;
}

/** How long a choice takes to travel, in milliseconds. */
function travelTime(element: Element) {
  return parseTime(getComputedStyle(element).getPropertyValue("--bit-motion-moderate"));
}

function travelEase(element: Element) {
  return getComputedStyle(element).getPropertyValue("--bit-ease").trim() || "ease-out";
}

/** False when the reader asks for less motion. */
function motionAllowed(element: Element) {
  return (
    typeof element.animate === "function" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** The element's box in the container's content coordinates (scroll-proof). */
function boxIn(element: Element, container: Element): Box {
  const rect = element.getBoundingClientRect();
  const frame = container.getBoundingClientRect();
  return {
    x: rect.left - frame.left + container.scrollLeft,
    y: rect.top - frame.top + container.scrollTop,
    w: rect.width,
    h: rect.height,
  };
}

/** The running transform of an element, as translate and scale parts. */
function readTransform(element: Element) {
  const value = getComputedStyle(element).transform;
  const matrix = new DOMMatrixReadOnly(!value || value === "none" ? undefined : value);
  return { x: matrix.m41, y: matrix.m42, sx: matrix.m11, sy: matrix.m22 };
}

/** Samples of a slab's travel: the curve is played as straight segments. */
const SLAB_SAMPLES = 16;

/** A CSS `cubic-bezier()` as a function of time; anything else is linear. */
function cssEase(value: string): (t: number) => number {
  const match =
    /cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)/.exec(value);
  if (!match) return (t) => t;
  const [x1, y1, x2, y2] = match.slice(1).map(Number);
  const at = (a: number, b: number, t: number) =>
    3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let low = 0;
    let high = 1;
    let t = x;
    for (let i = 0; i < 24; i++) {
      t = (low + high) / 2;
      if (at(x1, x2, t) < x) low = t;
      else high = t;
    }
    return at(y1, y2, t);
  };
}

type SlabOptions = {
  /** The slab (or the line tab's bar), inside the container. */
  slab: string;
  /** The chosen item; when it changes and the slab moves, the slab travels. */
  active: string;
  /**
   * The items whose labels the slab covers. While it travels, the slab rises
   * over them carrying a paper copy of their labels, held still by the
   * inverse of its own move, so the slab is a window that shows them inverted
   * at every frame (no label is ink on ink). The container carries
   * `data-slab-travel` meanwhile; app/motion.css sets every label to ink.
   */
  labels?: string;
};

/**
 * A selection slab or bar (segmented, tabs, toggle group) travels to the new
 * choice: when the element `active` names changes and the slab moves, it is
 * drawn where it was and plays the move (translate and scale, the moderate
 * token). A resize moves it at once. Keyboard use and reduced motion land at
 * once.
 */
function useSlab(
  containerRef: React.RefObject<HTMLElement | null>,
  { slab, active, labels }: SlabOptions,
) {
  React.useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof MutationObserver === "undefined") return;
    let last: { box: Box; target: Element | null } | null = null;
    let travel: { slab: Animation; copy: HTMLElement | null } | null = null;

    const read = () => {
      const element = container.querySelector<HTMLElement>(slab);
      return element && !element.hidden && element.getClientRects().length ? element : null;
    };
    // The slab's box in the container without its running move.
    const layoutOf = (element: HTMLElement) => {
      const box = boxIn(element, container);
      if (!travel) return box;
      const t = readTransform(element);
      return {
        x: box.x - t.x,
        y: box.y - t.y,
        w: t.sx ? box.w / t.sx : box.w,
        h: t.sy ? box.h / t.sy : box.h,
      };
    };
    const end = () => {
      if (!travel) return;
      travel.slab.cancel();
      travel.copy?.remove();
      container.removeAttribute("data-slab-travel");
      travel = null;
    };
    const start = read();
    if (start)
      last = {
        box: boxIn(start, container),
        target: container.querySelector(active),
      };

    const observer = new MutationObserver(() => {
      const element = read();
      if (!element) {
        end();
        last = null;
        return;
      }
      const target = container.querySelector(active);
      const layout = layoutOf(element);
      // A mutation that leaves the slab where it is (a label, the copy, a new
      // choice whose slab is placed in a later mutation) moves nothing and
      // stops nothing; the last choice stays the one the slab left from.
      if (last && sameBox(layout, last.box)) return;
      // Where the slab is drawn now: its last place moved by the running
      // travel (the new place is already in the layout).
      const before = last ? (travel ? drawnSlab(element, last.box) : last.box) : null;
      end();
      const now = boxIn(element, container);
      const chosen = Boolean(last && target !== last.target);
      last = { box: now, target };
      if (!before || !chosen || sameBox(before, now)) return;
      if (!motionAllowed(element)) return;
      const dx = before.x - now.x;
      const dy = before.y - now.y;
      const sx = now.w > 0 ? before.w / now.w : 1;
      const sy = now.h > 0 ? before.h / now.h : 1;
      const ease = cssEase(travelEase(element));
      const steps = Array.from({ length: SLAB_SAMPLES + 1 }, (_, i) => {
        const rest = 1 - ease(i / SLAB_SAMPLES);
        return {
          offset: i / SLAB_SAMPLES,
          dx: Math.round(dx * rest),
          dy: Math.round(dy * rest),
          sx: 1 + (sx - 1) * rest,
          sy: 1 + (sy - 1) * rest,
        };
      });
      const timing = {
        duration: travelTime(element),
        easing: "linear",
      };
      // The slab's CSS sets `transform-origin: 0 0` (app/motion.css): an
      // inline style here would come back to this observer.
      const move = element.animate(
        steps.map((s) => ({
          offset: s.offset,
          transform:
            s.offset === 1 ? "none" : `translate(${s.dx}px, ${s.dy}px) scale(${s.sx}, ${s.sy})`,
        })),
        timing,
      );
      let copy: HTMLElement | null = null;
      if (labels) {
        copy = labelCopy(container, element, now, labels);
        element.append(copy);
        container.setAttribute("data-slab-travel", "");
        copy.animate(
          steps.map((s) => ({
            offset: s.offset,
            transform:
              s.offset === 1
                ? "none"
                : `scale(${1 / s.sx}, ${1 / s.sy}) translate(${-s.dx}px, ${-s.dy}px)`,
          })),
          timing,
        );
      }
      travel = { slab: move, copy };
      move.onfinish = () => {
        if (travel?.slab === move) end();
      };
    });
    observer.observe(container, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: [
        "style",
        "hidden",
        "data-active",
        "aria-checked",
        "aria-selected",
        "aria-pressed",
      ],
    });
    return () => {
      observer.disconnect();
      end();
    };
  }, [containerRef, slab, active, labels]);
}

function drawnSlab(element: Element, layout: Box): Box {
  const t = readTransform(element);
  return {
    x: layout.x + t.x,
    y: layout.y + t.y,
    w: layout.w * t.sx,
    h: layout.h * t.sy,
  };
}

/**
 * A paper copy of the labels, laid out where they are, to ride inside the
 * slab: each item is cloned without its ids, state or focus, at its place
 * relative to the slab. Hidden from assistive tech and from the pointer.
 */
function labelCopy(container: HTMLElement, slab: HTMLElement, slabBox: Box, selector: string) {
  const copy = document.createElement("span");
  copy.setAttribute("aria-hidden", "true");
  copy.setAttribute("data-slot", "slab-copy");
  copy.inert = true;
  // The other ink, held at the corner of the slab.
  Object.assign(copy.style, {
    position: "absolute",
    top: "0",
    left: "0",
    color: "var(--bit-paper)",
    pointerEvents: "none",
    transformOrigin: "0 0",
  });
  // As large as the container, so a clone's own percentages (a button's
  // `max-width: 100%`) resolve as they do on the real item.
  copy.style.width = `${container.scrollWidth}px`;
  copy.style.height = `${container.scrollHeight}px`;
  const frame = container.getBoundingClientRect();
  for (const item of container.querySelectorAll<HTMLElement>(selector)) {
    const rect = item.getBoundingClientRect();
    const clone = item.cloneNode(true) as HTMLElement;
    for (const node of [clone, ...clone.querySelectorAll("*")]) {
      for (const name of [
        "id",
        "data-active",
        "data-pressed",
        "aria-selected",
        "aria-checked",
        "aria-pressed",
        "tabindex",
      ])
        node.removeAttribute(name);
    }
    Object.assign(clone.style, {
      position: "absolute",
      left: `${rect.left - frame.left + container.scrollLeft - slabBox.x - slab.clientLeft}px`,
      top: `${rect.top - frame.top + container.scrollTop - slabBox.y - slab.clientTop}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      minWidth: "0",
      maxWidth: "none",
      margin: "0",
      translate: "none",
    });
    copy.append(clone);
  }
  return copy;
}

function sameBox(a: Box, b: Box) {
  return (
    Math.abs(a.x - b.x) < 0.5 &&
    Math.abs(a.y - b.y) < 0.5 &&
    Math.abs(a.w - b.w) < 0.5 &&
    Math.abs(a.h - b.h) < 0.5
  );
}

export { useSlab };
