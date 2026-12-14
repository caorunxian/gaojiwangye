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


## 2026-12-10 扩充常用车站数据（crx_station，新增 172 站）

说明：演示时输入广州、深圳、成都、西安等常用城市会提示"站名不存在"，本次将车站基础数据由 30 站扩充至 202 站，并同步更新 `backend/db/seed.js` 的 `crx_stations`。

执行 SQL（SQLite，已在实际库执行）：

```sql
INSERT OR IGNORE INTO crx_station (id, station_name, city, pinyin, is_hot) VALUES
(61,'北京西','北京','beijingxi',1),
(62,'北京北','北京','beijingbei',0),
(63,'石家庄','石家庄','shijiazhuang',1),
(64,'保定东','保定','baodingdong',0),
(65,'邯郸东','邯郸','handandong',0),
(66,'沧州西','沧州','cangzhouxi',0),
(67,'廊坊','廊坊','langfang',0),
(68,'张家口','张家口','zhangjiakou',0),
(69,'承德南','承德','chengdenan',0),
(70,'唐山北','唐山','tangshanbei',0),
(71,'太原南','太原','taiyuannan',1),
(72,'太原','太原','taiyuan',0),
(73,'大同南','大同','datongnan',0),
(74,'临汾西','临汾','linfenxi',0),
(75,'呼和浩特东','呼和浩特','huhehaotedong',1),
(76,'呼和浩特','呼和浩特','huhehaote',0),
(77,'包头','包头','baotou',0),
(78,'鄂尔多斯','鄂尔多斯','eerduosi',0),
(79,'赤峰','赤峰','chifeng',0),
(80,'通辽','通辽','tongliao',0),
(81,'海拉尔','呼伦贝尔','hailaer',0),
(82,'上海','上海','shanghai',1),
(83,'上海南','上海','shanghainan',0),
(84,'南京','南京','nanjing',1),
(85,'苏州北','苏州','suzhoubei',1),
(86,'苏州','苏州','suzhou',0),
(87,'无锡东','无锡','wuxidong',0),
(88,'无锡','无锡','wuxi',0),
(89,'常州北','常州','changzhoubei',0),
(90,'常州','常州','changzhou',0),
(91,'南通','南通','nantong',0),
(92,'扬州','扬州','yangzhou',0),
(93,'镇江','镇江','zhenjiang',0),
(94,'盐城','盐城','yancheng',0),
(95,'连云港','连云港','lianyungang',0),
(96,'昆山南','苏州','kunshannan',0),
(97,'杭州','杭州','hangzhou',1),
(98,'宁波','宁波','ningbo',1),
(99,'温州南','温州','wenzhounan',0),
(100,'绍兴北','绍兴','shaoxingbei',0),
(101,'嘉兴南','嘉兴','jiaxingnan',0),
(102,'金华','金华','jinhua',0),
(103,'义乌','金华','yiwu',0),
(104,'台州','台州','taizhou',0),
(105,'湖州','湖州','huzhou',0),
(106,'合肥南','合肥','hefeinan',1),
(107,'合肥','合肥','hefei',0),
(108,'芜湖','芜湖','wuhu',0),
(109,'蚌埠南','蚌埠','bengbunan',0),
(110,'阜阳西','阜阳','fuyangxi',0),
(111,'黄山北','黄山','huangshanbei',0),
(112,'安庆','安庆','anqing',0),
(113,'六安','六安','luan',0),
(114,'济南','济南','jinan',1),
(115,'青岛北','青岛','qingdaobei',1),
(116,'青岛','青岛','qingdao',0),
(117,'烟台','烟台','yantai',0),
(118,'威海','威海','weihai',0),
(119,'潍坊北','潍坊','weifangbei',0),
(120,'淄博北','淄博','zibobei',0),
(121,'泰安','泰安','taian',0),
(122,'曲阜东','济宁','qufudong',0),
(123,'临沂北','临沂','linyibei',0),
(124,'日照西','日照','rizhaoxi',0),
(125,'菏泽东','菏泽','hezedong',0),
(126,'福州','福州','fuzhou',1),
(127,'福州南','福州','fuzhounan',0),
(128,'厦门北','厦门','xiamenbei',1),
(129,'厦门','厦门','xiamen',0),
(130,'泉州','泉州','quanzhou',0),
(131,'莆田','莆田','putian',0),
(132,'漳州','漳州','zhangzhou',0),
(133,'龙岩','龙岩','longyan',0),
(134,'南昌西','南昌','nanchangxi',1),
(135,'南昌','南昌','nanchang',0),
(136,'九江','九江','jiujiang',0),
(137,'赣州西','赣州','ganzhouxi',0),
(138,'上饶','上饶','shangrao',0),
(139,'景德镇北','景德镇','jingdezhenbei',0),
(140,'吉安西','吉安','jianxi',0),
(141,'郑州东','郑州','zhengzhoudong',1),
(142,'郑州','郑州','zhengzhou',0),
(143,'洛阳龙门','洛阳','luoyanglongmen',0),
(144,'开封北','开封','kaifengbei',0),
(145,'新乡东','新乡','xinxiangdong',0),
(146,'安阳东','安阳','anyangdong',0),
(147,'商丘','商丘','shangqiu',0),
(148,'信阳东','信阳','xinyangdong',0),
(149,'武汉','武汉','wuhan',1),
(150,'汉口','武汉','hankou',0),
(151,'武昌','武汉','wuchang',0),
(152,'宜昌东','宜昌','yichangdong',0),
(153,'襄阳东','襄阳','xiangyangdong',0),
(154,'荆州','荆州','jingzhou',0),
(155,'十堰东','十堰','shiyandong',0),
(156,'恩施','恩施','enshi',0),
(157,'长沙南','长沙','changshanan',1),
(158,'长沙','长沙','changsha',0),
(159,'株洲西','株洲','zhuzhouxi',0),
(160,'湘潭北','湘潭','xiangtanbei',0),
(161,'衡阳东','衡阳','hengyangdong',0),
(162,'岳阳东','岳阳','yueyangdong',0),
(163,'常德','常德','changde',0),
(164,'张家界西','张家界','zhangjiajiexi',0),
(165,'怀化南','怀化','huaihuanan',0),
(166,'广州南','广州','guangzhounan',1),
(167,'广州东','广州','guangzhoudong',0),
(168,'广州','广州','guangzhou',0),
(169,'深圳北','深圳','shenzhenbei',1),
(170,'深圳','深圳','shenzhen',0),
(171,'福田','深圳','futian',0),
(172,'珠海','珠海','zhuhai',0),
(173,'中山','中山','zhongshan',0),
(174,'佛山','佛山','foshan',0),
(175,'东莞','东莞','dongguan',0),
(176,'惠州北','惠州','huizhoubei',0),
(177,'汕头','汕头','shantou',0),
(178,'潮汕','潮州','chaoshan',0),
(179,'肇庆东','肇庆','zhaoqingdong',0),
(180,'湛江西','湛江','zhanjiangxi',0),
(181,'韶关','韶关','shaoguan',0),
(182,'香港西九龙','香港','xianggangxijiulong',0),
(183,'南宁东','南宁','nanningdong',1),
(184,'南宁','南宁','nanning',0),
(185,'桂林北','桂林','guilinbei',0),
(186,'桂林','桂林','guilin',0),
(187,'柳州','柳州','liuzhou',0),
(188,'北海','北海','beihai',0),
(189,'海口','海口','haikou',0),
(190,'海口东','海口','haikoudong',0),
(191,'三亚','三亚','sanya',0),
(192,'成都东','成都','chengdudong',1),
(193,'成都','成都','chengdu',0),
(194,'重庆北','重庆','chongqingbei',1),
(195,'重庆西','重庆','chongqingxi',0),
(196,'重庆','重庆','chongqing',0),
(197,'绵阳','绵阳','mianyang',0),
(198,'德阳','德阳','deyang',0),
(199,'乐山','乐山','leshan',0),
(200,'宜宾西','宜宾','yibinxi',0),
(201,'泸州','泸州','luzhou',0),
(202,'南充北','南充','nanchongbei',0),
(203,'昆明南','昆明','kunmingnan',1),
(204,'昆明','昆明','kunming',0),
(205,'大理','大理','dali',0),
(206,'丽江','丽江','lijiang',0),
(207,'西双版纳','西双版纳','xishuangbanna',0),
(208,'贵阳北','贵阳','guiyangbei',1),
(209,'贵阳','贵阳','guiyang',0),
(210,'遵义','遵义','zunyi',0),
(211,'六盘水','六盘水','liupanshui',0),
(212,'西安北','西安','xianbei',1),
(213,'西安','西安','xian',0),
(214,'宝鸡南','宝鸡','baojinan',0),
(215,'延安','延安','yanan',0),
(216,'榆林','榆林','yulin',0),
(217,'汉中','汉中','hanzhong',0),
(218,'兰州西','兰州','lanzhouxi',1),
(219,'兰州','兰州','lanzhou',0),
(220,'天水南','天水','tianshuinan',0),
(221,'嘉峪关南','嘉峪关','jiayuguannan',0),
(222,'敦煌','敦煌','dunhuang',0),
(223,'西宁','西宁','xining',1),
(224,'格尔木','格尔木','geermu',0),
(225,'银川','银川','yinchuan',1),
(226,'乌鲁木齐','乌鲁木齐','wulumuqi',1),
(227,'吐鲁番北','吐鲁番','turpanbei',0),
(228,'哈密','哈密','hami',0),
(229,'库尔勒','库尔勒','kuerle',0),
(230,'喀什','喀什','kashi',0),
(231,'拉萨','拉萨','lasa',1),
(232,'日喀则','日喀则','rikaze',0);
```

