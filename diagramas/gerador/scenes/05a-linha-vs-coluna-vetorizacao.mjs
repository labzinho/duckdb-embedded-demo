import { DUCK, SRV, GRAY, WHITE, NOTE, OK, BAD, box, arr, text, frame, INK } from "../lib.mjs";

const els = [text(20, 10, "Armazenamento por linha × por coluna, e execução vetorizada", 30)];
const C = ["#ffc9c9", "#a5d8ff", "#b2f2bb", "#ffec99"];
const nomes = ["id", "data", "uf", "preco"];

// por linha
els.push(...frame(20, 70, 680, 360, "Por linha (PostgreSQL, MySQL)", SRV));
for (let p = 0; p < 2; p++) {
  els.push(text(50, 115 + p * 140, `página ${p + 1}`, 15, GRAY.s));
  for (let r = 0; r < 3; r++) {
    nomes.forEach((nm, i) => {
      const leitura = true;
      els.push(box(null, 140 + i * 110, 105 + p * 140 + r * 36, 105, 32, nm, { s: i === 3 ? BAD.s : GRAY.s, b: C[i] }, { fontSize: 13 }));
    });
  }
}
els.push(text(50, 395, "sum(preco) lê as páginas inteiras: as quatro colunas", 16, BAD.s));

// por coluna
els.push(...frame(740, 70, 700, 360, "Por coluna (DuckDB, Parquet, ClickHouse)", DUCK));
nomes.forEach((nm, i) => {
  const alvo = nm === "preco";
  els.push(text(780 + i * 160, 110, nm, 16, INK));
  for (let r = 0; r < 6; r++) {
    els.push(box(null, 770 + i * 160, 140 + r * 38, 140, 34, "", { s: alvo ? OK.s : GRAY.s, b: C[i] }, { opacity: alvo ? 100 : 40 }));
  }
});
els.push(text(770, 395, "sum(preco) lê só o bloco de preco; valores parecidos juntos comprimem melhor", 16, OK.s));

// execução
els.push(...frame(20, 460, 1420, 300, "Execução", GRAY));
els.push(text(50, 505, "tupla a tupla", 18, BAD.s));
["leitura", "filtro", "soma"].forEach((op, i) => {
  els.push(box(`t${i}`, 220 + i * 230, 495, 150, 50, op, WHITE, { fontSize: 16 }));
  if (i) els.push(arr(220 + (i - 1) * 230 + 150, 520, 220 + i * 230, 520, BAD, { start: { id: `t${i - 1}` }, end: { id: `t${i}` } }));
});
els.push(text(910, 505, "uma linha por chamada: o custo de chamar\no operador se repete a cada linha", 15, BAD.s));

els.push(text(50, 625, "vetorizado", 18, OK.s));
["leitura", "filtro", "soma"].forEach((op, i) => {
  els.push(box(`v${i}`, 220 + i * 230, 610, 150, 50, op, DUCK, { fontSize: 16 }));
  if (i) els.push(arr(220 + (i - 1) * 230 + 150, 635, 220 + i * 230, 635, OK, { start: { id: `v${i - 1}` }, end: { id: `v${i}` } }));
});
for (let k = 0; k < 8; k++) els.push(box(null, 380 + k * 9, 670, 8, 60, "", { s: OK.s, b: "#ffec99" }, { strokeWidth: 1, roundness: null }));
els.push(text(470, 690, "vetor de 2.048 valores de uma coluna", 15, OK.s));
els.push(text(910, 615, "um laço curto sobre 2.048 valores, que cabem\nno cache do processador; o compilador usa SIMD", 15, OK.s));
export default els;
