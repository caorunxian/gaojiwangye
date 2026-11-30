/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-11-30 | 大模型：GLM
 */
// 数据库连接配置：凭据从 .env 读取，不写入代码
require('dotenv').config();
const mysql = require('mysql2/promise');

const cao_pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'cao_project',
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4'
});

module.exports = cao_pool;
