# AGENTS.md · 项目开发规则

个人信息：姓名 caorunxian ｜ 学号 24001010213 ｜ 班级 24001 ｜ 课程《高级网页设计 I》
项目名称：12306 官网模仿与制作 ｜ 项目类别：模仿 ｜ 端：PC ｜ 路径：A（真实后端 + 真实数据库）

## 一、技术栈与运行

- 前端：`frontend/`，原生 HTML + CSS + JavaScript（ES6+），不使用任何框架与组件库。
- 后端：`backend/`，Node.js 18+ / Express 4，RESTful + MVC，端口固定 **213**，所有接口以 `/api` 为前缀，
  由 `express.static` 托管 `frontend/`，并开启全部跨域。
- 数据库：**SQLite**（Node 内置 `node:sqlite`），单文件 `backend/db/crx.db`，开启 WAL 与外键；
  建表与种子数据由 `backend/db/schema.sql`、`backend/db/seed.js` 维护。
- 启动：`cd backend && npm start`；初始化数据：`npm run seed`（重置加 `--reset`）。
- 依赖安装：优先 `cnpm i 包名`，失败改用 `npm i 包名`。

## 二、命名与注释

- CSS 类名、元素 id、JS 变量、JS 函数、数据库表名及字段一律以 `crx_` 开头。
- 每个 HTML / CSS / JS / 后端源文件头部注释块：
  `姓名：【caorunxian】 | 学号：【24001010213】 | 时间：yyyy-mm-dd | 大模型：{模型名}`
- 文件名全部使用英文小写与下划线/中划线，不得含汉字。
- 例外：过程记录文件固定为 `backend/cao_interface.md` 与 `backend/cao_database.md`，保留 `cao_` 文件名；除这两份记录外，所有代码、样式、脚本、图片、路由、控制器不得使用 `cao_` 前缀。

## 三、前端约定

- **全站只引用一个样式文件** `frontend/css/caorunxian.css`（图标字体 @font-face 已并入），
  版心 1200px，不使用响应式框架。
- 图标：本地 iconfont（`frontend/fonts/crx_iconfont.woff2/.woff`），
  用法 `<i class="crx_icon crx_icon_train"></i>`，不使用在线图标库。
- 图片：全部在 `frontend/images/`，命名体现含义（如 `crx_hero_train.jpg`）。
- **禁止任何 CDN 与在线资源**；ECharts 使用本地 `frontend/js/lib/echarts.min.js`。
- 禁止使用带文字的截图充当页面图片，文字一律由 HTML 输出。
- 服务器返回的数据与错误信息必须输出到浏览器控制台（console.log / console.error）。
- 新建 HTML 页面后，在 `frontend/index.html` 的导航中追加超链接入口（文件名含 detail 的页面除外）。
- 列表与详情：详情页统一用 `detail.html?id=` 取数。

## 四、接口与响应

- 统一响应：`{ "code": 0, "message": "ok", "data": {...} }`；code=0 成功。
- 错误码：0 成功，400 参数错误，401 未登录，403 无权限，404 不存在，500 服务异常。
- 列表统一返回 `data.list` 与 `data.total`，分页参数 `page`、`size`，搜索参数 `kw`。
- 鉴权：登录返回 JWT，前端存 `localStorage`，请求头 `Authorization: Bearer <token>`；
  后台接口由中间件校验 token 与 `role = admin`。
- 所有 SQL 使用参数化查询。

## 五、记录文件（只追加，禁止覆盖）

- `caorunxian_prompt.md`（根目录）：每次开发指令后追加：时间 | 提示词全文 | 大模型名称。
- `backend/cao_interface.md`：每次新增/修改接口后追加：路径 | 方法 | 请求参数（示例）| 响应（JSON 示例）| 时间。
- `backend/cao_database.md`：每次建表/改表/插数后按执行顺序追加 SQL，保证仅凭此文件可重建整库。

## 六、合规

- 不使用 12306 官方 logo、吉祥物与官方图片；页面底部标注“课程作业 · 数据为模拟数据”。
- 大模型密钥仅存 `backend/.env`（已 gitignore），不得写入代码、前端或 Git。
- 提交前全文搜索 `http` 与 `cdn`，确保无外链。
