/* Storage backend. On Netlify: Netlify Blobs (store "aspire", strong consistency).
   Elsewhere (local tests, old Vercel setup): @vercel/blob. Same small API either way. */
const dataDir = process.env.ASPIRE_DATA_DIR || '';
const onNetlify = !dataDir && (typeof globalThis.Netlify !== 'undefined' || !!process.env.NETLIFY_BLOBS_CONTEXT || !!process.env.NETLIFY);

let implP;
const load = () => (implP ??= dataDir ? fileImpl() : onNetlify ? netlifyImpl() : import('@vercel/blob'));

/* Local database: every record is a JSON file inside ASPIRE_DATA_DIR (the standalone server).
   Writes go through one queue, so "only if unchanged" checks are exact. */
async function fileImpl() {
  const fs = await import('node:fs/promises');
  const path = await import('node:path');
  const { createHash } = await import('node:crypto');
  const root = path.resolve(dataDir);
  await fs.mkdir(root, { recursive: true });
  const full = p => {
    const f = path.resolve(root, String(p));
    if (!f.startsWith(root + path.sep)) throw new Error('bad path');
    return f;
  };
  const tag = t => '"' + createHash('sha1').update(t).digest('hex') + '"';
  let q = Promise.resolve();
  const serial = fn => { const r = q.then(fn, fn); q = r.catch(() => {}); return r; };
  const read = async f => { try { return await fs.readFile(f, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } };
  return {
    put: (pathname, body, opts = {}) => serial(async () => {
      const f = full(pathname), cur = await read(f);
      if (opts.ifMatch && (cur == null || tag(cur) !== opts.ifMatch)) throw new Error('precondition');
      if (!opts.ifMatch && opts.allowOverwrite === false && cur != null) throw new Error('exists');
      await fs.mkdir(path.dirname(f), { recursive: true });
      const tmp = f + '.' + process.pid + '.tmp';
      await fs.writeFile(tmp, String(body));
      await fs.rename(tmp, f);
      return { pathname };
    }),
    async get(pathname) {
      const t = await read(full(pathname));
      return t == null ? null : { stream: new Response(t).body, blob: { etag: tag(t) }, headers: new Headers() };
    },
    async list({ prefix = '' } = {}) {
      const out = [];
      const walk = async (dir, rel) => {
        let ents; try { ents = await fs.readdir(dir, { withFileTypes: true }); } catch { return; }
        for (const e of ents) {
          const r = rel ? rel + '/' + e.name : e.name;
          if (e.isDirectory()) await walk(path.join(dir, e.name), r);
          else if (!e.name.endsWith('.tmp')) out.push(r);
        }
      };
      const base = prefix.includes('/') ? prefix.slice(0, prefix.lastIndexOf('/')) : '';
      await walk(base ? full(base) : root, base);
      return { blobs: out.filter(p => p.startsWith(prefix)).map(pathname => ({ pathname })), hasMore: false };
    },
    del: pathname => serial(async () => { await fs.rm(full(pathname), { force: true }); }),
  };
}
async function netlifyImpl() {
  const { getStore } = await import('@netlify/blobs');
  let store;
  const s = () => (store ??= getStore({ name: 'aspire', consistency: 'strong' }));
  return {
    async put(pathname, body, opts = {}) {
      const o = {};
      if (opts.ifMatch) o.onlyIfMatch = opts.ifMatch;
      else if (opts.allowOverwrite === false) o.onlyIfNew = true;
      const r = await s().set(pathname, body, o);
      if ((o.onlyIfMatch || o.onlyIfNew) && r && r.modified === false) throw new Error(o.onlyIfNew ? 'exists' : 'precondition');
      return { pathname };
    },
    async get(pathname) {
      const r = await s().getWithMetadata(pathname, { type: 'text' });
      if (!r || r.data == null) return null;
      return { stream: new Response(r.data).body, blob: { etag: r.etag }, headers: new Headers() };
    },
    async list({ prefix } = {}) {
      const { blobs } = await s().list({ prefix });
      return { blobs: blobs.map(b => ({ pathname: b.key })), hasMore: false };
    },
    async del(pathname) { await s().delete(pathname); },
  };
}
export const put = async (...a) => (await load()).put(...a);
export const get = async (...a) => (await load()).get(...a);
export const list = async (...a) => (await load()).list(...a);
export const del = async (...a) => (await load()).del(...a);
