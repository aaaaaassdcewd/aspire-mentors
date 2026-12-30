import { put, get, list, del as blobDel } from './_blob.js';
import { COUNTRIES } from './_countries.js';
import { timingSafeEqual, createHash, createHmac, scryptSync, randomBytes } from 'node:crypto';

export async function readJSON(pathname) {
  const r = await get(pathname, { access: 'private', useCache: false });
  if (!r || !r.stream) return null;
  const text = await new Response(r.stream).text();
  return { data: JSON.parse(text), etag: r.blob?.etag || r.headers?.get('etag') || null };
}
export const readData = p => readJSON(p).then(r => r?.data || null).catch(() => null);

/* ---------- indexes ----------
   Listing a folder and reading every file on each request burns Blob operations fast
   (that is what got the store suspended). Each folder below keeps one index file with
   all its records (chats: a short summary), so a page load is one or two reads. */
const INDEXED = ['users/', 'events/', 'messages/', 'chats/'];
const idxOf = p => INDEXED.find(x => p.startsWith(x));
const idxPath = prefix => `idx/${prefix.slice(0, -1)}.json`;
const REBUILD_MS = 6 * 3600e3, MEM_MS = 8000;
const mem = new Map();
const summarize = (prefix, d) => prefix !== 'chats/' ? d : {
  users: d.users, read: d.read || {}, count: (d.messages || []).length, updatedAt: d.updatedAt,
  last: d.messages?.length ? { from: d.messages.at(-1).from, text: String(d.messages.at(-1).text).slice(0, 120), at: d.messages.at(-1).at } : null,
  unreadFrom: Object.fromEntries((d.users || []).map(u => [u, (d.messages || []).filter(m => m.from !== u && m.at > (d.read?.[u] || '')).length])),
};
async function rawList(prefix) {
  const blobs = []; let cursor;
  do { const page = await list({ prefix, cursor, limit: 1000 }); blobs.push(...page.blobs); cursor = page.hasMore ? page.cursor : undefined; } while (cursor);
  return blobs.map(b => b.pathname).filter(p => p.endsWith('.json'));
}
async function buildIndex(prefix) {
  const paths = await rawList(prefix);
  const items = {};
  await Promise.all(paths.map(async p => { const d = await readData(p); if (d) items[p] = summarize(prefix, d); }));
  const idx = { builtAt: Date.now(), items };
  await put(idxPath(prefix), JSON.stringify(idx), { access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true });
  return idx;
}
export async function readIndex(prefix, fresh = false) {
  const m = mem.get(prefix);
  if (!fresh && m && Date.now() - m.at < MEM_MS) return m.idx;
  let idx = (await readJSON(idxPath(prefix)).catch(() => null))?.data;
  if (!idx || !idx.items || Date.now() - (idx.builtAt || 0) > REBUILD_MS) idx = await buildIndex(prefix);
  mem.set(prefix, { idx, at: Date.now() });
  return idx;
}
async function touchIndex(prefix, path, value) {
  for (let i = 0; i < 6; i++) {
    const cur = await readJSON(idxPath(prefix)).catch(() => null);
    if (!cur?.data?.items) { await buildIndex(prefix); mem.delete(prefix); return; }
    const idx = cur.data;
    if (value === undefined) delete idx.items[path]; else idx.items[path] = value;
    try {
      await put(idxPath(prefix), JSON.stringify(idx), { access: 'private', contentType: 'application/json', addRandomSuffix: false, ...(cur.etag ? { ifMatch: cur.etag } : { allowOverwrite: true }) });
      mem.set(prefix, { idx, at: Date.now() });
      return;
    } catch (e) { await new Promise(r => setTimeout(r, 60 + Math.random() * 240)); }
  }
  mem.delete(prefix);
  console.error('index update failed', prefix, path);
}
export async function del(path) {
  await blobDel(path);
  const pre = idxOf(path); if (pre) await touchIndex(pre, path, undefined).catch(e => console.error(e));
}