- 修改时间：2026-12-10

- 同步重新导出 `backend/db/crx_full.sql`（车站 202 条，含当前全部建表与测试数据）。


## 2026-12-10 补充枢纽直达演示车次（crx_train / crx_train_stop）

说明：为保证演示时查询主要城市组合都有车次，在原有 10 条线路、120 个车次基础上，按 42 个枢纽城市的经纬度补齐直达车次（已有直达的站点对自动跳过），当前共 1786 个车次、4076 条经停记录。

生成规则见 `backend/db/seed.js` 中的 `crx_hub_coords` 与 `crx_insert_hub_trains()`：按经纬度估算里程，G 车按 250km/h、0.45 元/km 计算时长与二等座票价，一等座为二等座的 1.6 倍；执行 `npm run seed` 可完整重建。

完整结构与全部数据已重新导出到 `backend/db/crx_full.sql`（1786 条车次、4076 条经停）。

- 修改时间：2026-12-10

## 2026-12-10 16:01:29 首页公告数据改为官网内容

> 说明：接口 GET /api/notices?limit=10 使用 ORDER BY id DESC，为与官网展示顺序一致，下列 INSERT 按官网列表倒序写入（最后一行对应列表第 1 条）。

```sql
DELETE FROM crx_notice;

INSERT INTO crx_notice (title, content, category, status, created_at) VALUES
('中国铁路上海局集团有限公司关于2026年12月11日-2026年12月20日增开部分旅客列车的公告','为满足旅客出行需求，中国铁路上海局集团有限公司于2026年12月11日至12月20日增开部分旅客列车，具体车次请查询12306。','公告',1,'2026-12-08'),
('公告','铁路部门将持续优化客运服务，欢迎广大旅客通过官方渠道反馈意见建议。','公告',1,'2023-12-22'),
('铁路旅客禁止、限制携带和托运物品目录','请勿携带易燃易爆、管制器具等危险品进站乘车，具体目录可在帮助中心查询。','公告',1,'2023-11-30'),
('关于优化铁路车票改签规则的公告','为方便旅客出行，铁路部门优化车票改签规则，开车前可改签至预售期内其他列车。','公告',1,'2024-01-11'),
('公告','铁路部门提醒广大旅客，请通过12306官方网站、App及车站售票窗口等正规渠道购票。','公告',1,'2026-10-29'),
('关于铁路车站起售时间的公告','各车站车票起售时间不同，请通过12306网站或App查询出发站的起售时间，合理安排购票。','公告',1,'2026-11-26'),
('候补购票操作说明','候补购票可按需求选择车次、席别与乘车人，系统在有票时自动兑现，兑现成功请在规定时间内完成支付。','公告',1,'2024-04-19'),
('外国护照身份核验使用说明','持外国护照的旅客可在12306网站或App完成身份核验后购票，乘车时请携带购票时使用的护照原件。','公告',1,'2023-12-13'),
('关于铁路客运推广使用全面数字化的电子发票的公告','自即日起，铁路客运推广使用全面数字化的电子发票，旅客可在12306App内直接开具、下载电子发票。','公告',1,'2026-10-29'),
('关于优化铁路12306App信息通知服务的公告','为进一步优化旅客出行体验，中国铁路对12306App信息通知服务进行升级，购票、改签、退票等通知将通过多种渠道及时推送。','公告',1,'2026-11-20');
```

