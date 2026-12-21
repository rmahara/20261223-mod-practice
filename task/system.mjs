// 変更前の受注システム。画面を開いた時点の注文内容を丸ごと保存している。
export function setup(db) {
  db.exec(`CREATE TABLE orders(id INTEGER PRIMARY KEY, boxes INTEGER, delivery TEXT);
           INSERT INTO orders VALUES (42,10,'午前')`)
}
export function openOrder(db) {
  return db.prepare('SELECT * FROM orders WHERE id = 42').get()
}
export function saveOrder(db,form) {
  db.prepare('UPDATE orders SET boxes=?, delivery=? WHERE id=?')
    .run(form.boxes,form.delivery,form.id)
}
