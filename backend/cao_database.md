# cao_database.md - 数据库变更记录（只追加，不覆盖）

> 本文件按执行顺序记录全部建表 / 改表 / 数据插入 SQL。
> 仅凭本文件即可在新机器上完整重建数据库。
> 注意：数据库连接凭据保存在 backend/.env（不入本文件），建库前请先创建 .env 中 DB_NAME 指定的数据库。

---

## 2026-11-30 14:02:36 初始化

```sql
-- 创建数据库（如尚未存在）
CREATE DATABASE IF NOT EXISTS cao_project
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE cao_project;
```

（暂无业务表，后续每次建表、改表或插入数据时在此文件按执行顺序追加对应 SQL。）

---

## 2026-11-30 14:40:00 新建 cao_news（科技新闻表）、cao_images（图文列表表）并插入测试数据

```sql
-- 科技新闻表
CREATE TABLE IF NOT EXISTS cao_news (
  cao_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY COMMENT '新闻ID',
  cao_title VARCHAR(200) NOT NULL COMMENT '新闻标题',
  cao_summary VARCHAR(500) NOT NULL COMMENT '新闻摘要',
  cao_source VARCHAR(50) NOT NULL COMMENT '新闻来源',
  cao_publish_time DATETIME NOT NULL COMMENT '发布时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='科技新闻表';

-- 图文列表表
CREATE TABLE IF NOT EXISTS cao_images (
  cao_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY COMMENT '图文ID',
  cao_title VARCHAR(100) NOT NULL COMMENT '图片标题',
  cao_desc VARCHAR(500) NOT NULL COMMENT '图片描述',
  cao_image_url VARCHAR(500) NOT NULL COMMENT '图片地址',
  cao_created_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='图文列表表';

-- cao_news 测试数据（8 条）
INSERT INTO cao_news (cao_title, cao_summary, cao_source, cao_publish_time) VALUES
(''OpenAI 发布 GPT-6 推理模型，数学与代码能力大幅提升'', ''新一代推理模型在 AIME、SWE-Bench 等基准上刷新纪录，推理成本下降 60%。'', ''机器之心'', ''2026-11-28 09:30:00''),
(''英伟达 Blackwell 芯片供不应求，市值突破五万亿美元'', ''云厂商订单排至 2027 年，Blackwell Ultra 良率爬坡顺利，业绩指引再超预期。'', ''虎嗅'', ''2026-11-27 16:45:00''),
(''中国科研团队实现千比特超导量子芯片"祖冲之四号"'', ''纠错能力提升两个数量级，量子优势任务运行时间缩短至分钟级。'', ''科技日报'', ''2026-11-26 10:00:00''),
(''6G 标准草案首次公布，2030 年前后启动商用'', ''3GPP 发布首版 6G 技术框架，峰值速率达 1Tbps，通感一体成为核心特性。'', ''新华网'', ''2026-11-25 08:20:00''),
(''特斯拉 Optimus 人形机器人开始在工厂批量部署'', ''首批 500 台进入产线执行分拣与搬运任务，单台日均工作时长 20 小时。'', ''IT之家'', ''2026-11-24 14:10:00''),
(''苹果发布折叠屏 iPhone，首创无折痕柔性屏技术'', ''采用自研铰链与液态金属面板，折叠寿命突破 80 万次，下月开售。'', ''爱范儿'', ''2026-11-23 11:30:00''),
(''全球首条时速 600 公里磁浮智能运维线路开通'', ''全线路配备 AI 巡检机器人与数字孪生系统，运维人力降低 70%。'', ''36氪'', ''2026-11-22 09:15:00''),
(''嫦娥八号完成月球采样返回，国际月球科研站迈出关键一步'', ''采回样品 3.2 公斤，将面向全球科学团队开放申请研究。'', ''新华网'', ''2026-11-21 07:40:00'');

-- cao_images 测试数据（8 条，图片为在线生成的网络图片）
INSERT INTO cao_images (cao_title, cao_desc, cao_image_url) VALUES
(''AI 智能芯片'', ''新一代 AI 推理芯片，采用 3nm 工艺与环绕式供电架构，能效比提升 3 倍。'', ''https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?image_size=landscape_4_3&prompt=closeup%20of%20futuristic%20AI%20chip%20on%20circuit%20board%2C%20glowing%20blue%20traces%2C%20photorealistic''),
(''智算数据中心'', ''液冷智算中心机房，单集群提供 10 EFLOPS 算力，服务大模型训练。'', ''https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?image_size=landscape_4_3&prompt=modern%20data%20center%20server%20room%20with%20blue%20neon%20lighting%2C%20photorealistic''),
(''人形机器人'', ''量产型人形机器人在智能工厂执行物料搬运任务，搭载多模态大模型。'', ''https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?image_size=landscape_4_3&prompt=humanoid%20robot%20working%20in%20a%20smart%20factory%2C%20photorealistic''),
(''自动驾驶汽车'', ''L4 级自动驾驶车辆夜间行驶于智慧公路，车路协同实时感知。'', ''https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?image_size=landscape_4_3&prompt=autonomous%20driving%20car%20on%20futuristic%20highway%20at%20night%2C%20photorealistic''),
(''智能穿戴设备'', ''腕上全息智能终端，支持健康监测与 AR 投影交互。'', ''https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?image_size=landscape_4_3&prompt=smart%20wearable%20device%20on%20wrist%20with%20holographic%20display%2C%20photorealistic''),
(''超导量子计算机'', ''千比特超导量子计算机，稀释制冷机内的金色量子处理器。'', ''https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?image_size=landscape_4_3&prompt=quantum%20computer%20in%20laboratory%2C%20golden%20chandelier%20structure%2C%20photorealistic''),
(''卫星互联网星座'', ''低轨卫星星座在近地轨道组网，提供全球无缝宽带覆盖。'', ''https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?image_size=landscape_4_3&prompt=satellite%20constellation%20orbiting%20earth%20in%20space%2C%20photorealistic''),
(''脑机接口设备'', ''新一代无创脑机接口头环，用于神经康复训练与意念控制。'', ''https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?image_size=landscape_4_3&prompt=brain-computer%20interface%20headset%20with%20neural%20glow%20effects%2C%20photorealistic'');
```

