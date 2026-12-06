import { DUCK, GRAY, WHITE, NOTE, OK, BAD, box, arr, text, frame, INK } from "../lib.mjs";

const els = [text(20, 10, "Anatomia de um arquivo Parquet", 32)];
els.push(...frame(20, 70, 1000, 620, "itens_ordenado.parquet", GRAY));

const cols = ["id_item", "data_pedido", "uf", "categoria", "preco"];
const rg = [
  ["row group 0", "122.880 linhas", 110, "2017-01-01", "2017-02-10"],
  ["row group 1", "122.880 linhas", 290, "2017-02-10", "2017-03-23"],
];
rg.forEach(([nome, faixa, y, mn, mx], r) => {
  els.push(box(null, 50, y, 940, 160, null, { s: DUCK.s, b: "#fffbea" }));
  els.push(text(65, y + 8, `${nome}  (${faixa})`, 17, DUCK.s));
  cols.forEach((c, i) => {
    const destaque = c === "preco";
    const cor = destaque ? OK : WHITE;
    const stats = c === "data_pedido" ? `min ${mn}\nmax ${mx}` : "min · max · nulos";
    els.push(box(null, 65 + i * 184, y + 40, 170, 105, `${c}\nvalores comprimidos\n${stats}`, cor, { fontSize: 13 }));
  });
});
els.push(text(470, 462, "⋮   (82 row groups)", 20, GRAY.s));
els.push(box("rodape", 50, 510, 940, 150,
  "rodapé (footer)\n\nesquema: nome e tipo de cada coluna\nonde começa cada column chunk no arquivo\nestatísticas de cada chunk: min, max, nulos",
  GRAY, { fontSize: 16 }));

els.push(text(1060, 90, "Como o DuckDB usa isso", 22, INK));
els.push(box(null, 1060, 140, 460, 140,
  "1. lê o rodapé primeiro\n(parquet_metadata mostra o que está nele)",
  WHITE, { fontSize: 16 }));
els.push(box(null, 1060, 310, 460, 140,
  "2. projection pushdown\nSELECT sum(preco): lê só os chunks de preco\n(os verdes), e pula as outras colunas",
  OK, { fontSize: 16 }));
els.push(box(null, 1060, 480, 460, 170,
  "3. filter pushdown\nWHERE data_pedido >= '2025-12-01':\nse o max do row group é anterior,\no row group inteiro é pulado.\nSó funciona se os dados estiverem ordenados.",
  BAD, { fontSize: 16 }));
els.push(arr(1060, 560, 990, 240, BAD, { strokeStyle: "dashed" }));
export default els;
