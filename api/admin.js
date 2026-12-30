import {
  listJSON, userPath, readJSON, readData, writeJSON, del, parseBody, checkPassword, allUsers, ownView,
  hashPassword, tempPassword, chatSummaries, setSession, getContent, cleanContent, allEvents, str, randomId, adminFromSession, exportDb, importDb,
} from './_store.js';

const okPath = (p, prefixes) => new RegExp(`^(${prefixes})\\/[\\w.\\-]+\\.json$`).test(p);

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const body = parseBody(req);
  const admin = await adminFromSession(req);
  if (!admin && !checkPassword(body.password)) {
    await new Promise(r => setTimeout(r, 600));
    return res.status(401).json({ error: 'auth' });
  }
  const path = String(body.path || '');
  try {
    switch (body.action) {
      case 'export':
      case 'import': {
        // the dump holds password hashes: only the owner login, not accounts that were granted admin rights
        if (admin && admin.role !== 'admin') return res.status(403).json({ error: 'Копия базы доступна только главному администратору (логин admin).' });
        if (body.action === 'export') return res.status(200).json(await exportDb());
        try { return res.status(200).json({ ok: true, ...(await importDb(body.dump)) }); }
        catch (e) { if (e.message === 'format') return res.status(400).json({ error: 'Это не файл копии базы Aspire.' }); throw e; }
      }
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
      case 'setBadge': {
        if (!okPath(path, 'users')) return res.status(400).json({ error: 'path' });
        const k = String(body.badge || '');
        if (!['certified', 'ambassador', 'star'].includes(k)) return res.status(400).json({ error: 'badge' });
        const cur = await readData(path);
        if (!cur) return res.status(404).json({ error: 'not found' });
        cur.badges = { ...(cur.badges || {}), [k]: !!body.on };
        if (body.on && k !== 'star' && !cur.certNo) { cur.certNo = 'ASP-' + new Date().getFullYear() + '-' + randomId(6).toUpperCase(); cur.certAt = new Date().toISOString(); }
        await writeJSON(path, cur, { allowOverwrite: true });
        return res.status(200).json({ ok: true });
      }
      case 'setRole': {
        if (!/^users\/[a-f0-9]{24}\.json$/.test(path)) return res.status(400).json({ error: 'path' });
        const role = String(body.role || '');
        if (!['team', 'mentor'].includes(role)) return res.status(400).json({ error: 'role' });
        const cur = await readData(path);
        if (!cur) return res.status(404).json({ error: 'not found' });
        if (cur.role === 'admin') return res.status(400).json({ error: 'role' });
        if (cur.role === role) return res.status(200).json({ ok: true, unchanged: true });
        const uid = path.slice(6, 30), at = new Date().toISOString();
        const prog = String(cur.program || '');
        if (role === 'team') {
          // was a mentor: release its teams and withdraw its offers
          const users = await allUsers();
          for (const t of users.filter(x => x.role === 'team' && x.id !== uid)) {
            const hadReq = t.request?.mentorId === uid;
            const hadOff = (t.offers || []).some(o => o.mentorId === uid);
            if (!hadReq && !hadOff) continue;
            const fresh = await readData(t.path); if (!fresh) continue;
            if (fresh.request?.mentorId === uid) delete fresh.request;
            fresh.offers = (fresh.offers || []).filter(o => o.mentorId !== uid);
            fresh.updatedAt = at;
            await writeJSON(t.path, fresh, { allowOverwrite: true });
          }
          cur.program = prog === 'FTC' ? 'FTC' : 'FLL Challenge';
          delete cur.mentor_for; delete cur.approved;
          if (cur.badges) delete cur.badges.certified;
        } else {
          // was a team: drop its own mentor request and offers it received
          delete cur.request; cur.offers = [];
          cur.mentor_for = prog === 'FTC' ? ['FTC'] : ['FLL Challenge'];
          cur.slots = cur.slots || '2'; cur.country = cur.country || 'KZ';
          cur.approved = true; cur.reviewedAt = at;
        }
        cur.role = role; cur.roleChangedAt = at; cur.updatedAt = at;
        await writeJSON(path, cur, { allowOverwrite: true });
        return res.status(200).json({ ok: true });
      }
      case 'cabinet': {
        if (!/^users\/[a-f0-9]{24}\.json$/.test(path)) return res.status(400).json({ error: 'path' });
        const uid = path.slice(6, 30);
        const sums = await chatSummaries(uid);
        const [users, events] = await Promise.all([allUsers(), allEvents()]);
        const u = users.find(x => x.id === uid);
        if (!u) return res.status(404).json({ error: 'not found' });
        const byId = Object.fromEntries(users.map(x => [x.id, x]));
        const rel = u.role === 'team'
          ? (u.request ? [{ id: u.request.mentorId, name: byId[u.request.mentorId]?.name || 'аккаунт удалён', program: byId[u.request.mentorId]?.program, status: u.request.status, at: u.request.answeredAt || u.request.at }] : [])
          : users.filter(t => t.role === 'team' && t.request?.mentorId === uid && t.request.status !== 'cancelled').map(t => ({ id: t.id, name: t.name, program: t.program, status: t.request.status, at: t.request.answeredAt || t.request.at }));
        const evs = events.filter(e => (e.signups || []).some(s => s.uid === uid)).map(e => ({ title: e.title, date: e.date }));
        const chats = sums.filter(s => s.last).map(s => {
          const oid = s.path.slice(6, -5).split('_').find(x => x !== uid);
          return { path: s.path, with: byId[oid]?.name || 'аккаунт удалён', count: s.count, last: s.last.at };
        }).sort((a, b) => b.last.localeCompare(a.last));
        return res.status(200).json({ user: { ...ownView(u), path: u.path, account: true }, rel, events: evs, chats });
      }
      case 'chat': {
        if (!/^chats\/[a-f0-9]{24}_[a-f0-9]{24}\.json$/.test(path)) return res.status(400).json({ error: 'path' });
        const c = await readData(path);
        if (!c) return res.status(404).json({ error: 'not found' });
        const ids = path.slice(6, -5).split('_');
        const names = Object.fromEntries(await Promise.all(ids.map(async i => [i, (await readData(userPath(i)))?.name || 'аккаунт удалён'])));
        return res.status(200).json({ messages: (c.messages || []).map(m => ({ from: names[m.from] || '?', text: m.text, at: m.at })) });
      }
      case 'impersonate': {
        if (!/^users\/[a-f0-9]{24}\.json$/.test(path)) return res.status(400).json({ error: 'path' });
        const cur = await readData(path);
        if (!cur) return res.status(404).json({ error: 'not found' });
        setSession(res, path.slice(6, 30), true, admin?.id || '');
        return res.status(200).json({ ok: true });
      }
      case 'setAdmin': {
        if (!/^users\/[a-f0-9]{24}\.json$/.test(path)) return res.status(400).json({ error: 'path' });
        const cur = await readData(path);
        if (!cur || cur.role === 'admin') return res.status(404).json({ error: 'not found' });
        if (body.on) cur.admin = true; else delete cur.admin;
        cur.updatedAt = new Date().toISOString();
        await writeJSON(path, cur, { allowOverwrite: true });
        return res.status(200).json({ ok: true });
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