## 2026-12-10 16:17:24 公告标题空格与日期校正（对齐官网）

```sql
UPDATE crx_notice SET title = '公 告' WHERE title = '公告';
UPDATE crx_notice SET created_at = '2022-12-22' WHERE title = '公 告' AND created_at = '2023-12-22';
```

## 2026-12-14 验收整理（追加）

早期方案中的 `cao_news`、`cao_images` 两张表最终未进入实现（新闻改由 `crx_notice` 承担，图片走本地文件），最终库中不存在这两张表。按执行顺序重建时可直接跳过：

```sql
DROP TABLE IF EXISTS cao_images;
DROP TABLE IF EXISTS cao_news;
```

### 各表测试数据（从当前库导出，可直接执行）

```sql
INSERT INTO crx_station (id,station_name,city,pinyin,is_hot) VALUES (1,'大连北','大连','dalianbei',1);
INSERT INTO crx_station (id,station_name,city,pinyin,is_hot) VALUES (2,'大连','大连','dalian',1);
INSERT INTO crx_station (id,station_name,city,pinyin,is_hot) VALUES (3,'金州','大连','jinzhou',0);
INSERT INTO crx_station (id,station_name,city,pinyin,is_hot) VALUES (4,'瓦房店西','大连','wafangdianxi',0);
INSERT INTO crx_station (id,station_name,city,pinyin,is_hot) VALUES (5,'鲅鱼圈','营口','bayuquan',0);
INSERT INTO crx_station (id,station_name,city,pinyin,is_hot) VALUES (6,'营口东','营口','yingkoudong',0);
INSERT INTO crx_station (id,station_name,city,pinyin,is_hot) VALUES (7,'盘锦','盘锦','panjin',0);
INSERT INTO crx_station (id,station_name,city,pinyin,is_hot) VALUES (8,'锦州南','锦州','jinzhounan',0);
INSERT INTO crx_station (id,station_name,city,pinyin,is_hot) VALUES (9,'葫芦岛北','葫芦岛','huludaobei',0);
INSERT INTO crx_station (id,station_name,city,pinyin,is_hot) VALUES (10,'秦皇岛','秦皇岛','qinhuangdao',1);
INSERT INTO crx_station (id,station_name,city,pinyin,is_hot) VALUES (11,'唐山','唐山','tangshan',0);
INSERT INTO crx_station (id,station_name,city,pinyin,is_hot) VALUES (12,'天津西','天津','tianjinxi',1);
```

