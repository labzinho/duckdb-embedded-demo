import { DUCK, GRAY, WHITE, NOTE, OK, PY, box, arr, text, frame, INK } from "../lib.mjs";

const els = [text(20, 10, "Execução paralela: morsels e threads", 34)];

els.push(text(20, 68, "tabela historico (10 milhões de linhas), dividida em pedaços (morsels)", 20, INK));
for (let i = 0; i < 9; i++) {
  const feito = i < 4;
  const c = feito ? GRAY : (i % 2 ? PY : DUCK);
  const quem = feito ? "feito" : (i % 2 ? "thread 2" : "thread 1");
  els.push(box(`m${i}`, 20 + i * 126, 110, 116, 70, `morsel ${i + 1}\n${quem}`, c));
}
els.push(text(20, 192, "já processados", 20, GRAY));
els.push(text(520, 192, "cada pedaço vai para a próxima thread livre", 20, INK));

[["thread 1", 250, DUCK], ["thread 2", 450, PY]].forEach(([nm, y, c], t) => {
  els.push(...frame(20, y, 860, 175, nm, c));
  ["varredura\n(colunas usadas)", "filtro", "agregação parcial\n(hash própria)"].forEach((op, i) => {
    els.push(box(`o${t}${i}`, 45 + i * 285, y + 60, 245, 90, op, c));
    if (i) els.push(arr(45 + (i - 1) * 285 + 245, y + 105, 45 + i * 285, y + 105, c, { start: { id: `o${t}${i - 1}` }, end: { id: `o${t}${i}` } }));
  });
});

els.push(box("comb", 920, 380, 240, 95, "combina as\nagregações\nparciais", WHITE));
els.push(box("res", 960, 530, 160, 60, "resultado", OK));
els.push(arr(860, 355, 920, 405, DUCK, { start: { id: "o02" }, end: { id: "comb" } }));
els.push(arr(860, 555, 920, 450, PY, { start: { id: "o12" }, end: { id: "comb" } }));
els.push(arr(1040, 475, 1040, 530, GRAY, { start: { id: "comb" }, end: { id: "res" } }));

els.push(box(null, 20, 660, 1140, 100,
  "Nenhuma thread espera a outra: quem termina antes pega mais pedaços. Com 2 núcleos,\n" +
  "2 threads; com 32, as mesmas etapas em 32 threads, sem mudar a consulta. O tempo real\n" +
  "cai; o tempo de CPU somado (user) fica parecido: o trabalho é o mesmo, dividido.",
  NOTE, { strokeWidth: 1 }));
export default els;
