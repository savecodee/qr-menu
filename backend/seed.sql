-- كافيه العرض: سُكرة — بنفس توكنات الترابيزات المطبوعة في الـQR الحالي
INSERT OR IGNORE INTO cafes (id, slug, name, cashier_key, created_at)
VALUES ('cafe-sokkara', 'sokkara', 'كافيه سُكرة', '__CASHIER_KEY__', 1796500000000);

INSERT OR IGNORE INTO tables (cafe_id, no, secret, label) VALUES
  ('cafe-sokkara','1','a2qwaa','ترابيزة 1'),
  ('cafe-sokkara','2','x5pr8v','ترابيزة 2'),
  ('cafe-sokkara','3','fdt5ux','ترابيزة 3'),
  ('cafe-sokkara','4','yc8x9y','ترابيزة 4'),
  ('cafe-sokkara','5','jeuapq','ترابيزة 5'),
  ('cafe-sokkara','6','p7qm4h','ترابيزة 6'),
  ('cafe-sokkara','7','mdbg5j','ترابيزة 7'),
  ('cafe-sokkara','8','2mt67v','ترابيزة 8');
