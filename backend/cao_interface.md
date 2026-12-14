# cao_interface.md - 接口文档（只追加，不覆盖）

---

## /api/health | GET

- 接口路径：/api/health
- HTTP 方法：GET
- 请求参数：无

请求示例：

```
GET /api/health
```

- 响应格式：

成功（数据库连接正常）：

```json
{
  "code": 0,
  "msg": "服务正常",
  "data": {
    "db_time": "2026-11-30 14:02:36"
  }
}
```

失败（数据库连接失败）：

```json
{
  "code": 1,
  "msg": "数据库连接失败",
  "data": {
    "error": "Access denied for user 'root'@'localhost'"
  }
}
```

- 修改时间：2026-11-30 14:02:36

---

## /api/database/test | POST

- 接口路径：/api/database/test
- HTTP 方法：POST
- 请求参数：JSON body，username（数据库用户名）、password（数据库密码）

请求示例：

```
POST /api/database/test
Content-Type: application/json

{ "username": "root", "password": "616881crx" }
```

- 响应格式：

成功：

```json
{ "code": 0, "msg": "数据库连接成功", "data": { "username": "root", "version": "8.0.36" } }
```

失败：

```json
{ "code": 1, "msg": "数据库连接失败：Access denied for user ''root''@''localhost'' (using password: YES)", "data": { "username": "root" } }
```

- 修改时间：2026-11-30 14:40:00

---

## /api/news | GET

- 接口路径：/api/news
- HTTP 方法：GET
- 请求参数：无

请求示例：

```
GET /api/news
```

- 响应格式：

成功：

```json
{
  "code": 0,
  "msg": "获取新闻列表成功",
  "data": {
    "list": [
      { "cao_id": 1, "cao_title": "OpenAI 发布 GPT-6 推理模型，数学与代码能力大幅提升", "cao_summary": "新一代推理模型在 AIME、SWE-Bench 等基准上刷新纪录，推理成本下降 60%。", "cao_source": "机器之心", "cao_publish_time": "2026-11-28T01:30:00.000Z" }
    ]
  }
}
```

失败：

```json
{ "code": 1, "msg": "获取新闻列表失败：...", "data": null }
```

- 修改时间：2026-11-30 14:40:00

---

## /api/images | GET

- 接口路径：/api/images
- HTTP 方法：GET
- 请求参数：无

请求示例：

```
GET /api/images
```

- 响应格式：

成功：

```json
{
  "code": 0,
  "msg": "获取图文列表成功",
  "data": {
    "list": [
      { "cao_id": 1, "cao_title": "AI 智能芯片", "cao_desc": "新一代 AI 推理芯片，采用 3nm 工艺与环绕式供电架构，能效比提升 3 倍。", "cao_image_url": "https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?image_size=landscape_4_3&prompt=closeup%20of%20futuristic%20AI%20chip%20on%20circuit%20board%2C%20glowing%20blue%20traces%2C%20photorealistic", "cao_created_time": "2026-11-30T06:35:00.000Z" }
    ]
  }
}
```

失败：

```json
{ "code": 1, "msg": "获取图文列表失败：...", "data": null }
```

- 修改时间：2026-11-30 14:40:00

---

# 2026-12-03 后端迁移至 SQLite（node:sqlite）后的接口清单

> 基础地址：`http://localhost:213`，所有接口以 `/api` 为前缀。
> 统一响应：`{ "code": 0, "message": "ok", "data": ... }`；错误码 0 成功 / 400 参数错误 / 401 未登录 / 403 无权限 / 404 不存在 / 500 服务异常。
> 分页参数 `page`（默认 1）、`size`（默认 10，最大 50），列表统一返回 `data.list` 与 `data.total`。
> 鉴权：请求头 `Authorization: Bearer <token>`；`/api/admin/*` 需 `role = admin`。

## /api/health | GET

无参数。数据库可用时 `data` 为 `{ status, db, time }`。

```json
{ "code": 0, "message": "服务正常", "data": { "status": "ok", "db": "ok", "time": "2026-12-03T14:34:05.813Z" } }
```

