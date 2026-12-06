// Helpers da API de skeleton do Excalidraw + paleta dos diagramas do lab DuckDB.
export const DUCK = { s: "#e67700", b: "#fff3bf" };   // DuckDB (amarelo)
export const S3 = { s: "#1971c2", b: "#d0ebff" };     // object storage
export const PY = { s: "#2f9e44", b: "#d3f9d8" };     // Python / aplicação
export const ARROW = { s: "#6741d9", b: "#e5dbff" };  // Apache Arrow
export const SRV = { s: "#c2255c", b: "#ffdeeb" };    // servidor de banco
export const GRAY = { s: "#868e96", b: "#f1f3f5" };
export const NOTE = { s: "#1e1e1e", b: "#fff9db" };
export const OK = { s: "#2f9e44", b: "#d3f9d8" };
export const BAD = { s: "#e03131", b: "#ffe3e3" };
export const WHITE = { s: "#1e1e1e", b: "#ffffff" };
export const BRONZE = { s: "#a0522d", b: "#f4e1d2" };
export const PRATA = { s: "#495057", b: "#e9ecef" };
export const OURO = { s: "#b08900", b: "#fff3bf" };
export const INK = "#1e1e1e";

let n = 0;
const uid = (p) => `${p}${++n}`;

export function box(id, x, y, w, h, text, c, extra = {}) {
  const el = {
    type: "rectangle", id: id || uid("r"), x, y, width: w, height: h,
    strokeColor: c.s, backgroundColor: c.b, fillStyle: "solid",
    strokeWidth: 2, roughness: 1, roundness: { type: 3 }, ...extra,
  };
  if (text) el.label = { text, fontSize: extra.fontSize || 18, strokeColor: INK, ...(extra.labelExtra || {}) };
  delete el.fontSize; delete el.labelExtra;
  return el;
}
export function frame(x, y, w, h, title, c, extra = {}) {
  return [
    box(null, x, y, w, h, null, { s: c.s, b: "transparent" }, { strokeStyle: "dashed", roundness: null, ...extra }),
    text(x + 14, y + 10, title, extra.titleSize || 18, c.s),
  ];
}
export function arr(x1, y1, x2, y2, c = WHITE, extra = {}) {
  const via = extra.via || [];
  delete extra.via;
  const pts = [[0, 0], ...via.map(([a, b]) => [a - x1, b - y1]), [x2 - x1, y2 - y1]];
  return { type: "arrow", x: x1, y: y1, width: Math.abs(x2 - x1), height: Math.abs(y2 - y1), points: pts,
    strokeColor: c.s, strokeWidth: 2, roughness: 1, endArrowhead: "arrow", ...extra };
}
export function text(x, y, t, size = 18, color = INK, extra = {}) {
  return { type: "text", x, y, text: t, fontSize: size, strokeColor: color, ...extra };
}