```sql
INSERT INTO crx_train (id,train_no,train_type,from_station_id,to_station_id,depart_time,arrive_time,duration_min,price_second,price_first,seat_total,seat_left,sale_status) VALUES (1,'G1','G',1,14,'06:00','12:35',395,474,758.5,600,88,1);
INSERT INTO crx_train (id,train_no,train_type,from_station_id,to_station_id,depart_time,arrive_time,duration_min,price_second,price_first,seat_total,seat_left,sale_status) VALUES (2,'G2','G',1,14,'07:30','14:05',395,474,758.5,600,160,1);
INSERT INTO crx_train (id,train_no,train_type,from_station_id,to_station_id,depart_time,arrive_time,duration_min,price_second,price_first,seat_total,seat_left,sale_status) VALUES (3,'G3','G',1,14,'09:00','15:35',395,474,758.5,600,0,1);
INSERT INTO crx_train (id,train_no,train_type,from_station_id,to_station_id,depart_time,arrive_time,duration_min,price_second,price_first,seat_total,seat_left,sale_status) VALUES (4,'G4','G',1,14,'10:30','17:05',395,474,758.5,600,36,1);
INSERT INTO crx_train (id,train_no,train_type,from_station_id,to_station_id,depart_time,arrive_time,duration_min,price_second,price_first,seat_total,seat_left,sale_status) VALUES (5,'G5','G',1,14,'12:00','18:35',395,474,758.5,600,58,1);
INSERT INTO crx_train (id,train_no,train_type,from_station_id,to_station_id,depart_time,arrive_time,duration_min,price_second,price_first,seat_total,seat_left,sale_status) VALUES (6,'G6','G',1,14,'13:30','20:05',395,474,758.5,600,0,1);
INSERT INTO crx_train (id,train_no,train_type,from_station_id,to_station_id,depart_time,arrive_time,duration_min,price_second,price_first,seat_total,seat_left,sale_status) VALUES (7,'G7','G',14,1,'07:00','13:35',395,474,758.5,600,210,1);
INSERT INTO crx_train (id,train_no,train_type,from_station_id,to_station_id,depart_time,arrive_time,duration_min,price_second,price_first,seat_total,seat_left,sale_status) VALUES (8,'G8','G',14,1,'08:30','15:05',395,474,758.5,600,58,1);
INSERT INTO crx_train (id,train_no,train_type,from_station_id,to_station_id,depart_time,arrive_time,duration_min,price_second,price_first,seat_total,seat_left,sale_status) VALUES (9,'G9','G',14,1,'10:00','16:35',395,474,758.5,600,120,1);
INSERT INTO crx_train (id,train_no,train_type,from_station_id,to_station_id,depart_time,arrive_time,duration_min,price_second,price_first,seat_total,seat_left,sale_status) VALUES (10,'G10','G',14,1,'11:30','18:05',395,474,758.5,600,210,1);
INSERT INTO crx_train (id,train_no,train_type,from_station_id,to_station_id,depart_time,arrive_time,duration_min,price_second,price_first,seat_total,seat_left,sale_status) VALUES (11,'G11','G',14,1,'13:00','19:35',395,474,758.5,600,260,1);
INSERT INTO crx_train (id,train_no,train_type,from_station_id,to_station_id,depart_time,arrive_time,duration_min,price_second,price_first,seat_total,seat_left,sale_status) VALUES (12,'G12','G',14,1,'14:30','21:05',395,474,758.5,600,120,1);
```