## /api/trains/list | GET

参数：`from`、`to`（站名，可选）、`type`（G/D/C/T/K）、`sort`（depart 默认 / duration / price）、`page`、`size`。

```json
{
  "code": 0, "message": "ok",
  "data": { "total": 6, "page": 1, "size": 3, "list": [
    { "id": 13, "trainNo": "G21", "trainType": "G", "fromName": "大连北", "toName": "沈阳",
      "departTime": "06:07", "arriveTime": "06:47", "durationMin": 40,
      "priceSecond": 60, "priceFirst": 96, "seatTotal": 600, "seatLeft": 160, "saleStatus": 1 }
  ] }
}
```

## /api/trains/detail | GET

参数：`id`（必填）。返回车次基础信息与 `data.stops` 经停站数组（order、stationName、city、arriveTime、departTime、stayMin）。

```json
{ "code": 0, "message": "ok", "data": { "id": 1, "trainNo": "G1", "trainType": "G", "fromName": "大连北", "toName": "北京南", "departTime": "06:00", "arriveTime": "12:35", "durationMin": 395, "priceSecond": 474, "priceFirst": 758.5, "seatTotal": 600, "seatLeft": 88, "saleStatus": 1, "stops": [ { "order": 1, "stationName": "大连北", "city": "大连", "arriveTime": "06:00", "departTime": "06:00", "stayMin": 0 } ] } }
```

```json
{ "code": 400, "message": "缺少车次 id", "data": null }
```

## /api/trains/search | GET

参数：`kw`（车次号或站名关键字，为空返回空列表，最多 20 条）。

```json
{ "code": 0, "message": "ok", "data": { "total": 20, "list": [ { "id": 1, "trainNo": "G1", "trainType": "G", "fromName": "大连北", "toName": "北京南", "departTime": "06:00", "arriveTime": "12:35", "durationMin": 395, "priceSecond": 474, "priceFirst": 758.5, "seatTotal": 600, "seatLeft": 88 } ] } }
```

## /api/trains/hot | GET

无参数，按订单量倒序取 6 条热门车次。

```json
{ "code": 0, "message": "ok", "data": { "list": [ { "id": 4, "trainNo": "G4", "trainType": "G", "fromName": "大连北", "toName": "北京南", "departTime": "10:30", "priceSecond": 474, "orderCount": 2 } ] } }
```

## /api/stations/list | GET

参数：`kw`（站名 / 拼音 / 城市，最多 12 条）。

```json
{ "code": 0, "message": "ok", "data": { "list": [ { "id": 1, "name": "大连北", "city": "大连", "pinyin": "dalianbei", "isHot": 1 } ] } }
```

## /api/user/captcha | GET

无参数。返回验证码标识 `key` 与内联 SVG 图片字符串 `svg`，有效期 5 分钟。

```json
{ "code": 0, "message": "ok", "data": { "key": "9f2c...", "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" ...>...</svg>" } }
```

## /api/user/register | POST

Body：`username`（3-20 位字母数字下划线）、`password`（≥6 位）、`nickname`、`captchaKey`、`captchaCode`。

```json
{ "code": 0, "message": "注册成功", "data": { "token": "eyJhbGciOi...", "user": { "id": 11, "username": "crx_new", "nickname": "新同学", "role": "user" } } }
```

## /api/user/login | POST

Body：`username`、`password`、`captchaKey`、`captchaCode`。

```json
{ "code": 0, "message": "登录成功", "data": { "token": "eyJhbGciOi...", "user": { "id": 1, "username": "admin", "nickname": "系统管理员", "phone": "13800000001", "role": "admin" } } }
```

```json
{ "code": 400, "message": "验证码错误或已过期", "data": null }
```

## /api/user/profile | GET（需登录）

```json
{ "code": 0, "message": "ok", "data": { "id": 1, "username": "admin", "nickname": "系统管理员", "phone": "13800000001", "role": "admin", "orderCount": 1 } }
```

## /api/orders/list | GET（需登录）

