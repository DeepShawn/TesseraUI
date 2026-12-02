const SVG = "http://www.w3.org/2000/svg";

let defs: SVGDefsElement | undefined;

export function svg(name: string, attributes: Record<string, string | number>): SVGElement {
  const element = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value));
  return element;
}

/** The page's one hidden `<defs>`, where every filter lives. */
export function container(): SVGDefsElement {
  if (defs?.isConnected) return defs;
  const existing = document.querySelector<SVGDefsElement>("svg[data-glisse-filters] > defs");
  if (existing) return (defs = existing);
  const root = svg("svg", { width: 0, height: 0, "aria-hidden": "true", "data-glisse-filters": "" });
  root.style.cssText = "position:absolute;pointer-events:none";
  defs = svg("defs", {}) as SVGDefsElement;
  root.append(defs);
  document.body.append(root);
  return defs;
}

/** Tessera's lazy material and the Vue controls can both register filters on this page. */
export function filterId(kind: string): string {
  const target = container();
  const next = Number(target.dataset.glisseNextFilter ?? 0);
  target.dataset.glisseNextFilter = String(next + 1);
  return `glisse-${kind}-${next}`;
}
