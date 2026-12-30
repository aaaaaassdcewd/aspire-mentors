import {
  parseBody, currentUser, allUsers, userPath, readData, writeJSON, pickProfile, missingField,
  publicMentor, publicTeam, ownView, forOf, hashPassword, verifyPassword, FIELDS,
  allEvents, publicEvent, isUpcoming, readJSON,
} from './_store.js';

const takenBy = (users, mentorId) => users.filter(u => u.role === 'team' && u.request?.mentorId === mentorId && u.request.status === 'accepted').length;
const idOk = s => /^[a-f0-9]{24}$/.test(String(s || ''));
const pendingOffers = t => (t.offers || []).filter(o => o.status === 'pending');
const ERR = {
  team: 'Команда не найдена.', mentor: 'Ментор не найден.', slots: 'Все места заняты. Увеличьте число команд в профиле.',
  hasMentor: 'У этой команды уже есть ментор.', program: 'Программа команды не совпадает с вашими программами.',
  approved: 'Предлагать менторство можно после одобрения профиля организаторами.', offer: 'Предложение не найдено.',
  mentorFull: 'У этого ментора больше нет свободных мест.',
};

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const me = await currentUser(req);
    if (!me) return res.status(401).json({ error: 'auth' });

    if (req.method === 'GET') {
      if (!me.imp && (!me.lastSeen || Date.now() - Date.parse(me.lastSeen) > 15 * 60e3)) {
        // only if nobody changed the account in between: this write must never undo a mentor's answer
        const cur = await readJSON(userPath(me.id)).catch(() => null);
        if (cur?.data && cur.etag) { cur.data.lastSeen = new Date().toISOString(); await writeJSON(userPath(me.id), cur.data, { ifMatch: cur.etag }).catch(() => {}); }
      }
      const [users, events] = await Promise.all([allUsers(), allEvents()]);
      const byId = Object.fromEntries(users.map(u => [u.id, u]));
      const mentors = users.filter(u => u.role === 'mentor' && u.approved === true);
      const teams = users.filter(u => u.role === 'team');
      const out = {
        me: { ...ownView(me), imp: undefined, offers: undefined },
        impersonated: me.imp, canExit: me.imp && !!me.by,
        mentors: mentors.filter(m => m.id !== me.id).map(m => publicMentor(m, takenBy(users, m.id))),
        teams: teams.filter(t => t.id !== me.id).map(t => ({
          ...publicTeam(t),
          offered: me.role === 'mentor' && pendingOffers(t).some(o => o.mentorId === me.id),
          requestedMe: me.role === 'mentor' && t.request?.mentorId === me.id && t.request.status === 'pending',
        })),
        events: events.filter(isUpcoming).map(e => publicEvent(e, me.id)),
      };
      if (me.role === 'team') {
        if (me.request?.mentorId) {
          const m = byId[me.request.mentorId];
          out.myMentor = m ? publicMentor(m, takenBy(users, m.id)) : null;
        }
        out.offers = pendingOffers(me).map(o => byId[o.mentorId]).filter(m => m && m.approved === true)
          .map(m => ({ ...publicMentor(m, takenBy(users, m.id)), at: pendingOffers(me).find(o => o.mentorId === m.id)?.at }));
      }
      if (me.role === 'mentor') {
        out.me.taken = takenBy(users, me.id);
        out.requests = teams.filter(t => t.request?.mentorId === me.id && t.request.status !== 'cancelled').map(t => ({
          ...publicTeam(t), coach: t.coach, phone: t.phone, telegram: t.telegram, note: t.note, status: t.request.status, at: t.request.answeredAt || t.request.at,
        }));
        out.myOffers = teams.filter(t => pendingOffers(t).some(o => o.mentorId === me.id))
          .map(t => ({ ...publicTeam(t), at: pendingOffers(t).find(o => o.mentorId === me.id)?.at }));
      }
      return res.status(200).json(out);
    }

    if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
    const body = parseBody(req);
    const path = userPath(me.id);
    const own = await readJSON(path).catch(() => null);
    const fresh = own?.data;
    if (!fresh) return res.status(401).json({ error: 'auth' });
    if (fresh.role === 'admin') return res.status(400).json({ error: 'Это служебный аккаунт администратора. Управляйте сайтом в разделе «Админ-панель».' });
    const now = () => new Date().toISOString();
    const save = async data => { data.updatedAt = now(); await writeJSON(path, data, own.etag ? { ifMatch: own.etag } : { allowOverwrite: true }); };

    if (body.action === 'update') {
      const profile = pickProfile(fresh.role, body);
      const miss = missingField(fresh.role, profile);
      if (miss) return res.status(400).json({ error: miss === 'any_contact' ? 'Укажите телефон, Telegram или другой контакт.' : 'Заполните обязательные поля.' });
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

    /* ---- team side ---- */
    if (body.action === 'request' && fresh.role === 'team') {
      const mid = String(body.mentorId || '');
      if (!idOk(mid)) return res.status(400).json({ error: ERR.mentor });
      const m = await readData(userPath(mid));
      if (!m || m.role !== 'mentor' || m.approved !== true) return res.status(404).json({ error: ERR.mentor });
      if (!forOf(m).includes(fresh.program || 'FLL Challenge')) return res.status(400).json({ error: 'Этот ментор не берёт команды вашей программы.' });
      if (fresh.request?.status === 'accepted') return res.status(400).json({ error: 'У вас уже есть ментор. Сначала откажитесь от текущего.' });
      const offered = pendingOffers(fresh).some(o => o.mentorId === mid);
      if (offered) {
        const users = await allUsers();
        if (takenBy(users, mid) >= (parseInt(m.slots, 10) || 2)) return res.status(400).json({ error: ERR.mentorFull });
        fresh.request = { mentorId: mid, status: 'accepted', at: now(), answeredAt: now(), via: 'offer' };
        fresh.offers = [];
        await save(fresh);
        return res.status(200).json({ ok: true, accepted: true });
      }
      fresh.request = { mentorId: mid, status: 'pending', at: now() };
      await save(fresh);
      return res.status(200).json({ ok: true });
    }

    if (body.action === 'cancel' && fresh.role === 'team') {
      delete fresh.request;
      await save(fresh);
      return res.status(200).json({ ok: true });
    }

    if ((body.action === 'acceptOffer' || body.action === 'declineOffer') && fresh.role === 'team') {
      const mid = String(body.mentorId || '');
      const off = pendingOffers(fresh).find(o => o.mentorId === mid);
      if (!off) return res.status(404).json({ error: ERR.offer });
      if (body.action === 'declineOffer') {
        off.status = 'declined'; off.answeredAt = now();
        await save(fresh);
        return res.status(200).json({ ok: true });
      }
      if (fresh.request?.status === 'accepted') return res.status(400).json({ error: 'У вас уже есть ментор. Сначала откажитесь от текущего.' });
      const m = await readData(userPath(mid));
      if (!m || m.role !== 'mentor' || m.approved !== true) return res.status(404).json({ error: ERR.mentor });
      const users = await allUsers();
      if (takenBy(users, mid) >= (parseInt(m.slots, 10) || 2)) return res.status(400).json({ error: ERR.mentorFull });
      fresh.request = { mentorId: mid, status: 'accepted', at: off.at || now(), answeredAt: now(), via: 'offer' };
      fresh.offers = [];
      await save(fresh);
      return res.status(200).json({ ok: true });
    }

    /* ---- mentor side ---- */
    if ((body.action === 'offer' || body.action === 'withdrawOffer') && fresh.role === 'mentor') {
      const tid = String(body.teamId || '');
      if (!idOk(tid)) return res.status(400).json({ error: ERR.team });
      const tpath = userPath(tid);
      const t = await readData(tpath);
      if (!t || t.role !== 'team') return res.status(404).json({ error: ERR.team });
      t.offers = (t.offers || []).filter(o => !(o.mentorId === me.id && o.status === 'pending'));
      if (body.action === 'offer') {
        if (fresh.approved !== true) return res.status(403).json({ error: ERR.approved });
        if (t.request?.status === 'accepted') return res.status(400).json({ error: ERR.hasMentor });
        if (!forOf(fresh).includes(t.program || 'FLL Challenge')) return res.status(400).json({ error: ERR.program });
        const users = await allUsers();
        if (takenBy(users, me.id) >= (parseInt(fresh.slots, 10) || 2)) return res.status(400).json({ error: ERR.slots });
        // the team already asked this mentor: offering = accepting
        if (t.request?.mentorId === me.id && t.request.status === 'pending') {
          t.request.status = 'accepted'; t.request.answeredAt = now(); t.offers = [];
        } else {
          t.offers.push({ mentorId: me.id, status: 'pending', at: now() });
        }
      }
      t.updatedAt = now();
      await writeJSON(tpath, t, { allowOverwrite: true });
      return res.status(200).json({ ok: true });
    }

    if (body.action === 'respond' && fresh.role === 'mentor') {
      const tid = String(body.teamId || '');
      if (!idOk(tid)) return res.status(400).json({ error: ERR.team });
      const tpath = userPath(tid);
      const t = await readData(tpath);
      if (!t || t.request?.mentorId !== me.id) return res.status(404).json({ error: 'Запрос не найден.' });
      if (body.accept) {
        const users = await allUsers();
        if (takenBy(users, me.id) >= (parseInt(fresh.slots, 10) || 2)) return res.status(400).json({ error: ERR.slots });
        t.offers = [];
      }
      t.request.status = body.accept ? 'accepted' : 'declined';
      t.request.answeredAt = now();
      t.updatedAt = t.request.answeredAt;
      await writeJSON(tpath, t, { allowOverwrite: true });
      return res.status(200).json({ ok: true });
    }

    /* ---- events ---- */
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
          e.signups.push({ uid: me.id, name: fresh.name, role: fresh.role, email: fresh.email, phone: fresh.phone || fresh.contact || '', at: now() });
        }
        try { await writeJSON(ep, e, cur.etag ? { ifMatch: cur.etag } : { allowOverwrite: true }); return res.status(200).json({ ok: true }); }
        catch (err) { if (i === 3) throw err; await new Promise(r => setTimeout(r, 100 + Math.random() * 200)); }
      }
    }

    return res.status(400).json({ error: 'action' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Сервер не ответил, попробуйте ещё раз.' });
  }
}