```sql
INSERT INTO crx_train_stop (id,train_id,station_id,stop_order,arrive_time,depart_time,stay_min) VALUES (1,1,1,1,'06:00','06:00',0);
INSERT INTO crx_train_stop (id,train_id,station_id,stop_order,arrive_time,depart_time,stay_min) VALUES (2,1,6,2,'06:40','06:46',6);
INSERT INTO crx_train_stop (id,train_id,station_id,stop_order,arrive_time,depart_time,stay_min) VALUES (3,1,7,3,'07:33','07:37',4);
INSERT INTO crx_train_stop (id,train_id,station_id,stop_order,arrive_time,depart_time,stay_min) VALUES (4,1,8,4,'08:18','08:25',7);
INSERT INTO crx_train_stop (id,train_id,station_id,stop_order,arrive_time,depart_time,stay_min) VALUES (5,1,9,5,'09:13','09:18',5);
INSERT INTO crx_train_stop (id,train_id,station_id,stop_order,arrive_time,depart_time,stay_min) VALUES (6,1,10,6,'10:00','10:03',3);
INSERT INTO crx_train_stop (id,train_id,station_id,stop_order,arrive_time,depart_time,stay_min) VALUES (7,1,11,7,'10:52','10:58',6);
INSERT INTO crx_train_stop (id,train_id,station_id,stop_order,arrive_time,depart_time,stay_min) VALUES (8,1,12,8,'11:41','11:45',4);
INSERT INTO crx_train_stop (id,train_id,station_id,stop_order,arrive_time,depart_time,stay_min) VALUES (9,1,14,9,'12:35','12:35',0);
INSERT INTO crx_train_stop (id,train_id,station_id,stop_order,arrive_time,depart_time,stay_min) VALUES (10,2,1,1,'07:30','07:30',0);
INSERT INTO crx_train_stop (id,train_id,station_id,stop_order,arrive_time,depart_time,stay_min) VALUES (11,2,6,2,'08:10','08:16',6);
INSERT INTO crx_train_stop (id,train_id,station_id,stop_order,arrive_time,depart_time,stay_min) VALUES (12,2,7,3,'09:03','09:07',4);
```

