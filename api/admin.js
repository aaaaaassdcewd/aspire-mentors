import {
  listJSON, readJSON, readData, writeJSON, del, parseBody, checkPassword, allUsers, ownView,
  hashPassword, tempPassword, getContent, cleanContent, allEvents, str, randomId,
} from './_store.js';

const okPath = (p, prefixes) => new RegExp(`^(${prefixes})\\/[\\w.\\-]+\\.json$`).test(p);

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const body = parseBody(req);
  if (!checkPassword(body.password)) {
    await new Promise(r => setTimeout(r, 600));
    return res.status(401).json({ error: 'auth' });
  }
  const path = String(body.path || '');
  try {
    switch (body.action) {
      case 'approve': {
        if (!okPath(path, 'users|mentors')) return res.status(400).json({ error: 'path' });
        const cur = await readData(path);
        if (!cur) return res.status(404).json({ error: 'not found' });
        cur.approved = !!body.approved; cur.reviewedAt = new Date().toISOString();
        await writeJSON(path, cur, { allowOverwrite: true });
        return res.status(200).json({ ok: true });
      }
      case 'resetPassword': {
        if (!okPath(path, 'users')) return res.status(400).json({ error: 'path' });
        const cur = await readData(path);
        if (!cur) return res.status(404).json({ error: 'not found' });
        const pw = tempPassword();
        cur.passHash = hashPassword(pw); cur.updatedAt = new Date().toISOString();
        await writeJSON(path, cur, { allowOverwrite: true });
        return res.status(200).json({ ok: true, password: pw });
      }
      case 'delete': {
        if (!okPath(path, 'users|teams|mentors|messages')) return res.status(400).json({ error: 'path' });
        await del(path);
        return res.status(200).json({ ok: true });
      }
      case 'markMessage': {
        if (!okPath(path, 'messages')) return res.status(400).json({ error: 'path' });
        const cur = await readData(path);
        if (!cur) return res.status(404).json({ error: 'not found' });
        cur.read = !!body.read;
        await writeJSON(path, cur, { allowOverwrite: true });
        return res.status(200).json({ ok: true });
      }
      case 'saveContent': {
        await writeJSON('content/site.json', cleanContent(body.content), { allowOverwrite: true });
        return res.status(200).json({ ok: true });
      }
      case 'saveEvent': {
        const e = body.event || {};
        const id = /^[a-f0-9]{10}$/.test(e.id || '') ? e.id : randomId(10);
        const prev = (await readData(`events/${id}.json`)) || {};
        const date = str(e.date, 16);
        if (!str(e.title) || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(date)) return res.status(400).json({ error: 'Укажите название и дату со временем.' });
        const ev = {
          ...prev, id, title: str(e.title, 120), date, place: str(e.place, 160), desc: str(e.desc, 1500),
          program: ['Все', 'FLL Challenge', 'FTC'].includes(e.program) ? e.program : 'Все',
          capacity: Math.max(0, Math.min(1000, parseInt(e.capacity, 10) || 0)),
          signups: prev.signups || [], createdAt: prev.createdAt || new Date().toISOString(),
        };
        await writeJSON(`events/${id}.json`, ev, { allowOverwrite: true });
        return res.status(200).json({ ok: true, id });
      }
      case 'deleteEvent': {
        if (!/^[a-f0-9]{10}$/.test(String(body.id || ''))) return res.status(400).json({ error: 'id' });
        await del(`events/${body.id}.json`);
        return res.status(200).json({ ok: true });
      }
    }
    const [users, oldTeams, oldMentors, visits, messages, events, content] = await Promise.all([
      allUsers(), listJSON('teams/'), listJSON('mentors/'),
      readJSON('stats/visits.json').then(r => r?.data || null).catch(() => null),
      listJSON('messages/'), allEvents(), getContent(),
    ]);
    const byId = Object.fromEntries(users.map(u => [u.id, u]));
    const view = u => ({ ...ownView(u), path: u.path, account: true });
    const teams = users.filter(u => u.role === 'team').map(t => ({ ...view(t), mentorName: t.request ? byId[t.request.mentorId]?.name : undefined, requestStatus: t.request?.status }))
      .concat(oldTeams.map(t => ({ ...t, account: false })));
    const mentors = users.filter(u => u.role === 'mentor').map(m => ({
      ...view(m), taken: users.filter(t => t.request?.mentorId === m.id && t.request.status === 'accepted').map(t => t.name),
    })).concat(oldMentors.map(m => ({ ...m, account: false })));
    return res.status(200).json({ teams, mentors, messages, events, content, visits: visits || { total: 0, days: {} } });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'server' });
  }
}
