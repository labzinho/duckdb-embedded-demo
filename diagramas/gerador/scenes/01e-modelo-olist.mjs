import { DUCK, GRAY, WHITE, NOTE, box, arr, text } from "../lib.mjs";

const els = [
  text(20, 10, "O modelo de dados da Olist", 34),
  text(20, 58, "cerca de 100 mil pedidos, de 2016 a 2018", 22, GRAY),
];
const T = (id, x, y, titulo, cols, c = WHITE, w = 330) =>
  box(id, x, y, w, 45 + cols.length * 26, `${titulo}\n` + cols.join("\n"), c);

els.push(T("cli", 20, 110, "clientes (customers)", ["customer_id", "customer_unique_id", "customer_city", "customer_state (UF)"]));
els.push(T("ped", 420, 110, "pedidos (orders)", ["order_id", "customer_id", "order_status", "order_purchase_timestamp", "order_delivered_customer_date", "order_estimated_delivery_date"], DUCK, 360));
els.push(T("ite", 850, 110, "itens (order_items)", ["order_id, order_item_id", "product_id", "seller_id", "price, freight_value"], WHITE, 310));
els.push(T("pag", 20, 440, "pagamentos (payments)", ["order_id", "payment_type", "payment_value"]));
els.push(T("ava", 420, 440, "avaliações (reviews)", ["order_id", "review_score (1 a 5)", "review_comment_message"], WHITE, 360));
els.push(T("ven", 850, 330, "vendedores (sellers)", ["seller_id", "seller_city, seller_state"], WHITE, 310));
els.push(T("pro", 850, 500, "produtos (products)", ["product_id", "product_category_name"], WHITE, 310));

els.push(arr(420, 175, 350, 175, GRAY, { start: { id: "ped" }, end: { id: "cli" } }));
els.push(arr(470, 311, 300, 440, GRAY, { start: { id: "ped" }, end: { id: "pag" } }));
els.push(arr(600, 311, 600, 440, GRAY, { start: { id: "ped" }, end: { id: "ava" } }));
els.push(arr(780, 175, 850, 175, GRAY, { start: { id: "ped" }, end: { id: "ite" } }));
els.push(arr(1005, 259, 1005, 330, GRAY, { start: { id: "ite" }, end: { id: "ven" } }));
els.push(arr(850, 240, 850, 550, GRAY, { start: { id: "ite" }, end: { id: "pro" }, via: [[815, 240], [815, 550]] }));

els.push(box(null, 20, 640, 1140, 100,
  "Um pedido tem um cliente, um ou mais itens, um ou mais pagamentos e, em geral,\n" +
  "uma avaliação. Cada item tem um produto e um vendedor. As setas ligam colunas de\n" +
  "mesmo nome. (Há ainda uma tabela que traduz as categorias para o inglês.)",
  NOTE, { strokeWidth: 1 }));
export default els;
