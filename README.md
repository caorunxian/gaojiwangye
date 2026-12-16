# 12306 官网模仿与制作

- 学号：24001010213
- 姓名：caorunxian
- 项目类别：模仿（中国铁路 12306 官网 PC 端）
- 技术路径：路径 A（真实后端 + 真实数据库）
- 说明：课程作业，全部车次、票价与订单均为模拟数据，不可用于真实购票。

## 仓库地址

- GitHub（公开）：https://github.com/caorunxian/gaojiwangye
- 克隆：`git clone https://github.com/caorunxian/gaojiwangye.git`
- 提交记录：40 余次提交，遵循 Conventional Commits（feat / fix / docs / refactor / chore），按功能点逐次提交

## 技术栈

| 层次 | 技术 |
|---|---|
| 前端 | 原生 HTML5 + CSS3 + ES6（无框架、无 CDN） |
| 后端 | Node.js + Express 4（RESTful + MVC） |
| 数据库 | SQLite（Node 内置 node:sqlite，单文件 `backend/db/crx.db`） |
| 鉴权 | bcrypt 加盐 + JWT + SVG 图形验证码 |
| 图表 | ECharts 5（本地文件） |
| 图标 | 本地 iconfont 字体 |

## 目录结构

```
frontend/
├── index.html  list.html  detail.html  transfer.html  booking.html
├── assistant.html  login.html  register.html  profile.html  help.html
├── admin/            后台 5 页
├── css/caorunxian.css  全站唯一样式（含 iconfont）
├── js/               crx-api.js、crx-common.js 与各页面脚本
├── js/lib/           echarts.min.js（本地）
├── images/  fonts/   本地图片与图标字体
backend/
├── server.js  app.js
├── routes/ controllers/ services/ middleware/ config/
└── db/               schema.sql、seed.js、crx.db
docs/
├── course/           课程原始文档（英文名）
├── reference-shots/  12306 官方参考截图
└── report-imgs/      设计对照图
```

## 本地运行（三步）

> 环境要求：Node.js **22.5 及以上**（数据库使用 Node 内置 `node:sqlite`，低版本无法启动）。

1. 安装依赖：`cd backend && npm install`
2. 初始化数据库：`npm run seed`（首次会自动建库；`npm run reset` 可重置），再执行 `npm run seed:extra` 补全 202 个车站的干线/城际车次
3. 启动服务：`npm start`，访问 http://localhost:213

也可以直接双击根目录 `start.bat`，脚本会自动启动服务并打开浏览器。

数据库可用 `backend/db/crx_full.sql` 完整重建（该文件在每次导出后更新）。

数据规模：202 个车站（155 个城市）全部有车次，共 **2066 趟车**、**5020 条经停**记录，覆盖京哈、京广、京沪、陇海、沪昆、沿海、成渝贵昆、青藏、兰新等干线，任意城市之间均可查询（无直达时可用中转换乘）。

## 测试账号

| 角色 | 用户名 | 密码 |
|---|---|---|
| 管理员 | admin | admin123 |
| 普通用户 | crx_user | 123456 |

管理员登录后可进入后台：http://localhost:213/admin/index.html

## 主要功能

- 查票：首页查询 → 车次列表（筛选/排序/分页）→ 车次详情（经停站与余票）
- 中转换乘：图搜索 + 时间窗匹配，Canvas 路径可视化
- 订票：订单确认 → 事务扣减余票 → 我的订单 → 取消回补
- 账户：注册、登录、图形验证码、JWT 登录态、个人中心
- AI 行程助手：自然语言解析查票条件（硅基流动接口，服务端代理，失败自动降级）
- 后台：车次/订单/用户/公告管理 + 数据看板（ECharts 三图）
- 智能购票建议（扩展）：未来 14 天低价日历、最省钱/最省时/最稳妥三张结论卡（含成功率估算）、同城车站与中转换乘替代方案
- 余票捡漏监控（扩展）：订阅车次后轮询提醒有票（登录后可用，演示环境由服务端模拟退票回补）

## 环境变量

`backend/.env`（不提交）：

```
JWT_SECRET=自定义密钥
SILICONFLOW_API_KEY=你的Key
SILICONFLOW_BASE_URL=https://api.siliconflow.cn/v1
SILICONFLOW_MODEL=具体可用模型名
```

## 文档

- 提示词记录：`caorunxian_prompt.md`
- 接口文档：`backend/cao_interface.md`
- 数据库文档：`backend/cao_database.md`
- 数据库导出（可完整重建）：`backend/db/crx_full.sql`
- 参考对照截图：`docs/reference-shots/`、`docs/report-imgs/`
