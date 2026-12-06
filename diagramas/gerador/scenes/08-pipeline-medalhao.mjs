import { DUCK, S3, PY, GRAY, WHITE, NOTE, BRONZE, PRATA, OURO, box, arr, text, frame } from "../lib.mjs";

const els = [text(20, 10, "O pipeline em camadas: bronze → prata → ouro", 32)];

els.push(box("orig", 20, 180, 200, 130, "CSVs da Olist\n(origem)", WHITE));
els.push(...frame(260, 80, 1020, 360, "bucket s3://lakehouse", S3));
els.push(box("bz", 290, 160, 280, 170, "BRONZE\nbronze/olist/*.csv\n\no dado como chegou,\nsem nenhuma alteração", BRONZE, { fontSize: 16 }));
els.push(box("pt", 640, 160, 280, 170, "PRATA\nprata/pedidos.parquet\nprata/itens.parquet\n\ntipado, limpo, juntado", PRATA, { fontSize: 16 }));
els.push(box("ou", 990, 160, 270, 170, "OURO\nouro/vendas_mensais\nouro/entrega_avaliacao\n\npronto para a pergunta", OURO, { fontSize: 16 }));

els.push(arr(220, 245, 290, 245, BRONZE, { start: { id: "orig" }, end: { id: "bz" } }));
els.push(text(222, 212, "aws s3 cp", 14, BRONZE.s));
els.push(arr(570, 245, 640, 245, DUCK, { start: { id: "bz" }, end: { id: "pt" } }));
els.push(arr(920, 245, 990, 245, DUCK, { start: { id: "pt" }, end: { id: "ou" } }));

els.push(box(null, 560, 360, 520, 60, "pipeline.sql  (duckdb -f pipeline.sql)\nlê a bronze, grava a prata; lê a prata, grava a ouro", DUCK, { fontSize: 15 }));

els.push(box("c1", 1330, 100, 180, 60, "DuckDB", DUCK, { fontSize: 15 }));
els.push(box("c2", 1330, 210, 180, 60, "script Python", PY, { fontSize: 15 }));
els.push(box("c3", 1330, 320, 180, 60, "painel de BI", WHITE, { fontSize: 15 }));
["c1", "c2", "c3"].forEach((id) => els.push(arr(1260, 245, 1330, id === "c1" ? 130 : id === "c2" ? 240 : 350, GRAY, { start: { id: "ou" }, end: { id } })));

els.push(box(null, 20, 470, 1490, 60,
  "Se um erro aparecer na prata, ela é refeita a partir da bronze, sem voltar à origem. O pipeline é idempotente: rodar de novo\n" +
  "regrava a prata e a ouro com o mesmo resultado. Nenhum estado fica fora do bucket: o DuckDB roda em memória e termina.",
  NOTE, { fontSize: 15, strokeWidth: 1 }));
export default els;
