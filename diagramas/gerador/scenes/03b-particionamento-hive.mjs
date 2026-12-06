import { DUCK, GRAY, WHITE, NOTE, OK, box, arr, text } from "../lib.mjs";

const els = [text(20, 10, "Particionamento no estilo Hive", 34)];
els.push(box("raiz", 20, 80, 280, 56, "particionado/", WHITE));

// anos
const anos = ["ano=2017/", "ano=2018/", "⋮", "ano=2024/", "ano=2025/ ✓"];
anos.forEach((a, i) => {
  const y = 165 + i * 70;
  if (a === "⋮") { els.push(text(150, y + 2, "⋮", 26, GRAY)); return; }
  const ativo = a.startsWith("ano=2025");
  els.push(box(`a${i}`, 80, y, 220, 50, a, ativo ? DUCK : GRAY));
  els.push(arr(50, 136, 80, y + 25, GRAY, { via: [[50, y + 25]] }));
});
// meses de ano=2025
const meses = ["mes=1/", "mes=2/", "⋮", "mes=11/", "mes=12/ ✓"];
meses.forEach((m, i) => {
  const y = 445 + i * 65;
  if (m === "⋮") { els.push(text(420, y, "⋮", 26, GRAY)); return; }
  const ativo = m.startsWith("mes=12");
  els.push(box(`m${i}`, 370, y, 200, 48, m, ativo ? DUCK : GRAY));
  els.push(arr(335, 470, 370, y + 24, GRAY, { via: [[335, y + 24]] }));
});
els.push(arr(300, 470, 335, 470, GRAY, {}));
els.push(box("arq", 370, 790, 260, 52, "data_0.parquet ✓", OK));
els.push(arr(470, 753, 470, 790, OK, { start: { id: "m4" }, end: { id: "arq" } }));

// código como texto solto dentro da caixa (rótulo alinhado à esquerda encosta na borda)
els.push(box("q", 650, 80, 510, 170, null, WHITE));
els.push(text(675, 98,
  "SELECT sum(preco)\nFROM read_parquet(\n  'particionado/**/*.parquet',\n  hive_partitioning = true)\nWHERE ano = 2025 AND mes = 12",
  20, "#1e1e1e", { fontFamily: 3 }));
els.push(box("nota", 650, 290, 510, 270,
  "O valor da partição está no NOME\ndo diretório, não dentro do arquivo.\n\n" +
  "O DuckDB transforma ano e mes em\ncolunas e usa o WHERE para escolher\nos arquivos ANTES de abri-los:\n" +
  "Scanning Files: 1/108.\nOs outros 107 nem são lidos.",
  NOTE, { strokeWidth: 1 }));
els.push(arr(800, 560, 630, 810, DUCK, { start: { id: "nota" }, end: { id: "arq" } }));
export default els;
