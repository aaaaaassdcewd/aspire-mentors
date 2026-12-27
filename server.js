/* Aspire — standalone server: the whole site plus its database in one folder.
   Run:  node server.js        (Node.js 18 or newer, nothing to install)
   Data: every account, chat and event is a JSON file in ./data — back it up by copying the folder.
   Settings: config.json (created on first start) — port, admin password. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { randomBytes } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const CONFIG = path.join(ROOT, 'config.json');

let cfg = {}, firstRun = false;
try { cfg = JSON.parse(fs.readFileSync(CONFIG, 'utf8')); } catch { firstRun = true; }
cfg = {
  port: 3000,
  adminPassword: 'Aspire-' + randomBytes(6).toString('base64url'),
  sessionSecret: randomBytes(24).toString('hex'),
  https: false,
  ...cfg,
};
try { fs.writeFileSync(CONFIG, JSON.stringify(cfg, null, 2)); } catch {}

process.env.ASPIRE_DATA_DIR = process.env.ASPIRE_DATA_DIR || path.join(ROOT, 'data');
process.env.ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || cfg.adminPassword;
process.env.SESSION_SECRET = process.env.SESSION_SECRET || cfg.sessionSecret;
process.env.COOKIE_SECURE = (process.env.HTTPS || cfg.https) ? '1' : '0';
const PORT = Number(process.env.PORT || cfg.port || 3000);

const ROUTES = {};
for (const name of ['admin', 'auth', 'chat', 'content', 'me', 'stats', 'visit']) {
  ROUTES[name] = (await import(pathToFileURL(path.join(ROOT, 'api', name + '.js')).href)).default;
}

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ico': 'image/x-icon', '.json': 'application/json',
};
const PUBLIC = new Set(fs.readdirSync(ROOT).filter(f => TYPES[path.extname(f)] && !['server.js', 'config.json', 'package.json'].includes(f)));

async function api(req, res, name, url) {
  const handler = ROUTES[name];
  if (!handler) { res.writeHead(404, { 'Content-Type': 'application/json' }); return res.end('{"error":"not found"}'); }
  let raw = '';
  for await (const c of req) { raw += c; if (raw.length > 1e6) { res.writeHead(413); return res.end(); } }
  let body; try { body = raw ? JSON.parse(raw) : undefined; } catch { body = raw; }
  let status = 200, sent = false;
  const out = {
    status(c) { status = c; return out; },
    setHeader(k, v) { res.setHeader(k, v); return out; },
    json(o) { if (sent) return out; sent = true; res.statusCode = status; res.setHeader('Content-Type', 'application/json; charset=utf-8'); if (!res.hasHeader('Cache-Control')) res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(o)); return out; },
  };
  try { await handler({ method: req.method, headers: req.headers, query: Object.fromEntries(url.searchParams), body }, out); }
  catch (e) { console.error(e); if (!sent) { res.statusCode = 500; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end('{"error":"Сервер не ответил, попробуйте ещё раз."}'); } }
  if (!sent && !res.writableEnded) res.end();
}

function file(res, name, status = 200) {
  const f = path.join(ROOT, name);
  res.writeHead(status, {
    'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream',
    'Cache-Control': /\.(png|webp|svg)$/.test(f) ? 'public, max-age=86400' : 'no-cache',
    'X-Content-Type-Options': 'nosniff',
  });
  fs.createReadStream(f).pipe(res);
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/')) return api(req, res, url.pathname.slice(5).replace(/\/+$/, ''), url);
  let name = decodeURIComponent(url.pathname).replace(/^\/+/, '').replace(/\/+$/, '');
  if (!name) name = 'index.html';
  if (!path.extname(name)) name += '.html';
  if (PUBLIC.has(name)) return file(res, name);
  if (name.endsWith('.html') && PUBLIC.has(name.replace(/\.html$/, '') + '.html')) return file(res, name);
  res.writeHead(302, { Location: '/' }); res.end();
}).listen(PORT, () => {
  const lan = Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => `http://${i.address}:${PORT}`);
  console.log('\n  Aspire запущен!');
  console.log(`  На этом компьютере:  http://localhost:${PORT}`);
  for (const l of lan) console.log(`  В вашей сети (телефон по Wi-Fi):  ${l}`);
  console.log(firstRun ? `  Вход для админа: логин admin, пароль ${cfg.adminPassword}  (сохранён в config.json, его можно поменять)` : `  Вход для админа: логин admin, пароль из config.json`);
  console.log('  База данных: папка data рядом с server.js\n  Чтобы остановить — закройте это окно или нажмите Ctrl+C.\n');
});
