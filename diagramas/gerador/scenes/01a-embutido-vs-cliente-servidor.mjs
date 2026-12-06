import { DUCK, SRV, PY, S3, GRAY, NOTE, WHITE, box, arr, text, frame, INK } from "../lib.mjs";

const els = [text(20, 10, "Cliente-servidor × embutido", 34)];

// Cliente-servidor
els.push(...frame(20, 70, 1140, 330, "Cliente-servidor (PostgreSQL, MySQL, ClickHouse)", SRV));
els.push(box("app1", 50, 125, 280, 115, "processo da\naplicação\n(script, BI, API)", PY));
els.push(box("srv", 560, 125, 280, 115, "processo do banco\n(servidor)", SRV));
els.push(arr(330, 160, 560, 160, SRV, { start: { id: "app1" }, end: { id: "srv" } }));
els.push(text(370, 125, "SQL pela rede", 20, SRV));
els.push(arr(560, 205, 330, 205, SRV, { start: { id: "srv" }, end: { id: "app1" } }));
els.push(text(365, 212, "resultado\nserializado", 20, SRV));
els.push(box("disco1", 890, 125, 250, 115, "disco do servidor\n(formato próprio)", GRAY));
els.push(arr(840, 182, 890, 182, GRAY, { start: { id: "srv" }, end: { id: "disco1" } }));
els.push(text(50, 275, "antes da primeira consulta: instalar e configurar o servidor, criar usuários\ne permissões, abrir portas e carregar os dados para dentro dele", 20, INK));
els.push(text(50, 350, "dois processos, uma rede no meio", 22, SRV));

// Embutido
els.push(...frame(20, 430, 1140, 320, "Embutido (DuckDB, SQLite)", DUCK));
els.push(box("proc", 50, 480, 660, 160, null, PY, { strokeStyle: "solid" }));
els.push(text(65, 488, "um processo só: a aplicação", 20, PY));
els.push(box("codigo", 80, 530, 240, 85, "seu código\n(Python, CLI)", WHITE));
els.push(box("duck", 440, 530, 240, 85, "DuckDB\n(biblioteca)", DUCK));
els.push(arr(320, 555, 440, 555, DUCK, { start: { id: "codigo" }, end: { id: "duck" }, startArrowhead: "arrow" }));
els.push(text(335, 563, "mesma\nmemória", 20, DUCK));

const fontes = [["CSV", WHITE], ["Parquet", WHITE], ["s3://bucket/...", S3], ["olist.duckdb", DUCK]];
fontes.forEach(([t, c], i) => {
  const y = 470 + i * 66;
  els.push(box(`f${i}`, 860, y, 270, 52, t, c));
  els.push(arr(680, 572, 860, y + 26, GRAY, { start: { id: "duck" }, end: { id: `f${i}` } }));
});
els.push(text(50, 665, "lê os arquivos onde eles estão:\nnada para instalar, nada para carregar antes", 20, INK));

els.push(box(null, 20, 780, 1140, 100,
  "Cliente-servidor: muitos usuários e aplicações compartilham um banco central.\n" +
  "Embutido: o banco vive dentro de quem pergunta; sem rede e sem servidor,\n" +
  "mas com um processo escritor por vez.",
  NOTE, { strokeWidth: 1 }));
export default els;
