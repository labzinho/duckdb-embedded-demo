import { DUCK, GRAY, WHITE, NOTE, box, arr, text } from "../lib.mjs";

const els = [text(20, 10, "O modelo de dados da Olist (cerca de 100 mil pedidos, 2016–2018)", 30)];
const T = (id, x, y, titulo, cols, c = WHITE, w = 270) =>
  box(id, x, y, w, 40 + cols.length * 22, `${titulo}\n` + cols.join("\n"), c, { fontSize: 15 });

els.push(T("ped", 470, 210, "pedidos (orders)", ["order_id", "customer_id", "order_status", "order_purchase_timestamp", "order_delivered_customer_date", "order_estimated_delivery_date"], DUCK, 300));
els.push(T("cli", 40, 230, "clientes (customers)", ["customer_id", "customer_unique_id", "customer_city", "customer_state (UF)"]));
els.push(T("pag", 40, 500, "pagamentos (payments)", ["order_id", "payment_type", "payment_value"]));
els.push(T("ava", 470, 520, "avaliações (reviews)", ["order_id", "review_score (1 a 5)", "review_comment_message"], WHITE, 300));
els.push(T("ite", 900, 230, "itens (order_items)", ["order_id, order_item_id", "product_id", "seller_id", "price, freight_value"]));
els.push(T("pro", 1260, 110, "produtos (products)", ["product_id", "product_category_name"]));
els.push(T("ven", 1260, 360, "vendedores (sellers)", ["seller_id", "seller_city, seller_state"]));
els.push(T("cat", 1260, 560, "categorias (tradução)", ["product_category_name", "..._english"], GRAY));

els.push(arr(470, 300, 310, 300, GRAY, { start: { id: "ped" }, end: { id: "cli" } }));
els.push(text(335, 270, "customer_id", 14, GRAY.s));
els.push(arr(500, 380, 220, 500, GRAY, { start: { id: "ped" }, end: { id: "pag" } }));
els.push(text(250, 430, "order_id", 14, GRAY.s));
els.push(arr(620, 380, 620, 520, GRAY, { start: { id: "ped" }, end: { id: "ava" } }));
els.push(text(630, 445, "order_id", 14, GRAY.s));
els.push(arr(770, 300, 900, 300, GRAY, { start: { id: "ped" }, end: { id: "ite" } }));
els.push(text(790, 270, "order_id", 14, GRAY.s));
els.push(arr(1170, 270, 1260, 160, GRAY, { start: { id: "ite" }, end: { id: "pro" } }));
els.push(text(1150, 190, "product_id", 14, GRAY.s));
els.push(arr(1170, 330, 1260, 400, GRAY, { start: { id: "ite" }, end: { id: "ven" } }));
els.push(text(1160, 375, "seller_id", 14, GRAY.s));
els.push(arr(1530, 160, 1530, 560, GRAY, { start: { id: "pro" }, end: { id: "cat" }, via: [[1580, 160], [1580, 600]] }));

els.push(box(null, 40, 680, 1490, 50,
  "Um pedido tem um cliente, um ou mais itens, um ou mais pagamentos e, em geral, uma avaliação. Cada item tem um produto e um vendedor.",
  NOTE, { fontSize: 15, strokeWidth: 1 }));
export default els;
