import {
  parseBody, currentUser, allUsers, userPath, readData, writeJSON, pickProfile, missingField,
  publicMentor, publicTeam, ownView, forOf, hashPassword, verifyPassword, FIELDS,
  allEvents, publicEvent, isUpcoming, readJSON,
} from './_store.js';

const takenBy = (users, mentorId) => users.filter(u => u.role === 'team' && u.request?.mentorId === mentorId && u.request.status === 'accepted').length;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const me = await currentUser(req);
    if (!me) return res.status(401).json({ error: 'auth' });

    if (req.method === 'GET') {
      if (!me.imp && (!me.lastSeen || Date.now() - Date.parse(me.lastSeen) > 15 * 60e3)) {
        const f = await readData(userPath(me.id));
        if (f) { f.lastSeen = new Date().toISOString(); await writeJSON(userPath(me.id), f, { allowOverwrite: true }).catch(() => {}); }
      }
      const [users, events] = await Promise.all([allUsers(), allEvents()]);
      const mentors = users.filter(u => u.role === 'mentor' && u.approved === true);
      const teams = users.filter(u => u.role === 'team');
      const out = {
        me: { ...ownView(me), imp: undefined },
        impersonated: me.imp,
        mentors: mentors.filter(m => m.id !== me.id).map(m => publicMentor(m, takenBy(users, m.id))),
        teams: teams.filter(t => t.id !== me.id).map(publicTeam),
        events: events.filter(isUpcoming).map(e => publicEvent(e, me.id)),
      };
      if (me.role === 'team' && me.request?.mentorId) {
        const m = users.find(u => u.id === me.request.mentorId);
        out.myMentor = m ? publicMentor(m, takenBy(users, m.id)) : null;
      }
      if (me.role === 'mentor') {
        out.me.taken = takenBy(users, me.id);
        out.requests = teams.filter(t => t.request?.mentorId === me.id && t.request.status !== 'cancelled').map(t => ({
          ...publicTeam(t), coach: t.coach, phone: t.phone, telegram: t.telegram, note: t.note, status: t.request.status, at: t.request.at,
        }));
      }
      return res.status(200).json(out);
    }

    if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
    const body = parseBody(req);
    const path = userPath(me.id);
    const fresh = await readData(path);
    if (!fresh) return res.status(401).json({ error: 'auth' });
    const save = async data => { data.updatedAt = new Date().toISOString(); await writeJSON(path, data, { allowOverwrite: true }); };

    if (body.action === 'update') {
      const profile = pickProfile(fresh.role, body);
      const miss = missingField(fresh.role, profile);
      if (miss) return res.status(400).json({ error: miss === 'phone_or_telegram' ? 'Укажите телефон или Telegram.' : 'Заполните обязательные поля.' });
      for (const k of Object.keys(profile)) fresh[k] = profile[k];
      for (const k of FIELDS[fresh.role]) if (!(k in profile)) delete fresh[k];
      if (body.newPassword && me.imp) return res.status(403).json({ error: 'В режиме администратора пароль менять нельзя.' });
      if (body.newPassword) {
        if (!verifyPassword(String(body.oldPassword || ''), fresh.passHash)) return res.status(400).json({ error: 'Текущий пароль неверный.' });
        if (String(body.newPassword).length < 8) return res.status(400).json({ error: 'Новый пароль короче 8 символов.' });
        fresh.passHash = hashPassword(String(body.newPassword));
      }
      await save(fresh);
      return res.status(200).json({ ok: true });
    }

    if (body.action === 'request' && fresh.role === 'team') {
      const mid = String(body.mentorId || '');
      if (!/^[a-f0-9]{24}$/.test(mid)) return res.status(400).json({ error: 'Ментор не найден.' });
      const m = await readData(userPath(mid));
      if (!m || m.role !== 'mentor' || m.approved !== true) return res.status(404).json({ error: 'Ментор не найден.' });
      if (!forOf(m).includes(fresh.program || 'FLL Challenge')) return res.status(400).json({ error: 'Этот ментор не берёт команды вашей программы.' });
      if (fresh.request?.status === 'accepted') return res.status(400).json({ error: 'У вас уже есть ментор. Сначала откажитесь от текущего.' });
      fresh.request = { mentorId: mid, status: 'pending', at: new Date().toISOString() };
      await save(fresh);
      return res.status(200).json({ ok: true });
    }

    if (body.action === 'rsvp') {
      const id = String(body.eventId || '');
      if (!/^[a-f0-9]{10}$/.test(id)) return res.status(400).json({ error: 'Мероприятие не найдено.' });
      const ep = `events/${id}.json`;
      for (let i = 0; i < 4; i++) {
        const cur = await readJSON(ep).catch(() => null);
        if (!cur) return res.status(404).json({ error: 'Мероприятие не найдено.' });
        const e = cur.data; e.signups = (e.signups || []).filter(x => x.uid !== me.id);
        if (body.going) {
          if (!isUpcoming(e)) return res.status(400).json({ error: 'Запись на это мероприятие закрыта.' });
          if (e.capacity && e.signups.length >= e.capacity) return res.status(400).json({ error: 'Мест больше нет.' });
          e.signups.push({ uid: me.id, name: fresh.name, role: fresh.role, email: fresh.email, phone: fresh.phone || fresh.contact || '', at: new Date().toISOString() });
        }
        try { await writeJSON(ep, e, cur.etag ? { ifMatch: cur.etag } : { allowOverwrite: true }); return res.status(200).json({ ok: true }); }
        catch (err) { if (i === 3) throw err; await new Promise(r => setTimeout(r, 100 + Math.random() * 200)); }
      }
    }

    if (body.action === 'cancel' && fresh.role === 'team') {
      delete fresh.request;
      await save(fresh);
      return res.status(200).json({ ok: true });
    }

    if (body.action === 'respond' && fresh.role === 'mentor') {
      const tid = String(body.teamId || '');
      if (!/^[a-f0-9]{24}$/.test(tid)) return res.status(400).json({ error: 'Команда не найдена.' });
      const tpath = userPath(tid);
      const t = await readData(tpath);
      if (!t || t.request?.mentorId !== me.id) return res.status(404).json({ error: 'Запрос не найден.' });
      if (body.accept) {
        const users = await allUsers();
        if (takenBy(users, me.id) >= (parseInt(fresh.slots, 10) || 2)) return res.status(400).json({ error: 'Все места заняты. Увеличьте число команд в профиле.' });
      }
      t.request.status = body.accept ? 'accepted' : 'declined';
      t.request.answeredAt = new Date().toISOString();
      t.updatedAt = t.request.answeredAt;
      await writeJSON(tpath, t, { allowOverwrite: true });
      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ error: 'action' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Сервер не ответил, попробуйте ещё раз.' });
  }
}
