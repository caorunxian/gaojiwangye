-- 姓名：【caorunxian】 | 学号：【24001010213】 | 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
-- 12306 模仿项目数据库结构（SQLite）

CREATE TABLE IF NOT EXISTS crx_station (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  station_name TEXT NOT NULL UNIQUE,
  city TEXT NOT NULL,
  pinyin TEXT NOT NULL,
  is_hot INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS crx_train (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  train_no TEXT NOT NULL UNIQUE,
  train_type TEXT NOT NULL,
  from_station_id INTEGER NOT NULL REFERENCES crx_station(id),
  to_station_id INTEGER NOT NULL REFERENCES crx_station(id),
  depart_time TEXT NOT NULL,
  arrive_time TEXT NOT NULL,
  duration_min INTEGER NOT NULL,
  price_second REAL NOT NULL,
  price_first REAL NOT NULL,
  seat_total INTEGER NOT NULL,
  seat_left INTEGER NOT NULL,
  sale_status INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS crx_train_stop (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  train_id INTEGER NOT NULL REFERENCES crx_train(id) ON DELETE CASCADE,
  station_id INTEGER NOT NULL REFERENCES crx_station(id),
  stop_order INTEGER NOT NULL,
  arrive_time TEXT NOT NULL,
  depart_time TEXT NOT NULL,
  stay_min INTEGER NOT NULL DEFAULT 3,
  UNIQUE (train_id, stop_order)
);

CREATE TABLE IF NOT EXISTS crx_user (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  nickname TEXT NOT NULL,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'user',
  status INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS crx_order (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL REFERENCES crx_user(id),
  train_id INTEGER NOT NULL REFERENCES crx_train(id),
  travel_date TEXT NOT NULL,
  seat_type TEXT NOT NULL,
  passenger_name TEXT NOT NULL,
  id_card_masked TEXT NOT NULL,
  amount REAL NOT NULL,
  status INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS crx_notice (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '公告',
  status INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_crx_train_from ON crx_train(from_station_id);
CREATE INDEX IF NOT EXISTS idx_crx_train_to ON crx_train(to_station_id);
CREATE INDEX IF NOT EXISTS idx_crx_stop_train ON crx_train_stop(train_id, stop_order);
CREATE INDEX IF NOT EXISTS idx_crx_stop_station ON crx_train_stop(station_id);
CREATE INDEX IF NOT EXISTS idx_crx_order_user ON crx_order(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_crx_order_train ON crx_order(train_id);

-- 余票捡漏监控（智能购票扩展功能）
CREATE TABLE IF NOT EXISTS crx_watch (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES crx_user(id) ON DELETE CASCADE,
  train_no TEXT NOT NULL,
  from_name TEXT NOT NULL DEFAULT '',
  to_name TEXT NOT NULL DEFAULT '',
  travel_date TEXT NOT NULL,
  seat_type TEXT NOT NULL DEFAULT '二等座',
  status INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  notified_at TEXT,
  UNIQUE (user_id, train_no, travel_date, seat_type)
);
CREATE INDEX IF NOT EXISTS idx_crx_watch_user ON crx_watch (user_id, status);
