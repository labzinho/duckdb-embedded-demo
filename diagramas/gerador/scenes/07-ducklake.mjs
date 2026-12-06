import { DUCK, S3, GRAY, WHITE, NOTE, OK, BAD, box, arr, text, frame, INK } from "../lib.mjs";

const els = [text(20, 10, "DuckLake: catálogo num banco, dados em Parquet no bucket", 30)];

els.push(box("duck", 600, 80, 300, 80, "DuckDB\nATTACH 'ducklake:lake.ducklake'", DUCK, { fontSize: 16 }));

// catálogo
els.push(...frame(20, 220, 560, 380, "catálogo: lake.ducklake (um banco DuckDB)", DUCK));
els.push(box(null, 50, 270, 500, 300,
  "ducklake_snapshot: as versões\nducklake_table, ducklake_column: o esquema\nducklake_data_file: os Parquets de cada versão\nducklake_delete_file: as linhas apagadas\nducklake_file_column_stats: min/max por arquivo\n...\n\ncada operação = uma transação SQL",
  WHITE, { fontSize: 15 }));

// bucket
els.push(...frame(640, 220, 840, 380, "s3://lakehouse/ducklake/main/pedidos/", S3));
const arqs = [
  ["ducklake-...8b8b.parquet", "CREATE: os pedidos de 2018", WHITE],
  ["ducklake-...8d01.parquet", "UPDATE: as linhas novas (status delivered)", OK],
  ["ducklake-...8d02-delete.parquet", "UPDATE: marca as linhas antigas como apagadas", BAD],
  ["ducklake-...8d1c-delete.parquet", "DELETE: marca os pedidos unavailable", BAD],
];
arqs.forEach(([nm, desc, c], i) => {
  els.push(box(null, 670, 270 + i * 75, 330, 55, nm, c, { fontSize: 14 }));
  els.push(text(1015, 285 + i * 75, desc, 15, INK));
});
els.push(text(670, 565, "nenhum arquivo é alterado: só acrescentados", 16, S3.s));

els.push(arr(700, 160, 300, 220, DUCK, { start: { id: "duck" } }));
els.push(text(330, 170, "metadados (SQL)", 15, DUCK.s));
els.push(arr(800, 160, 1000, 220, S3, { start: { id: "duck" } }));
els.push(text(930, 170, "dados (Parquet, httpfs)", 15, S3.s));

// linha do tempo
els.push(text(20, 630, "snapshots", 18, INK));
const snaps = ["0: schema main", "1: CREATE + INSERT", "2: UPDATE", "3: DELETE"];
snaps.forEach((t, i) => {
  els.push(box(`s${i}`, 140 + i * 330, 620, 260, 50, t, i === 3 ? DUCK : WHITE, { fontSize: 15 }));
  if (i) els.push(arr(140 + (i - 1) * 330 + 260, 645, 140 + i * 330, 645, GRAY, { start: { id: `s${i - 1}` }, end: { id: `s${i}` } }));
});
els.push(text(140, 685, "AT (VERSION => 1) lê a tabela como ela era no snapshot 1: só os arquivos válidos naquela versão", 15, GRAY.s));
export default els;