参数：`status`（0 待支付 / 1 已支付 / 2 已取消，缺省或 all 为全部）、`page`、`size`。

```json
{ "code": 0, "message": "ok", "data": { "total": 1, "page": 1, "size": 10, "list": [ { "id": 14, "orderNo": "CRX202611261013", "trainId": 14, "trainNo": "G22", "fromName": "大连北", "toName": "哈尔滨西", "departTime": "07:37", "arriveTime": "11:37", "travelDate": "2026-12-08", "seatType": "二等座", "passengerName": "张三", "idCardMasked": "210223********1091", "amount": 300, "status": 1, "createdAt": "2026-11-29" } ] } }
```

## /api/orders | POST（需登录）

Body：`trainId`、`travelDate`（yyyy-MM-dd）、`seatType`（二等座 / 一等座）、`passengerName`、`idCard`。
事务内扣减余票，余票不足返回 400。

```json
{ "code": 0, "message": "下单成功", "data": { "id": 41, "orderNo": "CRX2026120322345620", "amount": 300, "trainNo": "G21", "seatType": "二等座" } }
```

## /api/orders/:id/cancel | PUT（需登录）

路径参数 `id`。取消订单并回补余票；重复取消幂等返回成功。

```json
{ "code": 0, "message": "订单已取消，余票已回补", "data": { "id": 41 } }
```

## /api/transfer/plan | GET / POST

参数：`from`、`to`（站名）、`weights`（可选 JSON，`{ time, price, transfer }`，默认 0.5 / 0.3 / 0.2）。
算法：全经停站对建图 + Dijkstra 下界 + 站序枚举 + 时间窗匹配，最多 2 次换乘，同站换乘预留 ≥20 分钟。

```json
{ "code": 0, "message": "ok", "data": { "from": "大连北", "to": "杭州东", "lowerBound": 682, "plans": [ { "legs": [ { "trainId": 1, "trainNo": "G1", "trainType": "G", "departTime": "06:00", "arriveTime": "12:35", "durationMin": 395, "priceSecond": 474 } ], "transferCount": 1, "totalMinutes": 690, "waitMinutes": 55, "totalPrice": 774, "score": 0.177 } ] } }
```

## /api/ai/parse | POST

Body：`text`（≤200 字）。优先调用 SiliconFlow 大模型，失败自动降级为规则解析；同一文本缓存 10 分钟，单 IP 每小时 20 次。

```json
{ "code": 0, "message": "ok", "data": { "from": "大连北", "to": "杭州东", "date": "2026-12-05", "source": "llm" } }
```

## /api/ai/explain | POST

Body：`plans`（方案数组，至少 1 项）。

```json
{ "code": 0, "message": "ok", "data": { "text": "方案一耗时最短……" } }
```

## 后台接口（均需管理员 token）

| 路径 | 方法 | 参数 | 说明 |
| --- | --- | --- | --- |
| /api/admin/trains | GET | kw,page,size | 车次分页列表 |
| /api/admin/trains | POST | id?,trainNo,trainType,fromStationId,toStationId,departTime,arriveTime,priceSecond,priceFirst,seatTotal,seatLeft,saleStatus | 新增 / 更新车次 |
| /api/admin/trains/:id | DELETE | id | 删除车次（有未完成订单时拒绝） |
| /api/admin/orders | GET | kw,status,page,size | 订单分页列表 |
| /api/admin/orders/:id | PUT | status（0/1/2） | 修改订单状态并同步余票 |
| /api/admin/orders/:id | DELETE | id | 删除订单并回补余票 |
| /api/admin/users | GET | kw,page,size | 用户分页列表 |
| /api/admin/users | POST | id?,username,password,nickname,phone,role,status | 新增 / 更新用户 |
| /api/admin/users/:id | DELETE | id | 删除用户（有订单时拒绝） |
| /api/admin/notices | GET | kw,page,size | 公告分页列表 |
| /api/admin/notices | POST | id?,title,content,category,status | 新增 / 更新公告 |
| /api/admin/notices/:id | DELETE | id | 删除公告 |
| /api/admin/stat/overview | GET | 无 | 今日订单数、今日成交额、在售车次 |
| /api/admin/stat/trend | GET | 无 | 近 7 日订单量、热门线路 Top5、席别占比 |

