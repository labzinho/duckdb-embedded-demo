import { DUCK, GRAY, WHITE, NOTE, OK, box, arr, text } from "../lib.mjs";

const els = [text(20, 10, "Particionamento no estilo Hive", 32)];
els.push(box("raiz", 40, 80, 300, 56, "particionado/", WHITE, { fontSize: 18 }));

const anos = ["ano=2017/", "ano=2018/", "⋮", "ano=2024/", "ano=2025/"];
anos.forEach((a, i) => {
  const y = 170 + i * 90;
  if (a === "⋮") { els.push(text(130, y + 10, "⋮", 26, GRAY.s)); return; }
  const ativo = a === "ano=2025/";
  els.push(box(`a${i}`, 100, y, 220, 56, a, ativo ? DUCK : GRAY, { fontSize: 17, opacity: ativo ? 100 : 60 }));
  els.push(arr(70, 136, 100, y + 28, GRAY, { via: [[70, y + 28]], opacity: 60 }));
});
const meses = ["mes=1/", "mes=2/", "⋮", "mes=11/", "mes=12/"];
meses.forEach((m, i) => {
  const y = 300 + i * 80;
  if (m === "⋮") { els.push(text(470, y + 6, "⋮", 26, GRAY.s)); return; }
  const ativo = m === "mes=12/";
  els.push(box(`m${i}`, 420, y, 180, 50, m, ativo ? DUCK : GRAY, { fontSize: 16, opacity: ativo ? 100 : 60 }));
  els.push(arr(360, 558, 420, y + 25, GRAY, { via: [[360, y + 25]], opacity: 60 }));
});
els.push(arr(320, 558, 360, 558, GRAY, {}));
els.push(box("arq", 680, 600, 260, 56, "data_0.parquet", OK, { fontSize: 16 }));
els.push(arr(600, 645, 680, 628, OK, { start: { id: "m4" }, end: { id: "arq" } }));

els.push(box("q", 680, 110, 780, 120,
  "SELECT sum(preco)\nFROM read_parquet('particionado/**/*.parquet', hive_partitioning = true)\nWHERE ano = 2025 AND mes = 12",
  WHITE, { fontSize: 15, labelExtra: { fontFamily: 3 } }));
els.push(box(null, 720, 270, 700, 200,
  "O valor da partição está no NOME do diretório, não dentro do arquivo.\n\n" +
  "O DuckDB transforma ano=2025 e mes=12 em colunas e usa o WHERE\npara escolher os arquivos ANTES de abri-los:\n" +
  "Scanning Files: 1/108.\n\nOs outros 107 arquivos nem são lidos.",
  NOTE, { fontSize: 15, strokeWidth: 1 }));
els.push(arr(1080, 470, 810, 600, DUCK, { end: { id: "arq" } }));
export default els;
