-- كافيه سُكرة — قاعدة بيانات متعددة العملاء (كل كافيه معزول لوحده)

CREATE TABLE IF NOT EXISTS cafes (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  cashier_key TEXT NOT NULL UNIQUE,
  tg_chat TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS tables (
  cafe_id TEXT NOT NULL,
  no TEXT NOT NULL,
  secret TEXT NOT NULL,
  label TEXT,
  PRIMARY KEY (cafe_id, no)
);
CREATE INDEX IF NOT EXISTS tables_secret ON tables (secret);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cafe_id TEXT NOT NULL,
  ref TEXT NOT NULL UNIQUE,
  table_no TEXT NOT NULL,
  verified INTEGER NOT NULL DEFAULT 0,
  items TEXT NOT NULL,
  total INTEGER NOT NULL,
  note TEXT,
  state TEXT NOT NULL DEFAULT 'new',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  tg_message_id INTEGER
);
CREATE INDEX IF NOT EXISTS orders_cafe ON orders (cafe_id, created_at DESC);

CREATE TABLE IF NOT EXISTS chat_links (
  chat_id TEXT PRIMARY KEY,
  cafe_id TEXT NOT NULL,
  title TEXT,
  linked_at INTEGER NOT NULL,
  active INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS chat_links_cafe ON chat_links (cafe_id, active);

CREATE TABLE IF NOT EXISTS link_codes (
  code TEXT PRIMARY KEY,
  cafe_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER
);

CREATE TABLE IF NOT EXISTS hits (
  key TEXT NOT NULL,
  ts INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS hits_key ON hits (key, ts);