```json
{ "code": 0, "message": "ok", "data": { "todayOrders": 6, "todayAmount": 1090.5, "onSaleTrains": 120 } }
```

未登录访问后台返回 `401 {"code":401,"message":"请先登录"}`，非管理员返回 `403 {"code":403,"message":"无管理员权限"}`。

- 修改时间：2026-12-03

---

# 2026-12-07 前台公告公开读取接口

> 基础地址：`http://localhost:213`，前缀 `/api`。
> 统一响应：`{ "code": 0, "message": "ok", "data": ... }`。
> 本接口无需登录，仅返回已发布（`status = 1`）公告，供首页公告轮播使用。

## /api/notices | GET

参数：

| 参数 | 必填 | 说明 |
| --- | --- | --- |
| limit | 否 | 返回条数，默认 6，最大 20；非数字按默认 6 处理 |
| category | 否 | 公告分类过滤，如 `公告` / `服务` / `安全`；为空不过滤 |

请求示例：

```
GET /api/notices?limit=3&category=公告
```

排序：按 `id` 倒序（最新在前）。

成功响应（`data.list` 为公告数组，`data.total` 为符合条件的总数）：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "total": 8,
    "list": [
      {
        "id": 8,
        "title": "新运行图实施后部分车次调整",
        "content": "新运行图实施后部分列车运行区段与时刻有所调整，出行前请以查询结果为准。",
        "category": "公告",
        "createdAt": "2026-12-01"
      }
    ]
  }
}
```

- 修改时间：2026-12-07

---

# 2026-12-07 AI 解析接口响应结构补充说明

> 早期示例仅列出少量字段，实际返回完整结构化条件，供 AI 助手页自动查票。

## /api/ai/parse | POST

请求 Body：`{ "text": "明天上午从大连北到沈阳，两个人" }`

成功响应：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "intent": {
      "intent": "search_train",
      "from": "大连北",
      "to": "沈阳",
      "date": "2026-12-08",
      "timeRange": "morning",
      "trainType": [],
      "passengers": 2,
      "prefer": { "transfer": "any", "weight": { "time": 0.5, "price": 0.3, "transfer": 0.2 } },
      "needTransferPlan": true,
      "needClarify": false,
      "clarifyQuestion": ""
    },
    "source": "llm"
  }
}
```

说明：`source` 为 `llm`（大模型解析成功）或 `rule`（超时/异常后规则解析降级），降级时额外返回 `error` 字段描述原因。

- 修改时间：2026-12-07

---

# 2026-12-07 后台新增订单接口

> 需管理员 token（`role = admin`），统一响应 `{ "code": 0, "message": "ok", "data": ... }`。

## /api/admin/orders | POST

- 接口路径：/api/admin/orders
- HTTP 方法：POST
- 鉴权：请求头 `Authorization: Bearer <admin token>`
- 请求参数：`trainId`、`userId`、`travelDate`（yyyy-MM-dd）、`seatType`（二等座 / 一等座）、`passengerName`、`idCard`（可选，6-18 位数字或末位 X，缺省按 `000000********0000` 记录）
- 说明：事务内 `UPDATE crx_train SET seat_left = seat_left - 1 WHERE id = ? AND seat_left > 0 AND sale_status = 1`，再插入 `crx_order`（status = 0），余票不足返回 400。

请求示例：

```
POST /api/admin/orders
Authorization: Bearer <admin token>
Content-Type: application/json

{ "trainId": 1, "userId": 2, "travelDate": "2026-12-07", "seatType": "二等座", "passengerName": "张三", "idCard": "110101199001011234" }
```

成功响应（订单已创建，余票减 1）：

```json
{
  "code": 0,
  "message": "订单已创建",
  "data": {
    "id": 43,
    "orderNo": "CRX2026120713560085",
    "amount": 474,
    "trainNo": "G1",
    "seatType": "二等座"
  }
}
```

