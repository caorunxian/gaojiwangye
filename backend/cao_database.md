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
