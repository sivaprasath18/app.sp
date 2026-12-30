const fs = require('fs');
const path = require('path');
const config = require('./config');
const sqliteSchema = require('./schema-sqlite');

let sqliteDb = null;
let mysqlPool = null;
let activeClient = config.dbClient;

function ensureDir(filePath) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

async function initDb() {
  if (activeClient === 'mysql') {
    try {
      const mysql = require('mysql2/promise');
      mysqlPool = mysql.createPool({
        host: config.mysql.host,
        port: config.mysql.port,
        user: config.mysql.user,
        password: config.mysql.password,
        database: config.mysql.database,
        waitForConnections: true,
        connectionLimit: 10,
        charset: 'utf8mb4',
      });
      await mysqlPool.query('SELECT 1');
      console.log(`[DB] Connected to MySQL database "${config.mysql.database}" at ${config.mysql.host}:${config.mysql.port}`);
      return;
    } catch (err) {
      console.warn(`[DB] MySQL connection failed (${err.message}). Falling back to built-in SQLite.`);
      activeClient = 'sqlite';
    }
  }

  ensureDir(config.sqlitePath);
  const { DatabaseSync } = require('node:sqlite');
  sqliteDb = new DatabaseSync(config.sqlitePath);
  sqliteDb.exec('PRAGMA foreign_keys = ON;');
  sqliteDb.exec('PRAGMA journal_mode = WAL;');
  sqliteDb.exec(sqliteSchema);
  console.log(`[DB] Connected to SQLite database at ${config.sqlitePath}`);
}

function normalizeParams(params = []) {
  return params.map((p) => {
    if (p === undefined) return null;
    if (typeof p === 'boolean') return p ? 1 : 0;
    return p;
  });
}

async function query(sql, params = []) {
  const safeParams = normalizeParams(params);
  if (activeClient === 'mysql' && mysqlPool) {
    const [rows] = await mysqlPool.execute(sql, safeParams);
    return rows;
  }
  const stmt = sqliteDb.prepare(sql);
  return stmt.all(...safeParams);
}

async function get(sql, params = []) {
  const rows = await query(sql, params);
  return rows[0] || null;
}

async function run(sql, params = []) {
  const safeParams = normalizeParams(params);
  if (activeClient === 'mysql' && mysqlPool) {
    const [result] = await mysqlPool.execute(sql, safeParams);
    return { insertId: result.insertId, changes: result.affectedRows };
  }
  const stmt = sqliteDb.prepare(sql);
  const result = stmt.run(...safeParams);
  return { insertId: Number(result.lastInsertRowid), changes: Number(result.changes) };
}

function getClientName() {
  return activeClient;
}

function safeJsonParse(value, fallback = []) {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function nowIso() {
  return new Date().toISOString().slice(0, 19).replace('T', ' ');
}

module.exports = {
  initDb,
  query,
  get,
  run,
  getClientName,
  safeJsonParse,
  nowIso,
};
