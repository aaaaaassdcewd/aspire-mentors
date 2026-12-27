/* Storage backend. On Netlify: Netlify Blobs (store "aspire", strong consistency).
   Elsewhere (local tests, old Vercel setup): @vercel/blob. Same small API either way. */
const onNetlify = typeof globalThis.Netlify !== 'undefined' || !!process.env.NETLIFY_BLOBS_CONTEXT || !!process.env.NETLIFY;

let implP;
const load = () => (implP ??= onNetlify ? netlifyImpl() : import('@vercel/blob'));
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
