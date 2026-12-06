import { DUCK, GRAY, WHITE, NOTE, OK, PY, box, arr, text, frame, INK } from "../lib.mjs";

const els = [text(20, 10, "Execução paralela: morsels e threads", 32)];

els.push(text(40, 75, "tabela historico (10 milhões de linhas), dividida em pedaços (morsels)", 17, INK));
for (let i = 0; i < 12; i++) {
  const feito = i < 5;
  const cor = feito ? GRAY : (i % 2 ? DUCK : PY);
  els.push(box(`m${i}`, 40 + i * 115, 110, 105, 50, `morsel ${i + 1}`, cor, { fontSize: 14, opacity: feito ? 45 : 100 }));
}
els.push(text(40, 170, "já processados", 14, GRAY.s));
els.push(text(620, 170, "a próxima thread livre pega o próximo pedaço", 14, INK));

[["thread 1", 240, DUCK], ["thread 2", 440, PY]].forEach(([nm, y, c], t) => {
  els.push(...frame(40, y, 1000, 160, nm, c));
  ["varredura\n(só as colunas usadas)", "filtro", "agregação parcial\n(tabela hash própria)"].forEach((op, i) => {
    els.push(box(`o${t}${i}`, 80 + i * 320, y + 55, 260, 80, op, c, { fontSize: 15 }));
    if (i) els.push(arr(80 + (i - 1) * 320 + 260, y + 95, 80 + i * 320, y + 95, c, { start: { id: `o${t}${i - 1}` }, end: { id: `o${t}${i}` } }));
  });
});
els.push(arr(625, 160, 210, 295, DUCK, { start: { id: "m5" }, end: { id: "o00" } }));
els.push(arr(740, 160, 210, 495, PY, { start: { id: "m6" }, end: { id: "o10" } }));

els.push(box("comb", 1100, 380, 200, 80, "combina as\nagregações parciais", WHITE, { fontSize: 15 }));
els.push(box("res", 1340, 380, 140, 80, "resultado", OK, { fontSize: 16 }));
els.push(arr(1000, 335, 1100, 410, DUCK, { start: { id: "o02" }, end: { id: "comb" } }));
els.push(arr(1000, 535, 1100, 430, PY, { start: { id: "o12" }, end: { id: "comb" } }));
els.push(arr(1300, 420, 1340, 420, WHITE, { start: { id: "comb" }, end: { id: "res" } }));

els.push(box(null, 40, 640, 1440, 60,
  "Nenhuma thread espera a outra: quem termina antes pega mais pedaços. Com 2 núcleos, 2 threads; com 32, as mesmas etapas em 32 threads,\n" +
  "sem mudar a consulta. O tempo real cai; o tempo de CPU somado (user) fica parecido: o trabalho é o mesmo, dividido.",
  NOTE, { fontSize: 15, strokeWidth: 1 }));
export default els;
