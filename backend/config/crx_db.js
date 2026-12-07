/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 */
// SQLite 连接（Node 内置 node:sqlite，单文件数据库，开启 WAL 与外键）
const path = require('path');
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');

const crx_db_path = path.join(__dirname, '..', 'db', 'crx.db');
fs.mkdirSync(path.dirname(crx_db_path), { recursive: true });

const crx_db = new DatabaseSync(crx_db_path);
crx_db.exec('PRAGMA journal_mode = WAL;');
crx_db.exec('PRAGMA foreign_keys = ON;');

module.exports = crx_db;
module.exports.crx_db_path = crx_db_path;
