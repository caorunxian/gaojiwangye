# caorunxian_prompt.md - AI 开发指令记录（只追加，不覆盖）

---

## 2026-11-30 14:02:36 | 大模型：GLM

提示词全文：

> 在当前项目根目录创建 AGENTS.md，写入以下规则。
> ## 项目结构与技术栈
> - 前端：frontend/ 目录
>   - 原生 HTML、CSS、JavaScript，禁止使用任何第三方库、框架、CDN 链接
>   - 目录结构：frontend/ 下建 css/、js/、fonts/、images/ 子目录；
>     fonts/ 存放 iconfont 图标文件（如果有）
> - 后端：backend/ 目录，Node.js + Express，RESTful+MVC 风格，
>   所有接口以 /api/ 为前缀，端口固定为 213，
>   并以 express.static 托管 frontend/ 目录
>   后端支持所有跨域访问。
> - 后端依赖安装：优先 cnpm i 包名；失败或超时则使用 npm i 包名
> - 数据库： MySQL （用户名root、密码：616881crx）
> - 数据库凭据写入 backend/.env（变量名：DB_USER、DB_PASSWORD、DB_HOST、DB_NAME），不得出现在代码或 AGENTS.md 中；
>   .env 同时加入 .gitignore
> - 根据后端的要求自行建立和修改数据库表，每张表建立后，插入至少 8 条有真实业务意义的测试数据
> ## 命名与注释
> - CSS 类名、JS 变量名、JS 函数名、数据库表名（及字段相关命名）一律以 cao_ 开头
> - 每个文件头部包含注释块：
>   姓名：【caorunxian】 | 学号：【24001010213】 |
>   时间：yyyy-mm-dd | 大模型：{本次使用的大模型名称}
> ## 记录文件（一律追加写入，禁止覆盖已有内容）
> - caorunxian_prompt.md（项目根目录）：每次向 AI 发出开发指令后，追加记录：时间 | 提示词全文 | 大模型名称
> - backend/cao_interface.md：每次创建或修改接口后，追加：接口路径 | HTTP 方法 | 请求参数（含示例）| 响应格式（含 JSON 示例）| 修改时间
> - backend/cao_database.md：每次建表、改表或插入数据后，按执行顺序追加对应 SQL 语句（含测试数据的 INSERT），要求仅凭此文件即可在新机器上完整重建数据库
> - 统一 JSON 响应格式：{ "code": 0, "msg": "提示信息", "data": {...} }，code=0 表示成功，非 0 表示失败
> ## 前端约定
> - 服务器返回的数据和错误信息输出到浏览器控制台（console.log / console.error）；
> - 新建 HTML 页面后，在 frontend/index.html 中追加超链接入口；文件名包含 detail 的页面除外

## 2026-11-30 14:06:59 | 大模型：GLM

提示词全文：

> CDN 链接（supabase和echarts可以用）

## 2026-11-30 14:30:00 | 大模型：GLM

提示词全文：

> （二）初始化项目。
> 提示词参考：
> 请初始化本项目：
> 1、 git init + .gitignore（排除 node_modules、.env）+ 首次提交
> 2、按 AGENTS.md 规则创建前后端目录骨架、安装依赖、
> 3、创建前端首页 index.html，包括姓名**、学号**、项目名称、项目类别（自选、模仿），所有完成的 html 页面的超链接。有 canvas 背景动画。主体是页面链接导航。页面美观。
> 4、创建 readme.md，在根目录下，包括学号、姓名。
> 学号是24001010213，姓名是caorunxian

## 2026-11-30 14:40:00 | 大模型：GLM

提示词全文：

> （三）运行和查看项目。
> 创建运行项目的 bat 文件，在根目录下。
> （四）测试数据库链接（mysql 数据库需要）
> 创建 database.html 页面，输入用户名，密码，链接数据库。数据库使用 mysql，成功和错误都有提示，用户名 root，密码 616881crx。
> （五）完成科技新闻列表页面，新闻的数据存在数据库表里。网页显示后端接口链接和数据内容。
> （六）完成图文列表，图片可以使用网络图片或创建图片，创建一个新的表，网页显示后端接口链接和数据内容。

## 2026-11-30 14:41:10 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 让整个页面科幻一点，动画牛逼一点，现在看起来好低级好简单

## 2026-11-30 14:55:46 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 先浏览文档，我们使用的是路径A对吧，那么我选的是12306
> 先做第一步
> 大作业1阶段任务：创建目录，创建规则，初始化项目，链接数据库和查看结果（网页）在iconfont目录选择图标并下载到frontend目录下的fonts目录，寻找合适的图片并下载到frontend目录的images目录下，注意图片名不要带汉字，尽量有意义。

## 2026-12-03 22:38:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 按照你认为最好的方案执行，先做准备工作，真正到了最复杂关键的模仿构建先不做