失败响应（未登录 / 非管理员 / 参数或余票错误 / 车次或用户不存在）：

```json
{ "code": 401, "message": "请先登录", "data": null }
```

```json
{ "code": 403, "message": "无管理员权限", "data": null }
```

```json
{ "code": 400, "message": "余票不足，无法创建订单", "data": null }
```

```json
{ "code": 404, "message": "车次不存在", "data": null }
```

- 修改时间：2026-12-07

---

# 2026-12-08 历史接口勘误与当前有效接口范围

> 本文档头部 2026-11-30 的 `/api/health`（MySQL 版）、`/api/database/test`、`/api/news`、`/api/images` 属于早期选题阶段的记录，当前项目已迁移为“12306 模仿 + Node.js + Express + SQLite”，上述接口均已废弃，代码中不存在。

当前有效接口以 2026-12-03 及之后的章节为准：

| 模块 | 接口 |
| --- | --- |
| 系统 | `/api/health` |
| 车次与站点 | `/api/trains/list`、`/api/trains/detail`、`/api/trains/search`、`/api/trains/hot`、`/api/stations/list` |
| 用户 | `/api/user/captcha`、`/api/user/register`、`/api/user/login`、`/api/user/profile` |
| 订单 | `/api/orders/list`、`/api/orders`、`/api/orders/:id/cancel` |
| 中转 | `/api/transfer/plan` |
| AI | `/api/ai/parse`、`/api/ai/explain` |
| 公告 | `/api/notices` |
| 后台 | `/api/admin/trains`、`/api/admin/orders`、`/api/admin/users`、`/api/admin/notices`、`/api/admin/stat/overview`、`/api/admin/stat/trend` |

说明：

- 文档中重复出现的 `/api/health`、`/api/ai/parse` 为版本演进记录，实际实现以最新章节为准。
- 所有接口统一返回 `{ "code": 0, "message": "ok", "data": ... }`，错误码为 400 / 401 / 403 / 404 / 500。
- 后台接口均需请求头 `Authorization: Bearer <admin token>`，未登录返回 401，非管理员返回 403。
- 历史章节仅用于保留开发过程，不再代表当前代码。

- 修改时间：2026-12-08

## 2026-12-10 车站数据扩充与中转站名容错

| 路径 | 方法 | 请求参数（示例） | 响应（JSON 示例） | 时间 |
| --- | --- | --- | --- | --- |
| `/api/stations/list` | GET | `kw=广州` | `{"code":0,"message":"ok","data":{"list":[{"id":166,"name":"广州南","city":"广州","pinyin":"guangzhounan","isHot":1},{"id":168,"name":"广州","city":"广州","pinyin":"guangzhou","isHot":0},{"id":167,"name":"广州东","city":"广州","pinyin":"guangzhoudong","isHot":0}]}}` | 2026-12-10 |
| `/api/transfer/plan` | GET | `from=大连北站&to=沈阳站` | `{"code":0,"message":"ok","data":{"from":"大连北站","to":"沈阳站","lowerBound":70,"plans":[{"legs":[{"trainNo":"G21",...}],"totalMin":70,...}]}}` | 2026-12-10 |
| `/api/transfer/plan` | GET | `from=火星站&to=沈阳` | `{"code":400,"message":"未找到出发站「火星站」，请从下拉联想中选择","data":null}` | 2026-12-10 |

说明：

- 车站基础数据由 30 站扩充至 202 站，`kw` 支持汉字 / 全拼 / 简拼，输入末尾带“站”会自动忽略。
- `/api/transfer/plan` 的 `from`、`to` 支持“站”后缀、城市名（自动选择该城市热门站）与站名前缀匹配；出发站与到达站解析为同一站时返回 400。
- `/api/trains/list` 的 `from`、`to` 支持“站”后缀与城市名自动映射，例如 `from=北京&to=上海` 会按北京南 → 上海虹桥返回车次，避免用户只输入城市名时查不到车。
- 暂无模拟车次的线路（如广州南 → 深圳北）返回 `code: 0` 与空 `plans`，不再提示“站名不存在”。
- 修改时间：2026-12-10

