/* One Netlify function serves every /api/* route with the same handlers the site always used
   (req.method / req.headers / req.query / req.body in, res.status().json() out). */
import admin from '../../api/admin.js';
import auth from '../../api/auth.js';
import chat from '../../api/chat.js';
import content from '../../api/content.js';
import me from '../../api/me.js';
import stats from '../../api/stats.js';
import visit from '../../api/visit.js';
import { SITE_OPEN } from '../../site-switch.js';

const ROUTES = { admin, auth, chat, content, me, stats, visit };

export default async (request) => {
  if (!SITE_OPEN) return Response.json({ error: 'Сайт обновляется. Мы скоро вернёмся.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  const url = new URL(request.url);
  const name = url.pathname.replace(/^\/api\//, '').replace(/\/+$/, '');
  const handler = ROUTES[name];
  if (!handler) return Response.json({ error: 'not found' }, { status: 404 });
  let body;
  if (!['GET', 'HEAD'].includes(request.method)) {
    const text = await request.text();
    try { body = text ? JSON.parse(text) : undefined; } catch { body = text; }
  }
  const req = {
    method: request.method,
    headers: Object.fromEntries(request.headers),
    query: Object.fromEntries(url.searchParams),
    body,
  };
  let status = 200, payload = null;
  const headers = new Headers();
  const res = {
    status(c) { status = c; return res; },
    setHeader(k, v) { if (String(k).toLowerCase() === 'set-cookie') headers.append('Set-Cookie', v); else headers.set(k, v); return res; },
    json(o) { payload = o; return res; },
  };
  try { await handler(req, res); }
  catch (e) { console.error(e); return Response.json({ error: 'Сервер не ответил, попробуйте ещё раз.' }, { status: 500 }); }
  headers.set('Content-Type', 'application/json; charset=utf-8');
  if (!headers.has('Cache-Control')) headers.set('Cache-Control', 'no-store');
  return new Response(payload == null ? '{}' : JSON.stringify(payload), { status, headers });
};

export const config = { path: '/api/*' };
