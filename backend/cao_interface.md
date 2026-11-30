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