## 2026-12-07 11:12:26 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 在 Windows 上为课程项目实现 12306 车次列表页和车次详情页（原生 HTML+CSS+JS，禁止框架）。先读 AGENTS.md、frontend/index.html、frontend/css/caorunxian.css、frontend/js/crx-api.js、crx-common.js、crx_index.js 及 docs/report-imgs/design-list-1/2/3.png。
> 需要创建/修改：新建 frontend/list.html、frontend/detail.html；在 caorunxian.css 末尾追加两页样式（保留已有内容）；新建 frontend/js/crx_list.js、crx_detail.js，页尾依次引 crx-api.js、crx-common.js、对应页面脚本；修改 index.html 蓝色导航「车票」href 为 list.html，页脚「帮助中心」保持 #。
> 统一规则：类名、id、JS 变量/函数均以 crx_ 开头；文件头注释块含姓名、学号、时间 2026-12-07、大模型 DeepSeek-V4.1-Flash；零 CDN/在线资源；页脚含「课程作业 · 数据为模拟数据」；数据与错误必须 console.log/console.error；版心 1200px，复用 .crx_container 与 CSS 变量；每页只引 css/caorunxian.css。
> 接口：GET /api/trains/list、/api/trains/detail?id=、/api/transfer/plan、/api/stations/list?kw=。
> list.html：页头与 index.html 一致；紧凑查询条（出发地、到达地可联想、日期、橙色查询）；以 URL date 为基准的 7 天日期带；直达/中转换乘选项卡；车次类型复选框与出发时间/耗时/价格排序；直达结果表含车次徽标、出发到达站与时刻、历时、二等座/一等座价、余票、预订（跳 detail.html?id=）；中转最多 3 套方案并显示各段车次时刻、换乘次数、总耗时、总价，无方案空态；前端按 page/size=10 分页；翻页/筛选/排序/日期切换用 history.replaceState 更新 URL 并局部刷新；空态图标 +「没有找到符合条件的车次」+ 日期/站点建议；URL 保留 from/to/date/page/sort/type/tab 并在刷新后还原。
> detail.html：页头页脚一致；读取 ?id=，无效或缺失显示「车次不存在或已下架」+ 返回列表；概要卡含车次号、车型、站点、时刻、历时、票价、余票；经停站表格（序号、站名（城市）、到达、出发、停留分钟）；二等座/一等座预订卡片；无 crx_token 跳 login.html?redirect=detail.html?id=当前id，已登录跳 booking.html?trainId=当前id&seatType=二等座/一等座；余票 0 时按钮禁用并显示「无票」。
> 验证：node --check 两个新 JS；Invoke-RestMethod 确认车次列表、详情、中转接口 code=0；Invoke-WebRequest 确认 list.html、detail.html、caorunxian.css 均 200 且本地资源路径存在；不修改 backend、不删除文件、不创建额外文档；最后 250 字内报告。

## 2026-12-07 11:30:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> /spec 开始吧，如果需要我提供什么请告诉我

## 2026-12-07 11:40:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> /spec 你想要的车次原图已经在本文件夹下的官网原图里了
> 我也把车次图附上了

## 2026-12-07 11:50:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> /spec 你说的目前缺 车次列表页 的原站截图请问是哪里

## 2026-12-07 12:00:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> /spec 如果目前不需要我提供1或告诉你你接着完成下一步
> 附：开发文档.docx、12306网站模仿与实现-项目说明与开发规划.docx、高级网页设计I 三级项目实验指导书.docx
> 严格按照评分标准规划

## 2026-12-07 13:20:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 在官方原图文件夹下的
> 作为对照参考，一定要照着这几个官方图去做
> （附：官网原图\官网1.png、官网2.png、车次1.png、车次2.png、车次3.png）

## 2026-12-07 12:39:51 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 在 Windows 上改进课程作业项目 c:\Users\lenovo\Desktop\24001010213-曹润贤 的首页。用户认为对照项目 c:\Users\lenovo\Desktop\gaoji-213caorunxian\12306-clone 的首页更好，要求把对照项目用到的图片资源全部拷贝过来，并参照其首页升级我们的首页。后端 Express 已在 http://localhost:213 运行，不要停止/重启，不改后端。
> 一、先看对照项目（只读，不要修改）：index.html、css/style.css、images、fonts、ziyuan，及用户截图。
> 二、复制图片资源：新建 frontend\images\official\，复制 12306-clone\images 全部文件与 ziyuan 中 link02~05、zgtlwx、zgtlwb、gongan、download、public；fonts 复制到 frontend\fonts\official\。
> 三、重做首页 frontend\index.html（保留现有功能与 ID）：Logo 改官方图片；6 张整幅轮播 + 左侧 420px 查询卡 + 6 个圆点，5 秒自动播放、悬停暂停、点击切换；服务入口改 svc-1~7 图片并用 line01 分隔；推广卡换官方插画；公告改三个 Tab + 两列列表，调用 /api/notices；热门车次保留；页脚友情链接与二维码换官方图片；新增右侧悬浮菜单。
> 四、CSS 只追加官方图片资源首页升级分段。
> 五、自测：node --check、接口 200/code=0、图片路径核对、无 http/CDN 外链、静态检查。不要 git 提交，不要动 .trae 与 backend。