export async function listJSON(prefix) {
  if (INDEXED.includes(prefix)) {
    const idx = await readIndex(prefix);
    return Object.entries(idx.items).map(([path, d]) => ({ ...d, path }))
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  }
  const blobs = [];
  let cursor;
  do {
    const page = await list({ prefix, cursor, limit: 1000 });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  const out = await Promise.all(blobs.map(async b => {
    try { const r = await readJSON(b.pathname); return r ? { ...r.data, path: b.pathname } : null; }
    catch { return null; }
  }));
  return out.filter(Boolean).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export async function writeJSON(pathname, data, opts = {}) {
  const r = await put(pathname, JSON.stringify(data, null, 2), {
    access: 'private', contentType: 'application/json', addRandomSuffix: false, ...opts,
  });
  const pre = idxOf(pathname);
  if (pre) await touchIndex(pre, pathname, summarize(pre, data)).catch(e => console.error(e));
  return r;
}
export async function chatSummaries(uid) {
  const idx = await readIndex('chats/');
  return Object.entries(idx.items).filter(([p]) => p.includes(uid)).map(([path, s]) => ({ path, ...s }));
}

export function parseBody(req) {
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
  return b || {};
}

const sha = s => createHash('sha256').update(String(s)).digest();
export function checkPassword(pw) {
  const real = process.env.ADMIN_PASSWORD || '';
  if (!real || typeof pw !== 'string') return false;
  return timingSafeEqual(sha(pw), sha(real));
}

export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Almaty' });

/* ---------- accounts ---------- */
export const normEmail = e => String(e || '').trim().toLowerCase();
export const validEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 120;
export const uidFor = email => createHash('sha256').update('aspire:' + normEmail(email)).digest('hex').slice(0, 24);
export const userPath = uid => `users/${uid}.json`;

export function hashPassword(pw) {
  const salt = randomBytes(16).toString('hex');
  return `scrypt$${salt}$${scryptSync(pw, salt, 32).toString('hex')}`;
}
export function verifyPassword(pw, stored) {
  const [, salt, hex] = String(stored || '').split('$');
  if (!salt || !hex) return false;
  const a = scryptSync(String(pw), salt, 32), b = Buffer.from(hex, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

const key = () => sha('aspire-session:' + (process.env.SESSION_SECRET || process.env.BLOB_READ_WRITE_TOKEN || ''));
const b64 = s => Buffer.from(s).toString('base64url');
const COOKIE = 'aspire_s';
const MAX_AGE = 60 * 60 * 24 * 30;
// the standalone server over plain http (localhost, local network) needs cookies without the Secure flag
const SECURE = process.env.COOKIE_SECURE === '0' ? '' : ' Secure;';

export function setSession(res, uid, imp = false, by = '') {
  const age = imp ? 4 * 3600 : MAX_AGE;
  const p = { uid, exp: Date.now() + age * 1000 };
  if (imp) { p.imp = 1; if (/^[a-f0-9]{24}$/.test(by)) p.by = by; }
  const payload = b64(JSON.stringify(p));
  const sig = createHmac('sha256', key()).update(payload).digest('base64url');
  res.setHeader('Set-Cookie', `${COOKIE}=${payload}.${sig}; Path=/; HttpOnly;${SECURE} SameSite=Lax; Max-Age=${age}`);
}
export function clearSession(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly;${SECURE} SameSite=Lax; Max-Age=0`);
}
export function sessionUid(req) { return sessionInfo(req)?.uid || null; }
export function sessionInfo(req) {
  const raw = String(req.headers?.cookie || '').split(/;\s*/).find(c => c.startsWith(COOKIE + '='));
  if (!raw) return null;
  const [payload, sig] = raw.slice(COOKIE.length + 1).split('.');
  if (!payload || !sig) return null;
  const want = createHmac('sha256', key()).update(payload).digest();
  const got = Buffer.from(sig, 'base64url');
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const p = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return p.exp > Date.now() && /^[a-f0-9]{24}$/.test(p.uid) ? p : null;
  } catch { return null; }
}
export async function currentUser(req) {
  const info = sessionInfo(req);
  if (!info) return null;
  const u = await readData(userPath(info.uid));
  return u ? { ...u, id: info.uid, imp: !!info.imp, by: info.by || '' } : null;
}
export const isAdmin = u => !!u && (u.role === 'admin' || u.admin === true);
export const ADMIN_LOGIN = 'admin';
/* who is acting as admin for this request: an admin account, or the admin behind an impersonation */
export async function adminFromSession(req) {
  const info = sessionInfo(req);
  if (!info) return null;
  const id = info.imp ? info.by : info.uid;
  if (!id) return null;
  const u = await readData(userPath(id));
  return isAdmin(u) ? { ...u, id } : null;
}

/* ---------- profile fields ---------- */
export const FIELDS = {
  team: ['name', 'program', 'number', 'school', 'city', 'coach', 'phone', 'telegram', 'members', 'exp', 'help', 'langs', 'want', 'note'],
  mentor: ['name', 'country', 'program', 'mentor_for', 'number', 'city', 'langs', 'format', 'slots', 'skills', 'awards', 'phone', 'telegram', 'contact'],
};
export const REQUIRED = {
  team: ['name', 'program', 'school', 'city', 'coach', 'phone'],
  mentor: ['name', 'country', 'mentor_for'],
};
const clean = v => Array.isArray(v) ? v.slice(0, 10).map(x => String(x).trim().slice(0, 60)).filter(Boolean) : String(v ?? '').trim().slice(0, 600);
export function pickProfile(role, body) {
  const o = {};
  for (const f of FIELDS[role]) if (body[f] != null && body[f] !== '' && !(Array.isArray(body[f]) && !body[f].length)) o[f] = clean(body[f]);
  if (o.slots) o.slots = String(Math.min(10, Math.max(1, parseInt(o.slots, 10) || 1)));
  if (o.telegram) o.telegram = o.telegram.replace(/^https?:\/\/(www\.)?t(elegram)?\.me\//i, '').replace(/^@/, '').replace(/[^\w]/g, '').slice(0, 32);
  if (!o.telegram) delete o.telegram;
  if (o.country && !COUNTRIES.has(o.country)) delete o.country;
  // countries the team would like a mentor from; no list = any country
  if (role === 'team') { delete o.want; const w = [...new Set(Array.isArray(body.want) ? body.want.map(String) : [])].filter(c => COUNTRIES.has(c)); if (w.length) o.want = w; }
  if (role === 'mentor') {
    // the short sign-up form does not ask for these: fill in sensible values, editable in the profile
    if (!o.program && o.mentor_for) o.program = o.mentor_for.length > 1 ? 'FLL + FTC' : o.mentor_for[0];
    if (!o.format && o.country) o.format = o.country === 'KZ' ? 'Офлайн и онлайн' : 'Только онлайн';
    if (!o.slots) o.slots = '2';
  }
  return o;
}
export const missingField = (role, o) => REQUIRED[role].find(f => !o[f] || (Array.isArray(o[f]) && !o[f].length))
  || (role === 'mentor' && !o.phone && !o.telegram && !o.contact ? 'any_contact' : undefined);

/* accounts created before countries were added are all from Kazakhstan */
export const countryOf = u => u?.country || 'KZ';

export function forOf(m) {
  if (Array.isArray(m.mentor_for) && m.mentor_for.length) return m.mentor_for;
  const p = String(m.program || '');
  return p.includes('+') ? ['FLL Challenge', 'FTC'] : p === 'FTC' ? ['FTC'] : ['FLL Challenge'];
}

/* public views */
export const bdg = u => ({ certified: !!u?.badges?.certified, ambassador: !!u?.badges?.ambassador, star: !!u?.badges?.star });

export const publicMentor = (m, taken) => ({
  id: m.id, name: m.name, program: m.program, mentor_for: forOf(m), number: m.number, city: m.city, country: countryOf(m), langs: m.langs || [],
  format: m.format, slots: m.slots || '2', taken, skills: m.skills || [], awards: m.awards, contact: m.contact,
  phone: m.phone, telegram: m.telegram, badges: bdg(m), createdAt: m.createdAt,
});
export const publicTeam = t => ({
  id: t.id, name: t.name, program: t.program || 'FLL Challenge', number: t.number, school: t.school,
  city: t.city, members: t.members, exp: t.exp, help: t.help || [], langs: t.langs || [], want: t.want || [], hasMentor: t.request?.status === 'accepted', badges: bdg(t), createdAt: t.createdAt,
});
export const ownView = u => { const { passHash, path, by, ...rest } = u; return u.role === 'mentor' ? { ...rest, country: countryOf(u) } : rest; };

export async function allUsers() {
  const list = await listJSON('users/');
  return list.map(u => ({ ...u, id: u.path.replace(/^users\//, '').replace(/\.json$/, '') }));
}

export const randomId = (n = 10) => randomBytes(n).toString('hex').slice(0, n);
export function tempPassword() {
  const a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(randomBytes(10), b => a[b % a.length]).join('');
}
export const str = (v, n = 600) => String(v ?? '').trim().slice(0, n);

/* site content (editable in admin) */
export const DEFAULT_CONTENT = {
  about: {
    lead: 'Aspire — проект робототехнической команды Aspire FTC из Астаны для школ «Келешек мектебі».',
    text: 'Мы помогаем командам FIRST LEGO League Challenge и FIRST Tech Challenge найти опытных наставников. Менторы — команды и тренеры, которые уже прошли сезоны и готовы делиться опытом: как собрать и запрограммировать робота, подготовить Innovation Project и показать Core Values на соревнованиях.\n\nКроме наставничества мы проводим мастер-классы и помогаем открывать кружки робототехники в школах.',
    points: [
      { t: 'Наставничество', d: 'Каждая команда выбирает ментора под свою программу и задачи.' },
      { t: 'Мастер-классы', d: 'Открытые занятия по роботу, коду, проекту и Core Values.' },
      { t: 'Сообщество', d: 'Команды FLL и FTC видят друг друга и обмениваются опытом.' },
    ],
  },
  team: [],
  faq: [
    { q: 'Кто может зарегистрироваться?', a: 'Команды FLL Challenge и FTC из школ «Келешек мектебі», а также опытные команды и наставники, которые хотят стать менторами.' },
    { q: 'Можно стать ментором из другой страны?', a: 'Да. Выберите свою страну при регистрации. С командами можно заниматься онлайн, а в кабинете есть чат.' },
    { q: 'Как выбрать ментора?', a: 'Войдите в кабинет, откройте вкладку «Найти ментора» и нажмите «Выбрать ментором». Ментор увидит запрос и подтвердит его.' },
    { q: 'Я зарегистрировался ментором, но меня нет в списке', a: 'Профиль ментора сначала проверяют организаторы. После одобрения команды увидят вас в кабинете.' },
    { q: 'Кто видит телефон команды?', a: 'Только организаторы и тот ментор, которому команда отправила запрос.' },
    { q: 'Забыл пароль. Что делать?', a: 'Напишите нам через форму в разделе «Контакты» с email, на который зарегистрирован аккаунт. Организаторы выдадут временный пароль.' },
  ],
  contacts: { instagram: '', telegram: '', email: '', phone: '', city: 'Астана' },
};
export async function getContent() {
  const c = await readData('content/site.json');
  return { ...DEFAULT_CONTENT, ...(c || {}), about: { ...DEFAULT_CONTENT.about, ...(c?.about || {}) }, contacts: { ...DEFAULT_CONTENT.contacts, ...(c?.contacts || {}) } };
}
export function cleanContent(b) {
  const arr = (a, n) => (Array.isArray(a) ? a : []).slice(0, n);
  return {
    about: {
      lead: str(b?.about?.lead, 300), text: str(b?.about?.text, 3000),
      points: arr(b?.about?.points, 6).map(p => ({ t: str(p.t, 60), d: str(p.d, 240) })).filter(p => p.t),
    },
    team: arr(b?.team, 24).map(p => ({ name: str(p.name, 80), role: str(p.role, 80), bio: str(p.bio, 300) })).filter(p => p.name),
    faq: arr(b?.faq, 30).map(p => ({ q: str(p.q, 200), a: str(p.a, 1200) })).filter(p => p.q && p.a),
    contacts: Object.fromEntries(['instagram', 'telegram', 'email', 'phone', 'city'].map(k => [k, str(b?.contacts?.[k], 120)])),
  };
}

/* events */
export async function allEvents() {
  const list = await listJSON('events/');
  return list.sort((a, b) => String(a.date).localeCompare(String(b.date)));
}
export const publicEvent = (e, uid) => ({
  id: e.id, title: e.title, date: e.date, place: e.place, desc: e.desc, program: e.program || 'Все',
  capacity: e.capacity || 0, count: (e.signups || []).length, going: !!uid && (e.signups || []).some(s => s.uid === uid),
});
export const isUpcoming = e => String(e.date || '') >= new Date(Date.now() - 6 * 3600e3).toISOString().slice(0, 16);

/* chat */
export const chatPath = (a, b) => `chats/${[a, b].sort().join('_')}.json`;
export function canChat(u1, u2) {
  if (!u1 || !u2 || u1.id === u2.id) return false;
  const roles = [u1.role, u2.role].sort().join();
  if (roles !== 'mentor,team') return false;
  const mentor = u1.role === 'mentor' ? u1 : u2;
  return mentor.approved === true;
}

/* ---------- whole-database backup (owner only) ---------- */
const BACKUP_DIRS = ['users/', 'teams/', 'mentors/', 'events/', 'messages/', 'chats/', 'content/', 'stats/'];
const BACKUP_PATH = /^((users|teams|mentors|events|messages|chats)\/[\w-]+|content\/site|stats\/visits)\.json$/;
export async function exportDb() {
  const files = {};
  for (const dir of BACKUP_DIRS) {
    for (const p of await rawList(dir)) {
      if (!BACKUP_PATH.test(p)) continue;
      const r = await readJSON(p); // a failed read must fail the export, not drop a record silently
      if (r?.data && r.data.role !== 'admin') files[p] = r.data;
    }
  }
  return { app: 'aspire', version: 1, exportedAt: new Date().toISOString(), files };
}
/* Adds the records that are missing here; records that already exist are never overwritten. */
export async function importDb(dump) {
  if (dump?.app !== 'aspire' || !dump.files || typeof dump.files !== 'object') throw new Error('format');
  const all = Object.entries(dump.files);
  const ok = all.filter(([p, d]) => BACKUP_PATH.test(p) && d && typeof d === 'object' && !Array.isArray(d) && d.role !== 'admin');
  const added = [], skipped = [];
  for (const [p, d] of ok) {
    const cur = await readJSON(p);
    if (p === 'stats/visits.json' && cur?.data && (cur.data.total || 0) < (d.total || 0)) {
      await put(p, JSON.stringify(d), { access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true });
      added.push(p); continue;
    }
    if (cur?.data) { skipped.push(p); continue; }
    await put(p, JSON.stringify(d, null, 2), { access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: false });
    added.push(p);
  }
  for (const pre of INDEXED) { mem.delete(pre); await buildIndex(pre); }
  const users = l => l.filter(p => p.startsWith('users/')).length;
  return { added: added.length, skipped: skipped.length, rejected: all.length - ok.length, usersAdded: users(added), usersSkipped: users(skipped) };
}
