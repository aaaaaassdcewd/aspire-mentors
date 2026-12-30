import {
  parseBody, normEmail, validEmail, uidFor, userPath, hashPassword, verifyPassword,
  setSession, clearSession, readData, writeJSON, pickProfile, missingField,
  checkPassword, ADMIN_LOGIN, sessionInfo, isAdmin,
} from './_store.js';

const LABELS = { name: 'Название', program: 'Программа', school: 'Школа', city: 'Город', coach: 'Тренер', phone: 'Телефон', mentor_for: 'Каких команд готовы менторить', contact: 'Как связаться', country: 'Страна', any_contact: 'Как с вами связаться' };
const slow = () => new Promise(r => setTimeout(r, 500 + Math.random() * 300));

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const body = parseBody(req);
  try {
    if (body.action === 'logout') { clearSession(res); return res.status(200).json({ ok: true }); }

    if (body.action === 'exitImp') {
      const info = sessionInfo(req);
      if (info?.imp && info.by && isAdmin(await readData(userPath(info.by)))) { setSession(res, info.by); return res.status(200).json({ ok: true, admin: true }); }
      clearSession(res); return res.status(200).json({ ok: true, admin: false });
    }

    const email = normEmail(body.email);
    const password = String(body.password || '');

    if (body.action === 'login' && email === ADMIN_LOGIN) {
      if (!checkPassword(password)) { await slow(); return res.status(401).json({ error: 'Неверный логин или пароль.' }); }
      const uid = uidFor(ADMIN_LOGIN), now = new Date().toISOString();
      const cur = await readData(userPath(uid));
      if (!cur || cur.role !== 'admin') await writeJSON(userPath(uid), { role: 'admin', email: ADMIN_LOGIN, name: 'Администратор', createdAt: now, updatedAt: now }, { allowOverwrite: true });
      setSession(res, uid);
      return res.status(200).json({ ok: true, role: 'admin' });
    }

    if (body.action === 'login') {
      const uid = uidFor(email);
      const u = validEmail(email) ? await readData(userPath(uid)) : null;
      if (!u || !u.passHash || !verifyPassword(password, u.passHash)) { await slow(); return res.status(401).json({ error: 'Неверный email или пароль.' }); }
      setSession(res, uid);
      return res.status(200).json({ ok: true, role: u.role, admin: isAdmin(u) });
    }

    if (body.action === 'register') {
      if (body['bot-field']) return res.status(200).json({ ok: true });
      const role = body.role === 'mentor' ? 'mentor' : body.role === 'team' ? 'team' : null;
      if (!role) return res.status(400).json({ error: 'Выберите, кто вы: команда или ментор.' });
      if (!validEmail(email)) return res.status(400).json({ error: 'Проверьте email.' });
      if (password.length < 8) return res.status(400).json({ error: 'Пароль должен быть не короче 8 символов.' });
      const profile = pickProfile(role, body);
      const miss = missingField(role, profile);
      if (miss) return res.status(400).json({ error: 'Заполните поле: ' + (LABELS[miss] || miss) });
      const uid = uidFor(email);
      const now = new Date().toISOString();
      const user = { role, email, passHash: hashPassword(password), ...profile, createdAt: now, updatedAt: now };
      if (role === 'mentor') user.approved = false;
      try {
        await writeJSON(userPath(uid), user, { allowOverwrite: false });
      } catch (e) {
        const exists = await readData(userPath(uid));
        if (exists) return res.status(409).json({ error: 'Аккаунт с таким email уже есть. Войдите.' });
        throw e;
      }
      setSession(res, uid);
      return res.status(200).json({ ok: true, role });
    }
    return res.status(400).json({ error: 'action' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Сервер не ответил, попробуйте ещё раз.' });
  }
}
