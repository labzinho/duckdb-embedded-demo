import { DUCK, ARROW, PY, GRAY, WHITE, NOTE, OK, BAD, box, arr, text, frame } from "../lib.mjs";

const els = [text(20, 10, "10 milhões de linhas para o Python: pandas × Arrow", 34)];
const colunas = (x, y, c, rot) => {
  ["id", "data", "uf", "preco"].forEach((nm, i) => {
    els.push(box(null, x + i * 100, y, 90, 120, nm, c, { labelExtra: { verticalAlign: "top" } }));
  });
  els.push(text(x, y + 130, rot, 20, c));
};

// pandas
els.push(...frame(20, 70, 1140, 330, "DuckDB → pandas: .df()", BAD));
colunas(50, 120, DUCK, "vetores do DuckDB");
els.push(box("pd", 540, 120, 300, 120, "DataFrame pandas\n(arrays NumPy e\nobjetos Python)", WHITE));
els.push(arr(440, 180, 540, 180, BAD, { end: { id: "pd" } }));
els.push(text(890, 125, "4,4 s", 48, BAD));
els.push(text(890, 190, "medido na seção 6.c", 20, GRAY));
els.push(text(50, 300, "cada valor é convertido para a representação do pandas\ne copiado para um novo bloco de memória", 20, BAD));

// arrow
els.push(...frame(20, 430, 1140, 330, "DuckDB → Arrow: .to_arrow_table()", OK));
colunas(50, 480, ARROW, "buffers colunares Arrow");
els.push(box("pl", 540, 475, 300, 46, "Polars", PY));
els.push(box("pa", 540, 535, 300, 46, "PyArrow", PY));
els.push(box("dk", 540, 595, 300, 46, "DuckDB (FROM tabela)", DUCK));
["pl", "pa", "dk"].forEach((id, i) => els.push(arr(440, 540, 540, 498 + i * 60, OK, { end: { id } })));
els.push(text(890, 485, "0,5 s", 48, OK));
els.push(text(890, 550, "medido na seção 6.c", 20, GRAY));
els.push(text(50, 660, "o formato em memória já é colunar, como o do DuckDB: os blocos são entregues\nquase sem conversão (zero-copy), e outras ferramentas leem os mesmos blocos", 20, OK));

els.push(box(null, 20, 790, 1140, 75,
  "Parquet é o formato colunar padrão em disco; Arrow é o padrão em memória.\nQuem fala Arrow troca dados sem conversão.",
  NOTE, { strokeWidth: 1 }));
export default els;