```sql
INSERT INTO crx_user (id,username,password_hash,nickname,phone,role,status,created_at) VALUES (1,'admin','$2a$10$oE8XwalsIMhghk1dghlMl.AeuSu39KPDBtrQDMxlRVJI4mRgYeBJi','系统管理员','13800000001','admin',1,'2026-11-03');
INSERT INTO crx_user (id,username,password_hash,nickname,phone,role,status,created_at) VALUES (2,'crx_user','$2a$10$oiuvHS6BYr2Q41BnfG22VerCq7tKwF5EMS5sF9flE22aTohH/xhLC','曹同学','13800000002','user',1,'2026-11-03');
INSERT INTO crx_user (id,username,password_hash,nickname,phone,role,status,created_at) VALUES (3,'zhangsan','$2a$10$QjmaKHFd0PWka11.cSabbu7sYO/v3y1MagCcnIgcS5T0DGeDpsf6C','张三','13800000003','user',1,'2026-11-03');
INSERT INTO crx_user (id,username,password_hash,nickname,phone,role,status,created_at) VALUES (4,'lisi','$2a$10$74KfyfICCU/7Y4nlZ2jvzOqI7e1W9BDA4BX4gOvVyKw5UIPfUBEgu','李四','13800000004','user',1,'2026-11-03');
INSERT INTO crx_user (id,username,password_hash,nickname,phone,role,status,created_at) VALUES (5,'wangwu','$2a$10$5w1RxdD0dpnKl0p8QlacS.rnqmEZs/wtozn5OlBLG07Xu4dFCdiO6','王五','13800000005','user',1,'2026-11-03');
INSERT INTO crx_user (id,username,password_hash,nickname,phone,role,status,created_at) VALUES (6,'zhaoliu','$2a$10$NdwZKT3hFWikYYBUDn2s4usAAtumRFly1gPnpGCVCgxnMY5pC2//u','赵六','13800000006','user',1,'2026-11-03');
INSERT INTO crx_user (id,username,password_hash,nickname,phone,role,status,created_at) VALUES (7,'sunqi','$2a$10$4SfhK1tllhMkqKPULMuyoOTH/cFBAGey1eYOBh9A3Vz1KZgLg1I56','孙七','13800000007','user',1,'2026-11-03');
INSERT INTO crx_user (id,username,password_hash,nickname,phone,role,status,created_at) VALUES (8,'zhouba','$2a$10$dOy2NHXa7jYorrtYd0LQk.UrTXoCo6jxc9xJHsz5OVXM4.BUunBS2','周八','13800000008','user',1,'2026-11-03');
INSERT INTO crx_user (id,username,password_hash,nickname,phone,role,status,created_at) VALUES (9,'wujiu','$2a$10$bQheFJEPYFr2Nbvipi.O/OyPO4FyOOkCJabS/.9wg5GyIYw4sTXP2','吴九','13800000009','user',1,'2026-11-03');
INSERT INTO crx_user (id,username,password_hash,nickname,phone,role,status,created_at) VALUES (10,'zhengshi','$2a$10$klsWG.eka5r3H/6uh2P/XOjeOAMsFFDqdKH5xWVoVqrzNpTzJkSC.','郑十','13800000010','user',1,'2026-11-03');
```

