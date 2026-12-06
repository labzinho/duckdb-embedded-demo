import { DUCK, SRV, GRAY, WHITE, OK, BAD, box, arr, text, frame, INK } from "../lib.mjs";

const els = [text(20, 10, "Por linha × por coluna, e execução vetorizada", 34)];
const C = ["#ffc9c9", "#a5d8ff", "#b2f2bb", "#ffec99"];
const nomes = ["id", "data", "uf", "preco"];

// por linha
els.push(...frame(20, 75, 560, 400, "Por linha (PostgreSQL, MySQL)", SRV));
for (let p = 0; p < 2; p++) {
  els.push(text(40, 130 + p * 140, `página ${p + 1}`, 20, GRAY));
  for (let r = 0; r < 3; r++) {
    nomes.forEach((nm, i) => {
      els.push(box(null, 150 + i * 102, 122 + p * 140 + r * 40, 96, 36, nm, { s: i === 3 ? BAD.s : GRAY.s, b: C[i] }));
    });
  }
}
els.push(text(40, 400, "sum(preco) lê as páginas inteiras:\nas quatro colunas", 20, BAD));

// por coluna
els.push(...frame(600, 75, 560, 400, "Por coluna (DuckDB, Parquet)", DUCK));
nomes.forEach((nm, i) => {
  const alvo = nm === "preco";
  els.push(text(625 + i * 132, 122, alvo ? "✓ preco" : nm, 20, alvo ? OK : INK));
  for (let r = 0; r < 6; r++) {
    els.push(box(null, 620 + i * 132, 158 + r * 38, 115, 32, "", { s: alvo ? OK.s : GRAY.s, b: C[i] }, { opacity: alvo ? 100 : 35 }));
  }
});
els.push(text(620, 400, "sum(preco) lê só o bloco de preco;\nvalores parecidos juntos comprimem melhor", 20, OK));

// execução
els.push(...frame(20, 505, 1140, 345, "Execução", GRAY));
els.push(text(40, 565, "tupla a\ntupla", 22, BAD));
["leitura", "filtro", "soma"].forEach((op, i) => {
  els.push(box(`t${i}`, 170 + i * 200, 560, 150, 52, op, WHITE));
  if (i) els.push(arr(170 + (i - 1) * 200 + 150, 586, 170 + i * 200, 586, BAD, { start: { id: `t${i - 1}` }, end: { id: `t${i}` } }));
});
els.push(text(760, 550, "uma linha por chamada: o custo\nde chamar o operador se repete\na cada linha", 20, BAD));

els.push(text(40, 700, "vetori-\nzado", 22, OK));
["leitura", "filtro", "soma"].forEach((op, i) => {
  els.push(box(`v${i}`, 170 + i * 200, 695, 150, 52, op, DUCK));
  if (i) els.push(arr(170 + (i - 1) * 200 + 150, 721, 170 + i * 200, 721, OK, { start: { id: `v${i - 1}` }, end: { id: `v${i}` } }));
});
for (let k = 0; k < 8; k++) els.push(box(null, 175 + k * 10, 765, 9, 60, "", { s: OK.s, b: "#ffec99" }, { strokeWidth: 1, roundness: null }));
els.push(text(275, 780, "vetor de 2.048 valores de uma coluna", 20, OK));
els.push(text(760, 685, "um laço curto sobre 2.048 valores,\nque cabem no cache do processador;\no compilador usa SIMD", 20, OK));
export default els;