## 2026-12-07 12:21:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> （补录）看一下现有运行情况，给出本地访问地址、全部页面链接与测试账号

## 2026-12-07 13:55:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> /spec `c:\Users\lenovo\Desktop\24001010213-曹润贤\12306网站模仿与实现-项目说明与开发规划.docx` `c:\Users\lenovo\Desktop\24001010213-曹润贤\高级网页设计I 三级项目实验指导书.docx` `c:\Users\lenovo\Desktop\24001010213-曹润贤\高级网页设计I 三级项目报告2026.doc` `c:\Users\lenovo\Desktop\24001010213-曹润贤\开发文档.docx`
> 请再次浏览我做的全部内容尤其是评分细则

## 2026-12-07 15:10:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 请访问 https://kyfw.12306.cn/otn/resources/login.html 这是官网的登录页面，我做成的如图一 这大相径庭区别太大了，将登录页面1比1复刻 你可以去官网那个链接扒代码，如果遇到图片，要浏览本文件夹下图片，不要无中生有自己生成图片

## 2026-12-07 15:35:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 做一比一模仿的时候一定要保留评分细节要求 比如说官网没用图形验证码但是指导书要求要用图形验证码 以指导书评分细节为首要任务其次再进行高精度模仿 `https://kyfw.12306.cn/otn/regist/init` 这是注册页面的官网链接，继续完成注册页面的高精度模仿

## 2026-12-07 16:00:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 你把车票页也高精度模仿一下 `https://kyfw.12306.cn/otn/leftTicket/init?linktypeid=dc` 链接是这个

## 2026-12-07 16:20:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> `https://www.12306.cn/index/index.html`是官网首页，把我的那个模仿首页再次对比一下，我发现官网没有热门车次，给我删掉

## 2026-12-07 16:35:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 个人中心界面的左上角是图一的图标，请改为图二的这个图标，去图库里面找并替换掉

## 2026-12-07 16:45:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 下来修复首页的这个，尤其是图一的学生，高铁/动车那个图标乱码了

## 2026-12-07 17:05:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 把中转换乘，退改签和第一个学生和高铁/中转没有框的bug修了 再在日期那个图标要求点一下要有如图的效果

## 2026-12-07 17:20:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 你检索一下把目前所有页面，左上角是图二的全部换成图一

## 2026-12-07 17:35:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 改反了，是全部改为图一那样式的

## 2026-12-07 17:55:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 把这个ai助手设置成一个醒目的图标 另外给我构思好如果没有乘车方案的情况 所以尽可能多给乘车方案和车次保证演示的时候不至于输几个都没有合适车次

## 2026-12-07 21:20:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 把这几个完善

## 2026-12-07 21:33:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 接着完善常用查询和订餐的

## 2026-12-07 21:39:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 图一是官网首页内的，图二是我们做成的
> 这就是4张图片而不是图片上面写文字
> 请从本文件夹下找到图片并替换
> 大小都为590x160

## 2026-12-07 21:43:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 图一图二展示的，请把首页这个大小规范为官方图显示的
> 图三是首页常用查询，正晚点查询类型的官方图标展示
> 是一个空心圆中的蓝色，改一下我的

## 2026-12-07 21:59:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 首页下面这几个严格按照官网，也就是我给你的这前六张图来做，尤其是那个更多的位置写法

## 2026-12-07 22:03:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 下来改这个图标

## 2026-12-07 22:11:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 下来改这些细节

## 2026-12-07 22:17:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 你这个黄色箭头改的不行，不如原来的甚至
> 你看见没，原图这里有两个线连着这个黄色箭头图标

## 2026-12-07 22:25:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 上面的明明是940x40啊，然后字体颜色你看准了啊，english 和我的12306右边有个蓝色角标记得

## 2026-12-07 22:31:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 150x40是会员服务，站车服务这些小模块的大小，注意他们后面也有小图标，大小是12x40，鼠标放上面它这个小图标从原来的指向下变为指向上
> 1200x450是大的轮播图的大小

## 2026-12-07 22:41:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 图一是最上面这个，大小也改一下，还有就是那个english和我的12306后面的小图标是浅蓝色的，并且注意字体大小也要1比1复刻，然后，登录注册这两个是黑色的字别忘了

## 2026-12-07 22:52:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 这个大小比例与官方1比1复刻

## 2026-12-07 22:56:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 车票后面这个小图标你对比一下，我感觉官方这个加粗呢
> 比例是12x40,1比1复刻

## 2026-12-07 23:00:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 注意此处搜索框位置是与前面12306图标下面对齐的，不是上对齐

## 2026-12-07 23:09:00 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 这样导致我与官网的对不齐啊，看起来上面空了几行，这需要解决吗

## 2026-12-08 16:09:52 | 大模型：DeepSeek-V4.1-Flash

提示词全文：

> 除了报告和视频暂时不做，其他的你提到的这些可能出现的问题和风险帮我解决
> git仓库地址：https://github.com/caorunxian/gaojiwangye.git