---

# 2026-12-03 迁移至 SQLite（node:sqlite）

> 数据库文件：`backend/db/crx.db`（单文件，WAL 模式，开启外键）。
> 重建方式：删除 `crx.db` 后执行 `cd backend && npm run seed`；重置已有库执行 `npm run reset`。
> 建表 SQL 位于 `backend/db/schema.sql`，种子数据由 `backend/db/seed.js` 按固定随机种子生成，结果可复现。
> 连接配置见 `backend/config/crx_db.js`：`PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;`。

## 建表 SQL（按执行顺序）

```sql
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
```

## 种子数据说明

| 表 | 条数 | 说明 |
| --- | --- | --- |
| crx_station | 30 | 覆盖大连、沈阳、长春、哈尔滨、北京、天津、济南、南京、上海、杭州等城市，`is_hot` 标记热门站 |
| crx_train | 120 | 10 条线路 × 12 班（6 正向 + 6 反向），类型 G/D/C/T/K |
| crx_train_stop | 744 | 每趟车的完整经停时刻与停留分钟 |
| crx_user | 10 | 管理员 admin / admin123；普通用户 crx_user / 123456，其余 zhangsan 等 / 123456 |
| crx_order | 40 | 状态 0 待支付 / 1 已支付 / 2 已取消，随机分布 |
| crx_notice | 12 | 公告、出行、安全、服务四类 |

- 时间基准：种子生成当日；车次时刻、票价、余票由 `crx_corridors` 与固定随机种子 20261203 计算，重复执行结果一致。
- 密码存储：bcryptjs 加盐哈希（cost=10），无法也不应手写明文 SQL，统一由 `npm run seed` 生成。
- 事务：种子数据在同一事务内写入，失败自动 ROLLBACK。

- 修改时间：2026-12-03

---

# 2026-12-08 历史章节勘误与测试数据位置说明

> 本文档 2026-11-30 的 MySQL 章节（`cao_project`、`cao_news`、`cao_images`）为早期选题遗留，当前项目已迁移为 SQLite，该章节不再适用，请勿用于重建当前数据库。

当前数据库以 2026-12-03「迁移至 SQLite（node:sqlite）」章节的 6 张表为准：

| 表 | 测试数据条数 | 说明 |
| --- | --- | --- |
| `crx_station` | 30 | 覆盖大连、沈阳、长春、哈尔滨、北京、天津、济南、南京、上海、杭州等城市 |
| `crx_train` | 120 | 10 条线路 × 12 班（6 正向 + 6 反向），类型 G/D/C/T/K |
| `crx_train_stop` | 744 | 每趟车的完整经停时刻与停留分钟 |
| `crx_user` | 10 | 管理员 admin / admin123；普通用户 crx_user / 123456 |
| `crx_order` | 40 | 状态 0 待支付 / 1 已支付 / 2 已取消 |
| `crx_notice` | 12 | 公告、出行、安全、服务四类 |

重建方式：

1. 删除 `backend/db/crx.db`；
2. 执行 `cd backend && npm run seed`；
3. 如需重置已有库，执行 `npm run reset`。

完整结构与测试数据见 `backend/db/crx_full.sql`，该文件为 SQLite 全量导出，包含 6 张表的建表语句与全部 INSERT（约 957 条）。各表首条测试数据示例：

```sql
INSERT INTO crx_station (id,station_name,city,pinyin,is_hot) VALUES (1,'大连北','大连','dalianbei',1);

INSERT INTO crx_train (id,train_no,train_type,from_station_id,to_station_id,depart_time,arrive_time,duration_min,price_second,price_first,seat_total,seat_left,sale_status) VALUES (1,'G1','G',1,14,'06:00','12:35',395,474,758.5,600,88,1);

INSERT INTO crx_train_stop (id,train_id,station_id,stop_order,arrive_time,depart_time,stay_min) VALUES (1,1,1,1,'06:00','06:00',0);

INSERT INTO crx_user (id,username,password_hash,nickname,phone,role,status,created_at) VALUES (1,'admin','$2a$10$oE8XwalsIMhghk1dghlMl.AeuSu39KPDBtrQDMxlRVJI4mRgYeBJi','系统管理员','13800000001','admin',1,'2026-11-03');

INSERT INTO crx_order (id,order_no,user_id,train_id,travel_date,seat_type,passenger_name,id_card_masked,amount,status,created_at) VALUES (1,'CRX202611261000',9,60,'2026-12-15','二等座','赵六','210210********1000',265,1,'2026-12-01');

INSERT INTO crx_notice (id,title,content,category,status,created_at) VALUES (1,'铁路 12306 学生优惠资质在线核验说明','学生旅客可在个人中心完成优惠资质核验，核验通过后购票时自动享受学生优惠票价。','公告',1,'2026-12-02');
```

- 修改时间：2026-12-08
