import { DUCK, SRV, PY, S3, GRAY, NOTE, WHITE, box, arr, text, frame, INK } from "../lib.mjs";

const els = [text(20, 10, "Cliente-servidor × embutido", 32)];

// Cliente-servidor
els.push(...frame(20, 70, 680, 470, "Cliente-servidor (PostgreSQL, MySQL, ClickHouse)", SRV));
els.push(box("app1", 50, 130, 240, 110, "processo da aplicação\n(script, BI, API)", PY));
els.push(box("srv", 430, 130, 240, 110, "processo do banco\n(servidor)", SRV));
els.push(arr(290, 165, 430, 165, SRV, { start: { id: "app1" }, end: { id: "srv" } }));
els.push(text(305, 132, "SQL pela rede", 15, SRV.s));
els.push(arr(430, 210, 290, 210, SRV, { start: { id: "srv" }, end: { id: "app1" } }));
els.push(text(300, 218, "resultado serializado", 15, SRV.s));
els.push(box("disco1", 430, 320, 240, 90, "disco do servidor\n(formato próprio)", GRAY));
els.push(arr(550, 240, 550, 320, GRAY, { start: { id: "srv" }, end: { id: "disco1" } }));
els.push(text(50, 300, "antes da primeira consulta:\n• instalar e configurar o servidor\n• criar usuários e permissões\n• abrir portas\n• carregar os dados para dentro dele", 16, INK));
els.push(text(50, 470, "dois processos, uma rede no meio", 17, SRV.s));

// Embutido
els.push(...frame(740, 70, 700, 470, "Embutido (DuckDB, SQLite)", DUCK));
els.push(box("proc", 770, 120, 640, 160, null, PY, { strokeStyle: "solid" }));
els.push(text(785, 128, "um processo só: a aplicação", 16, PY.s));
els.push(box("codigo", 800, 170, 230, 90, "seu código\n(Python, CLI)", WHITE));
els.push(box("duck", 1150, 170, 230, 90, "DuckDB\n(biblioteca)", DUCK));
els.push(arr(1030, 215, 1150, 215, DUCK, { start: { id: "codigo" }, end: { id: "duck" }, startArrowhead: "arrow" }));
els.push(text(1035, 225, "mesma memória", 14, DUCK.s));

const fontes = [["CSV", 780, WHITE], ["Parquet", 935, WHITE], ["s3://bucket/...", 1090, S3], ["olist.duckdb", 1260, DUCK]];
fontes.forEach(([t, x, c], i) => {
  els.push(box(`f${i}`, x, 370, 140, 60, t, c, { fontSize: 16 }));
  els.push(arr(1265, 260, x + 70, 370, GRAY, { start: { id: "duck" }, end: { id: `f${i}` } }));
});
els.push(text(785, 455, "lê os arquivos onde eles estão: nada para instalar,\nnada para carregar antes", 16, INK));

els.push(box(null, 20, 570, 1420, 60,
  "Cliente-servidor: muitos usuários e aplicações compartilham um banco central, que coordena tudo.\n" +
  "Embutido: o banco vive dentro de quem pergunta; sem rede e sem servidor, mas um processo escritor por vez.",
  NOTE, { fontSize: 15, strokeWidth: 1 }));
export default els;
