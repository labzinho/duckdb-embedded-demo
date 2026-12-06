import { DUCK, S3, PY, GRAY, WHITE, NOTE, BRONZE, PRATA, OURO, box, arr, text, frame } from "../lib.mjs";

const els = [text(20, 10, "O pipeline em camadas: bronze → prata → ouro", 34)];

els.push(box("orig", 180, 70, 300, 80, "CSVs da Olist\n(origem)", WHITE));
els.push(...frame(20, 200, 1140, 290, "bucket s3://lakehouse", S3));
els.push(box("bz", 45, 255, 330, 205, "BRONZE\nbronze/olist/*.csv\n\no dado como chegou,\nsem alteração", BRONZE));
els.push(box("pt", 425, 255, 330, 205, "PRATA\nprata/pedidos.parquet\nprata/itens.parquet\n\ntipado, limpo, juntado", PRATA));
els.push(box("ou", 805, 255, 330, 205, "OURO\nouro/vendas_mensais\nouro/entrega_avaliacao\n\npronto para a pergunta", OURO));

els.push(arr(330, 150, 330, 255, BRONZE, { start: { id: "orig" }, end: { id: "bz" } }));
els.push(text(345, 160, "aws s3 cp", 20, BRONZE));
els.push(arr(375, 357, 425, 357, DUCK, { start: { id: "bz" }, end: { id: "pt" } }));
els.push(arr(755, 357, 805, 357, DUCK, { start: { id: "pt" }, end: { id: "ou" } }));

els.push(box(null, 20, 520, 500, 115, "pipeline.sql (duckdb -f pipeline.sql)\nlê a bronze → grava a prata\nlê a prata → grava a ouro", DUCK));

const cons = [["c1", "DuckDB", DUCK], ["c2", "Python", PY], ["c3", "painel de BI", WHITE]];
cons.forEach(([id, t, c], i) => {
  els.push(box(id, 570 + i * 200, 545, 180, 55, t, c));
  els.push(arr(970, 460, 660 + i * 200, 545, GRAY, { start: { id: "ou" }, end: { id } }));
});
els.push(text(570, 610, "quem consome a camada ouro", 20, GRAY));

els.push(box(null, 20, 665, 1140, 100,
  "Se um erro aparecer na prata, ela é refeita a partir da bronze, sem voltar à origem.\n" +
  "O pipeline é idempotente: rodar de novo regrava a prata e a ouro com o mesmo resultado.\n" +
  "Nenhum estado fica fora do bucket: o DuckDB roda em memória e termina.",
  NOTE, { strokeWidth: 1 }));
export default els;
