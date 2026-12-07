/**
 * OpsPilot Local Data Read Server
 * ─────────────────────────────────────────────────────────────────────────────
 * A tiny Node.js HTTP server (no extra dependencies) that reads directly from
 * the n8n SQLite database and exposes read-only API routes.
 *
 * Runs on port 3002. The Vite dev proxy maps /api/data → http://localhost:3002.
 * This keeps data inside localhost and avoids any CORS issues.
 *
 * Routes:
 *   GET  /decisions             — operations_decisions Data Table
 *   GET  /replenishment-requests — replenishment_requests Data Table
 *   GET  /audit-log             — audit_log Data Table
 *   GET  /outcomes              — operations_outcomes Data Table
 *   GET  /health                — liveness check
 *
 * Usage:
 *   node backend-reference/read-server.cjs
 */

'use strict';

const http = require('http');
const { DatabaseSync } = require('node:sqlite');

const PORT = 3002;
const DB_PATH = process.env.N8N_DB_PATH || 'C:/Users/PRIYANSHU/.n8n/database.sqlite';

// Data Table IDs → SQLite table names
const TABLES = {
  decisions:               'data_table_user_A7FbIqNQIwiifI2w',
  'replenishment-requests':'data_table_user_I0IRp7rRoPOkKZZj',
  'audit-log':             'data_table_user_NTgBB7BJVDIL4dP5',
  outcomes:                'data_table_user_x1NbwAuVVQ1vlqkR',
};

function openDb() {
  return new DatabaseSync(DB_PATH, { readOnly: true });
}

function json(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(body),
    'Access-Control-Allow-Origin': '*',
  });
  res.end(body);
}

function getTableRows(tableName, orderBy = 'id DESC') {
  const db = openDb();
  try {
    const rows = db.prepare(`SELECT * FROM "${tableName}" ORDER BY ${orderBy}`).all();
    return rows;
  } finally {
    db.close();
  }
}

const server = http.createServer((req, res) => {
  // Strip query string
  const path = req.url.split('?')[0].replace(/^\//, '');

  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET', 'Access-Control-Allow-Headers': 'Content-Type' });
    res.end();
    return;
  }

  if (req.method !== 'GET') {
    return json(res, 405, { error: 'Method not allowed' });
  }

  if (path === 'health') {
    return json(res, 200, { status: 'ok', port: PORT, tables: Object.keys(TABLES) });
  }

  const tableName = TABLES[path];
  if (!tableName) {
    return json(res, 404, { error: `Unknown route: /${path}`, available: Object.keys(TABLES) });
  }

  try {
    let rows = getTableRows(tableName);
    if (path === 'decisions') {
      rows = rows.map((row) => {
        const out = {
          ...row,
          Execution_status: row.Execution_status ?? row.Execution_statud,
        };
        if (
          out.Approval_status === 'AWAITING_APPROVAL' &&
          typeof out.action_id === 'string' &&
          out.action_id.startsWith('http')
        ) {
          out.resume_url = out.action_id;
          out.action_id = null;
        }
        return out;
      });
    }
    return json(res, 200, { data: rows, count: rows.length, table: path });
  } catch (err) {
    console.error(`[read-server] Error reading ${tableName}:`, err.message);
    return json(res, 500, { error: err.message });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[OpsPilot Read Server] Listening on http://localhost:${PORT}`);
  console.log(`[OpsPilot Read Server] DB: ${DB_PATH}`);
  console.log('[OpsPilot Read Server] Routes:', Object.keys(TABLES).map(k => `GET /${k}`).join(', '));
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`[read-server] Port ${PORT} already in use. Kill the existing process first.`);
  } else {
    console.error('[read-server] Server error:', err);
  }
  process.exit(1);
});

