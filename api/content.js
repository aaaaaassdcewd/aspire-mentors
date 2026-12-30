import { allUsers, bdg, getContent, allEvents, publicEvent, isUpcoming, parseBody, writeJSON, str, randomId, countryOf } from './_store.js';

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const [content, events, users] = await Promise.all([getContent(), allEvents(), allUsers().catch(() => [])]);
      const ambassadors = users.filter(u => u.badges?.ambassador).map(u => ({ name: u.name, role: u.role, program: u.program, city: u.city, country: u.role === 'mentor' ? countryOf(u) : 'KZ', badges: bdg(u) }));
      res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=120');
      return res.status(200).json({ content, events: events.filter(isUpcoming).map(e => publicEvent(e)), ambassadors });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
    const b = parseBody(req);
    if (b['bot-field']) return res.status(200).json({ ok: true });
    const msg = { name: str(b.name, 80), contact: str(b.contact, 120), topic: str(b.topic, 60) || 'Вопрос', text: str(b.text, 2000), createdAt: new Date().toISOString(), read: false };
    if (!msg.name || !msg.contact || msg.text.length < 3) return res.status(400).json({ error: 'Заполните имя, контакт и сообщение.' });
    await writeJSON(`messages/${msg.createdAt.replace(/[:.]/g, '-')}-${randomId(6)}.json`, msg, { allowOverwrite: false });
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Сервер не ответил, попробуйте ещё раз.' });
  }
}
