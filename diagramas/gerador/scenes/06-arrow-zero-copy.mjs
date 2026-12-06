import { DUCK, ARROW, PY, GRAY, WHITE, NOTE, OK, BAD, box, arr, text, frame } from "../lib.mjs";

const els = [text(20, 10, "Entregando 10 milhões de linhas ao Python: pandas × Arrow", 30)];
const colunas = (x, y, c, rot) => {
  ["id_item", "data", "uf", "preco"].forEach((nm, i) => {
    els.push(box(null, x + i * 75, y, 65, 150, nm, c, { fontSize: 12, labelExtra: { verticalAlign: "top" } }));
  });
  els.push(text(x, y + 160, rot, 15, c.s));
};

// pandas
els.push(...frame(20, 70, 700, 470, "DuckDB → pandas: .df()", BAD));
colunas(50, 130, DUCK, "vetores do DuckDB");
els.push(box(null, 410, 130, 280, 150, "DataFrame pandas\n(arrays NumPy, objetos Python\npara texto)", WHITE, { fontSize: 15 }));
els.push(arr(345, 205, 410, 205, BAD, {}));
els.push(text(50, 340, "cada valor é convertido para a representação do pandas\ne copiado para um novo bloco de memória", 16, BAD.s));
els.push(text(50, 430, "4,4 s", 44, BAD.s));
els.push(text(180, 450, "medido na seção 6.c", 15, GRAY.s));

// arrow
els.push(...frame(760, 70, 700, 470, "DuckDB → Arrow: .to_arrow_table()", OK));
colunas(790, 130, ARROW, "buffers colunares Arrow");
els.push(box("pl", 1150, 120, 280, 50, "Polars", PY, { fontSize: 15 }));
els.push(box("pa", 1150, 185, 280, 50, "PyArrow", PY, { fontSize: 15 }));
els.push(box("dk", 1150, 250, 280, 50, "DuckDB (FROM tabela)", DUCK, { fontSize: 15 }));
["pl", "pa", "dk"].forEach((id, i) => els.push(arr(1085, 205, 1150, 145 + i * 65, OK, { end: { id } })));
els.push(text(790, 340, "o formato em memória já é colunar, como o do DuckDB:\nos blocos são entregues quase sem conversão (zero-copy),\ne outras ferramentas leem os mesmos blocos", 16, OK.s));
els.push(text(790, 430, "0,5 s", 44, OK.s));
els.push(text(920, 450, "medido na seção 6.c", 15, GRAY.s));

els.push(box(null, 20, 570, 1440, 50,
  "Parquet é o formato colunar padrão em disco; Arrow é o padrão em memória. Quem fala Arrow troca dados sem conversão.",
  NOTE, { fontSize: 15, strokeWidth: 1 }));
export default els;