```sql
INSERT INTO crx_order (id,order_no,user_id,train_id,travel_date,seat_type,passenger_name,id_card_masked,amount,status,created_at) VALUES (1,'CRX202611261000',9,60,'2026-12-15','二等座','赵六','210210********1000',265,1,'2026-12-13');
INSERT INTO crx_order (id,order_no,user_id,train_id,travel_date,seat_type,passenger_name,id_card_masked,amount,status,created_at) VALUES (2,'CRX202611261001',10,12,'2026-12-14','二等座','李四','210211********1007',474,2,'2026-12-12');
INSERT INTO crx_order (id,order_no,user_id,train_id,travel_date,seat_type,passenger_name,id_card_masked,amount,status,created_at) VALUES (3,'CRX202611261002',9,33,'2026-12-08','一等座','李四','210212********1014',597,2,'2026-12-11');
INSERT INTO crx_order (id,order_no,user_id,train_id,travel_date,seat_type,passenger_name,id_card_masked,amount,status,created_at) VALUES (4,'CRX202611261003',6,46,'2026-12-17','一等座','李四','210213********1021',480,2,'2026-12-10');
INSERT INTO crx_order (id,order_no,user_id,train_id,travel_date,seat_type,passenger_name,id_card_masked,amount,status,created_at) VALUES (5,'CRX202611261004',4,101,'2026-12-09','一等座','李四','210214********1028',259,2,'2026-12-09');
INSERT INTO crx_order (id,order_no,user_id,train_id,travel_date,seat_type,passenger_name,id_card_masked,amount,status,created_at) VALUES (6,'CRX202611261005',4,24,'2026-12-17','一等座','李四','210215********1035',480,0,'2026-12-08');
INSERT INTO crx_order (id,order_no,user_id,train_id,travel_date,seat_type,passenger_name,id_card_masked,amount,status,created_at) VALUES (7,'CRX202611261006',2,56,'2026-12-06','一等座','王五','210216********1042',424,1,'2026-12-14');
INSERT INTO crx_order (id,order_no,user_id,train_id,travel_date,seat_type,passenger_name,id_card_masked,amount,status,created_at) VALUES (8,'CRX202611261007',3,109,'2026-12-05','一等座','郑十','210217********1049',277,0,'2026-12-13');
INSERT INTO crx_order (id,order_no,user_id,train_id,travel_date,seat_type,passenger_name,id_card_masked,amount,status,created_at) VALUES (9,'CRX202611261008',6,54,'2026-12-10','一等座','郑十','210218********1056',424,2,'2026-12-12');
INSERT INTO crx_order (id,order_no,user_id,train_id,travel_date,seat_type,passenger_name,id_card_masked,amount,status,created_at) VALUES (10,'CRX202611261009',8,76,'2026-12-14','一等座','李四','210219********1063',419,1,'2026-12-11');
```