## 2026-12-14 智能购票决策与余票捡漏监控（扩展功能）

| 路径 | 方法 | 请求参数（示例） | 响应（JSON 示例） | 时间 |
| --- | --- | --- | --- | --- |
| `/api/plan/calendar` | GET | `from=大连&to=长春&days=14` | `{"code":0,"message":"ok","data":{"from":"大连","to":"长春","cheapestDate":"2026-12-15","cheapestPrice":188.5,"simulated":true,"list":[{"date":"2026-12-14","weekday":"周日","isWeekend":true,"minPrice":196.5,"seats":36,"trains":12}]}}` | 2026-12-14 |
| `/api/plan/advice` | GET | `from=大连&to=长春&date=2026-12-16` | `{"code":0,"message":"ok","data":{"picks":[{"key":"cheapest","title":"最省钱","trainNo":"G127","priceSecond":196.5,"durationMin":138,"seatLeft":36,"successRate":90}],"alternatives":[{"type":"station","tag":"同城到达站","title":"大连北 → 长春","trainNo":"D181","price":115.5,"successRate":95}],"summary":{"totalTrains":12,"soldOut":0,"bestPrice":196.5,"bestMinutes":138,"bestRate":95,"daysAhead":2}}}` | 2026-12-14 |
| `/api/plan/advice` | GET | `from=大连&to=长春&date=`（缺省日期） | `{"code":0,...}`，按当天计算 | 2026-12-14 |
| `/api/watch` | POST | Header 需登录；Body `{"trainNo":"G127","travelDate":"2026-12-16","fromName":"大连","toName":"长春","seatType":"二等座"}` | `{"code":0,"message":"已加入捡漏监控","data":{"id":1,"repeated":false}}` | 2026-12-14 |
| `/api/watch/list` | GET | Header 需登录 | `{"code":0,"message":"ok","data":{"total":1,"list":[{"id":1,"trainNo":"G127","travelDate":"2026-12-16","status":1,"seatLeft":36,"departTime":"07:00","priceSecond":262}]}}` | 2026-12-14 |
| `/api/watch/check` | GET | Header 需登录 | `{"code":0,"message":"ok","data":{"total":1,"hits":[{"id":1,"trainNo":"G127","seatLeft":36}]}}` | 2026-12-14 |
| `/api/watch/:id` | DELETE | Header 需登录，`:id=1` | `{"code":0,"message":"ok","data":{"id":1}}` | 2026-12-14 |

说明：

- `/api/plan/calendar` 返回未来 N 天（默认 14，范围 7–30）最低票价与余票合计；票价以库中真实最低价乘以日期系数（周末 +6%、±4% 浮动），余票按日期系数缩放，均属模拟运价，页面已标注“数据为模拟数据”。
- `/api/plan/advice` 基于余票档位、余票占比、距发车天数三项计算“购票成功率”（0–97%），并给出最省钱 / 最省时 / 最稳妥三张结论卡；同时返回同城车站替代与中转换乘替代方案（最多 3 条）。
- `/api/watch` 系列均需登录，未登录返回 401；重复订阅同一车次同日期同席别会复用原记录并重置为监控中。
- 服务端每 25 秒对“监控中且余票小于 2 张”的车次随机回补 1–3 张（模拟退票），仅用于课程演示。
- 修改时间：2026-12-14

## 2026-12-14 票价口径统一（日历 / 列表 / 详情 / 下单）

