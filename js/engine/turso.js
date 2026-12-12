// Optional Turso/libSQL persistence adapter using the native HTTP pipeline API.

import { createCredentialFreeSave, migrateSave } from './storage.js';

export function normaliseTursoUrl(value) {
  let url = String(value || '').trim();
  if (!url) throw new Error('Turso database URL is required.');
  if (url.startsWith('libsql://')) url = `https://${url.slice('libsql://'.length)}`;
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:') throw new Error('Turso URL must use https:// or libsql://.');
  parsed.hash = '';
  parsed.search = '';
  parsed.pathname = parsed.pathname.replace(/\/+$/, '');
  if (!parsed.pathname.endsWith('/v2/pipeline')) {
    parsed.pathname = `${parsed.pathname}/v2/pipeline`.replace(/\/+/g, '/');
  }
  return parsed.toString();
}

function sqlString(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

async function pipeline(url, token, requests) {
  if (!token) throw new Error('Turso auth token is required.');
  const response = await fetch(normaliseTursoUrl(url), {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token.trim()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ requests }),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`Turso request failed (${response.status})${detail ? `: ${detail.slice(0, 160)}` : ''}`);
  }
  return response.json();
}

function extractTextRows(payload) {
  const rows = [];
  const visit = (value) => {
    if (typeof value === 'string') {
      rows.push(value);
      return;
    }
    if (Array.isArray(value)) {
      for (const item of value) visit(item);
      return;
    }
    if (value && typeof value === 'object') {
      if (typeof value.value === 'string') {
        rows.push(value.value);
        return;
      }
      for (const item of Object.values(value)) visit(item);
    }
  };
  visit(payload);
  return rows;
}

export async function testTursoConnection(url, token) {
  await pipeline(url, token, [{
    type: 'execute',
    stmt: { sql: 'SELECT 1 AS foothold_connection_test' },
  }]);
  return true;
}

export async function ensureTursoSaveTable(url, token) {
  await pipeline(url, token, [{
    type: 'execute',
    stmt: {
      sql: 'CREATE TABLE IF NOT EXISTS foothold_saves (id TEXT PRIMARY KEY, save_json TEXT NOT NULL, updated_at TEXT NOT NULL)',
    },
  }]);
}

function extractAffectedRowCount(payload) {
  let count = null;
  const visit = (value) => {
    if (count !== null || !value || typeof value !== 'object') return;
    if (Object.prototype.hasOwnProperty.call(value, 'affected_row_count')) {
      const numeric = Number(value.affected_row_count);
      if (Number.isFinite(numeric)) count = numeric;
    }
    if (count === null) {
      for (const item of Object.values(value)) visit(item);
    }
  };
  visit(payload);
  return count;
}

export async function writeTursoSave(url, token, save) {
  await ensureTursoSaveTable(url, token);
  const json = JSON.stringify(createCredentialFreeSave(save));
  const cleanSave = createCredentialFreeSave(save);
  const now = new Date().toISOString();
  const payload = await pipeline(url, token, [{
    type: 'execute',
    stmt: {
      sql: `INSERT INTO foothold_saves (id, save_json, updated_at) VALUES ('default', ${sqlString(json)}, ${sqlString(now)}) ON CONFLICT(id) DO UPDATE SET save_json=excluded.save_json, updated_at=excluded.updated_at WHERE CAST(json_extract(excluded.save_json, '$.updatedAt') AS INTEGER) > CAST(json_extract(foothold_saves.save_json, '$.updatedAt') AS INTEGER)`,
    },
  }]);
  const affected = extractAffectedRowCount(payload);
  return affected === null ? cleanSave.updatedAt >= 0 : affected > 0;
}

export async function loadTursoSave(url, token) {
  await ensureTursoSaveTable(url, token);
  const payload = await pipeline(url, token, [{
    type: 'execute',
    stmt: { sql: "SELECT save_json FROM foothold_saves WHERE id = 'default' LIMIT 1" },
  }]);
  const textRows = extractTextRows(payload);
  const saveJson = textRows.find((value) => {
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === 'object' && Object.prototype.hasOwnProperty.call(parsed, 'version');
    } catch {
      return false;
    }
  });
  return saveJson ? migrateSave(JSON.parse(saveJson)) : null;
}