```sql
INSERT INTO crx_notice (id,title,content,category,status,created_at) VALUES (13,'中国铁路上海局集团有限公司关于2026年12月11日-2026年12月20日增开部分旅客列车的公告','为满足旅客出行需求，中国铁路上海局集团有限公司于2026年12月11日至12月20日增开部分旅客列车，具体车次请查询12306。','公告',1,'2026-12-08');
INSERT INTO crx_notice (id,title,content,category,status,created_at) VALUES (14,'公 告','铁路部门将持续优化客运服务，欢迎广大旅客通过官方渠道反馈意见建议。','公告',1,'2022-12-22');
INSERT INTO crx_notice (id,title,content,category,status,created_at) VALUES (15,'铁路旅客禁止、限制携带和托运物品目录','请勿携带易燃易爆、管制器具等危险品进站乘车，具体目录可在帮助中心查询。','公告',1,'2023-11-30');
INSERT INTO crx_notice (id,title,content,category,status,created_at) VALUES (16,'关于优化铁路车票改签规则的公告','为方便旅客出行，铁路部门优化车票改签规则，开车前可改签至预售期内其他列车。','公告',1,'2024-01-11');
INSERT INTO crx_notice (id,title,content,category,status,created_at) VALUES (17,'公 告','铁路部门提醒广大旅客，请通过12306官方网站、App及车站售票窗口等正规渠道购票。','公告',1,'2026-10-29');
INSERT INTO crx_notice (id,title,content,category,status,created_at) VALUES (18,'关于铁路车站起售时间的公告','各车站车票起售时间不同，请通过12306网站或App查询出发站的起售时间，合理安排购票。','公告',1,'2026-11-26');
INSERT INTO crx_notice (id,title,content,category,status,created_at) VALUES (19,'候补购票操作说明','候补购票可按需求选择车次、席别与乘车人，系统在有票时自动兑现，兑现成功请在规定时间内完成支付。','公告',1,'2024-04-19');
INSERT INTO crx_notice (id,title,content,category,status,created_at) VALUES (20,'外国护照身份核验使用说明','持外国护照的旅客可在12306网站或App完成身份核验后购票，乘车时请携带购票时使用的护照原件。','公告',1,'2023-12-13');
INSERT INTO crx_notice (id,title,content,category,status,created_at) VALUES (21,'关于铁路客运推广使用全面数字化的电子发票的公告','自即日起，铁路客运推广使用全面数字化的电子发票，旅客可在12306App内直接开具、下载电子发票。','公告',1,'2026-10-29');
INSERT INTO crx_notice (id,title,content,category,status,created_at) VALUES (22,'关于优化铁路12306App信息通知服务的公告','为进一步优化旅客出行体验，中国铁路对12306App信息通知服务进行升级，购票、改签、退票等通知将通过多种渠道及时推送。','公告',1,'2026-11-20');
```


## 2026-12-14 新增余票捡漏监控表

```sql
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
```

说明：

- `status`：1 监控中，0 已提醒（命中余票后由 `/api/watch/check` 置位，并写入 `notified_at`）。
- 表结构与 `backend/db/schema.sql` 同步；服务启动时 `backend/services/crx_watch.js` 也会执行 `CREATE TABLE IF NOT EXISTS`，保证旧库自动补表。
- 修改时间：2026-12-14

## 2026-12-14 补全车次数据（覆盖 202 个车站）

执行顺序：`npm run seed`（基础车次 1786 趟）→ `npm run seed:extra`（补充干线与城际 280 趟）。

补充脚本 `backend/db/crx_seed_extra.js` 为 `crx_station` 中原本没有车次经停的 141 个车站生成列车：

- 干线走廊（双向，各 2 趟 G/D）：京哈、京广、京沪、陇海、沪昆、沿海、成渝贵昆、西成、海南、青藏、兰新、哈齐、沈吉、沈大、大西、呼包鄂榆、银西、大连—西安。
- 城际摆渡（双向，各 1 趟 C）：同城车站（北京南—北京、上海虹桥—上海、广州南—广州、深圳北—深圳、武汉—汉口/武昌、郑州东—郑州、长沙南—长沙等）与支线（昆明—大理—丽江、贵阳—桂林—柳州、南京—连云港—盐城—南通、合肥—芜湖/安庆/六安/黄山、武汉—襄阳/宜昌/恩施/荆州、成都—绵阳/乐山/宜宾/南充等）。
- 兜底：若仍有车站无车次，自动连到北京南或上海虹桥。
- 时刻、票价、座位均由固定种子（20261214）生成，可重复执行；车次号使用 G7xxx / D7xxx / C5xxx 段，避免与基础数据冲突。
- 执行后数据规模：车次 2066、经停 5020、车站 202/202 全部有车次；完整数据见 `backend/db/crx_full.sql`。
- 修改时间：2026-12-14
