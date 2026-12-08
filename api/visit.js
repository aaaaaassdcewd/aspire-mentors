import { readJSON, writeJSON, today } from './_store.js';

const PATH = 'stats/visits.json';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const day = today();
  for (let i = 0; i < 4; i++) {
    try {
      const cur = await readJSON(PATH).catch(() => null);
      const data = cur?.data || { total: 0, days: {} };
      data.total = (data.total || 0) + 1;
      data.days = data.days || {};
      data.days[day] = (data.days[day] || 0) + 1;
      if (cur?.etag) await writeJSON(PATH, data, { ifMatch: cur.etag });
      else await writeJSON(PATH, data, { allowOverwrite: false });
      return res.status(200).json({ ok: true });
    } catch (e) {
      if (i === 3) { console.error(e); return res.status(200).json({ ok: false }); }
      await new Promise(r => setTimeout(r, 80 + Math.random() * 200));
    }
  }
}
