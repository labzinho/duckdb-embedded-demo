import { DUCK, S3, GRAY, WHITE, OK, BAD, box, arr, text, frame, INK } from "../lib.mjs";

const els = [
  text(20, 10, "DuckLake: catálogo num banco, dados no bucket", 34),
];
els.push(box("duck", 380, 70, 420, 90, "DuckDB\nATTACH 'ducklake:lake.ducklake'", DUCK));

// catálogo
els.push(...frame(20, 225, 540, 390, "catálogo: lake.ducklake", DUCK));
els.push(box(null, 40, 275, 500, 320,
  "um banco DuckDB com as tabelas:\n\nducklake_snapshot: as versões\nducklake_table, _column: o esquema\nducklake_data_file: os Parquets\nducklake_delete_file: os apagados\nducklake_file_column_stats\n\ncada operação = uma transação SQL",
  WHITE));

// bucket
els.push(...frame(600, 225, 560, 390, "s3://lakehouse/ducklake/main/pedidos/", S3));
const arqs = [
  ["ducklake-…8b8b.parquet", "CREATE: os pedidos de 2018", WHITE],
  ["ducklake-…8d01.parquet", "UPDATE: as linhas novas", OK],
  ["ducklake-…8d02-delete.parquet", "UPDATE: marca as antigas", BAD],
  ["ducklake-…8d1c-delete.parquet", "DELETE: marca as apagadas", BAD],
];
arqs.forEach(([nm, desc, c], i) => {
  els.push(box(null, 620, 270 + i * 72, 520, 62, `${nm}\n${desc}`, c));
});
els.push(text(620, 565, "nenhum arquivo é alterado: só acrescentado", 20, S3));

els.push(arr(450, 160, 290, 225, DUCK, { start: { id: "duck" } }));
els.push(text(130, 175, "metadados (SQL)", 20, DUCK));
els.push(arr(730, 160, 880, 225, S3, { start: { id: "duck" } }));
els.push(text(840, 175, "dados (Parquet)", 20, S3));

// linha do tempo
els.push(text(20, 645, "snapshots", 24, INK));
const snaps = ["0: schema main", "1: CREATE + INSERT", "2: UPDATE", "3: DELETE (atual)"];
snaps.forEach((t, i) => {
  els.push(box(`s${i}`, 20 + i * 290, 690, 250, 56, t, i === 3 ? DUCK : WHITE));
  if (i) els.push(arr(20 + (i - 1) * 290 + 250, 718, 20 + i * 290, 718, GRAY, { start: { id: `s${i - 1}` }, end: { id: `s${i}` } }));
});
els.push(text(20, 765, "AT (VERSION => 1) lê a tabela como ela era no snapshot 1:\nsó os arquivos válidos naquela versão", 20, GRAY));
export default els;