| 路径 | 方法 | 变更说明 | 时间 |
| --- | --- | --- | --- |
| `/api/plan/calendar` | GET | 最低价改为「列表同口径」：真实最低价 × 日期系数（周末 +6%）；余票改为真实余票合计 | 2026-12-14 |
| `/api/trains/list` | GET | 新增可选 `date`：票价 = 区间占比 × 车次票价 × 日期系数（与日历一致） | 2026-12-14 |
| `/api/trains/detail` | GET | 新增可选 `from`、`to`、`date`：按区间计价并返回 `segFrom`、`segTo`、`segRatio`；`from/to` 支持城市名自动解析成车站 | 2026-12-14 |
| `/api/orders` | POST | 新增可选 `fromName`、`toName`：下单金额按「区间占比 × 日期系数」计算，与列表/详情完全一致 | 2026-12-14 |

价格口径（统一由 `backend/utils/crx_price.js` 提供）：

- 日期系数 `crx_date_factor(date)`：同一天全线路统一，周末 +6%，其余 ±4%，按日期固定可复现。
- 区间占比 `crx_segment_ratio(trainId, fromName, toName)`：同车次内出发站→到达站的停站区间占全程比例。
- 校验示例（大连→洛阳，2026-12-15）：日历 255、列表 255、详情 255、下单 255，四处一致。
- 修改时间：2026-12-14

## 2026-12-14 票价浮动改为「按线路 + 日期」计算

- 原口径：同一天所有线路共用同一系数，导致任意线路的最低价日都是同一天（不合理）。
- 现口径：`crx_date_factor(routeKey, date)`，其中 `routeKey = 出发站>到达站`，周末再 +6%。
  不同线路的最低价日期互不相同；同一线路同一日期在日历、列表、详情、下单、中转五处完全一致。
- 实测（2026-12-14 ~ 12-27）最低价日期分布：
  - 大连→北京：12-16；大连→上海：12-23；大连→拉萨：12-23；大连北→呼和浩特东：12-15；哈尔滨→广州：12-21；沈阳→西安：12-17。
  - 一致性校验（大连北→呼和浩特东，2026-12-25）：日历 404.5、列表 404.5、详情 404.5、下单 404.5。
- 修改时间：2026-12-14

## 2026-12-14 替代方案性价比过滤 + AI 助手与决策引擎深度打通

- `/api/plan/advice`：替代方案价格高于直达最低价 1.5 倍时不再返回（无直达时保留全部）。
  实测：大连北→呼和浩特东 2026-12-25，替代方案由 2 条降为 1 条（¥934.5 的换乘被过滤）。
- 前端助手页（assistant.html）新增「智能购票建议」区块：解析行程后自动调用 `/api/plan/advice`，
  输出最省钱/最省时/最稳妥卡片（车次、时间、票价、余票、成功率），支持一键查看详情与「监控余票」。
- 多轮追问（前端意图规则 + 上一轮行程上下文）：
  「预算 300 以内」→ 过滤方案并显示「已筛选：预算 ≤ 300 元」；
  「不要换乘 / 只要直达」「可以换乘」→ 切换替代方案类型；
  「帮我盯票」→ 调用 `/api/watch` 订阅首选车次余票。
- 实测：G4434 ¥373.5 余票 156 成功率 95%、替代方案 1 次换乘 ¥493.5；预算 300 时提示「暂无直达」。
- 修改时间：2026-12-14

## 2026-12-14 购票逻辑人性化校准

- 换乘规则：同站换乘最短 20 分钟（跨站换乘由同城摆渡车次承担，因此换乘均发生在同一车站）；单次换乘等待上限 180 分钟，超过不推荐。
- 中转方案新增 `transferText`：「经锦州南换乘 · 等待 56 分钟」，列表页替代方案标题同步展示换乘站与等待时长。
- 只在售车次参与推荐：`/api/plan/advice` 的结论卡、`/api/plan/calendar` 的最低价与余票统计均过滤 `seat_left <= 0`；
  若整条线路全部售罄则退回全部车次并置 `soldOut = true`。
- 低价日历余票曲线改为按日期浮动（此前为常数）：大连北→呼和浩特东 14 天余票 55~151 张。
- 实测：沈阳→洛阳 3 套中转方案，等待 34 / 56 / 58 分钟，均已标注换乘站；替代方案 ¥202（经锦州南换乘 · 等待 56 分钟）。
- 修改时间：2026-12-14
