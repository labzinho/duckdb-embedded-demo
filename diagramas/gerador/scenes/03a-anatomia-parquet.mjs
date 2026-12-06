import { DUCK, GRAY, WHITE, OK, BAD, box, text, frame, INK } from "../lib.mjs";

const els = [text(20, 10, "Anatomia de um arquivo Parquet", 34)];
els.push(...frame(20, 70, 1140, 640, "itens_ordenado.parquet", GRAY));

const cols = ["id_item", "data_pedido", "uf", "categoria", "preco"];
const rg = [
  ["row group 0", 115, "2017-01-01", "2017-02-10"],
  ["row group 1", 320, "2017-02-10", "2017-03-23"],
];
rg.forEach(([nome, y, mn, mx]) => {
  els.push(box(null, 40, y, 1100, 185, null, { s: DUCK.s, b: "#fffbea" }));
  els.push(text(55, y + 8, `${nome}  (122.880 linhas)`, 20, DUCK));
  cols.forEach((c, i) => {
    const lida = c === "preco";
    const stats = c === "data_pedido" ? `min ${mn}\nmax ${mx}` : "comprimido\nmin, max";
    els.push(box(null, 55 + i * 217, y + 45, 205, 125, `${lida ? "✓ " : ""}${c}\n${stats}`, lida ? OK : WHITE));
  });
});
els.push(text(470, 515, "⋮   (82 row groups)", 22, GRAY));
els.push(box(null, 40, 555, 1100, 135,
  "rodapé (footer)\nesquema: nome e tipo de cada coluna; onde começa cada column chunk\nestatísticas de cada chunk: min, max, nulos",
  GRAY));

els.push(text(20, 735, "Como o DuckDB usa isso", 26, INK));
els.push(box(null, 20, 785, 360, 210,
  "1. lê o rodapé primeiro\n\nparquet_metadata()\nmostra o que\nestá nele", WHITE));
els.push(box(null, 410, 785, 360, 210,
  "2. projection pushdown\n\nSELECT sum(preco) lê\nsó os chunks de preco\n(marcados com ✓)", OK));
els.push(box(null, 800, 785, 360, 210,
  "3. filter pushdown\n\nWHERE data_pedido >=\n'2025-12-01' pula todo\nrow group com max anterior\n(se o dado está ordenado)", BAD));
export default els;
