import { currentUser, readJSON, readData, writeJSON, parseBody, userPath, chatPath, canChat, str, chatSummaries, allUsers } from './_store.js';

const MAX = 500;
const idOk = s => /^[a-f0-9]{24}$/.test(String(s || ''));


export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const me = await currentUser(req);
    if (!me) return res.status(401).json({ error: 'auth' });

    if (req.method === 'GET') {
      const other = String(req.query?.with || '');
      if (other) {
        if (!idOk(other)) return res.status(400).json({ error: 'Собеседник не найден.' });
        const u = await readData(userPath(other));
        if (!u) return res.status(404).json({ error: 'Собеседник не найден.' });
        const p = chatPath(me.id, other);
        const cur = await readJSON(p).catch(() => null);
        const c = cur?.data || { messages: [] };
        const last = c.messages.at(-1);
        if (cur && last && last.from !== me.id && (c.read?.[me.id] || '') < last.at) {
          c.read = { ...(c.read || {}), [me.id]: last.at };
          await writeJSON(p, c, cur.etag ? { ifMatch: cur.etag } : { allowOverwrite: true }).catch(() => {});
        }
        return res.status(200).json({
          other: { id: other, name: u.name, role: u.role, program: u.program, telegram: u.telegram, phone: u.role === 'mentor' || u.request?.mentorId === me.id ? u.phone : undefined },
          canWrite: canChat({ ...me }, { ...u, id: other }),
          messages: c.messages.map(m => ({ mine: m.from === me.id, text: m.text, at: m.at })),
        });
      }
      const [sums, users] = await Promise.all([chatSummaries(me.id), allUsers()]);
      const byId = Object.fromEntries(users.map(u => [u.id, u]));
      const chats = sums.filter(s => s.last).map(s => {
        const oid = s.path.replace('chats/', '').replace('.json', '').split('_').find(x => x !== me.id);
        const u = byId[oid];
        return { id: oid, name: u?.name || 'Аккаунт удалён', role: u?.role, last: { text: s.last.text, at: s.last.at, mine: s.last.from === me.id }, unread: s.unreadFrom?.[me.id] || 0 };
      }).sort((a, b) => b.last.at.localeCompare(a.last.at));
      return res.status(200).json({ chats, unread: chats.reduce((n, c) => n + c.unread, 0) });
    }

    if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
    const b = parseBody(req);
    const to = String(b.to || ''), text = str(b.text, 2000);
    if (!idOk(to)) return res.status(400).json({ error: 'Собеседник не найден.' });
    if (!text) return res.status(400).json({ error: 'Пустое сообщение.' });
    const u = await readData(userPath(to));
    if (!u || !canChat(me, { ...u, id: to })) return res.status(403).json({ error: 'Писать можно только между командой и одобренным ментором.' });
    const p = chatPath(me.id, to);
    for (let i = 0; i < 4; i++) {
      const cur = await readJSON(p).catch(() => null);
      const c = cur?.data || { users: [me.id, to].sort(), messages: [], read: {}, createdAt: new Date().toISOString() };
      const at = new Date().toISOString();
      c.messages = [...c.messages, { from: me.id, text, at }].slice(-MAX);
      c.read = { ...(c.read || {}), [me.id]: at };
      c.updatedAt = at;
      try {
        await writeJSON(p, c, cur?.etag ? { ifMatch: cur.etag } : { allowOverwrite: false });
        return res.status(200).json({ ok: true });
      } catch (e) { if (i === 3) throw e; await new Promise(r => setTimeout(r, 100 + Math.random() * 200)); }
    }
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Сервер не ответил, попробуйте ещё раз.' });
  }
}
