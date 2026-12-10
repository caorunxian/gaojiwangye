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
