/* Shared form builder for registration and profile editing */
window.Aspire = (() => {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const SKILLS = ['Робот', 'Программирование', 'Innovation Project', 'Core Values', 'Мастер-классы'];
  const HELP = ['Робот', 'Программирование', 'Innovation Project', 'Core Values', 'Открыть кружок'];
  const SPEC = {
    team: [
      ['name', 'Название команды', 'text', { req: 1, ph: 'Например, Keleshek Bots', max: 80 }],
      ['program', 'Программа', 'select', { req: 1, opts: ['FLL Challenge', 'FTC'] }],
      ['number', 'Номер команды', 'text', { hint: 'если есть', max: 12, mode: 'numeric' }],
      ['members', 'Участников', 'number', { min: 1, max: 15, ph: '6' }],
      ['school', 'Школа «Келешек»', 'text', { req: 1, ph: 'Название школы', max: 120 }],
      ['city', 'Город', 'text', { req: 1, ph: 'Астана', max: 60 }],
      ['coach', 'Тренер / ответственный', 'text', { req: 1, ph: 'Имя и фамилия', max: 80 }],
      ['phone', 'Телефон или WhatsApp', 'tel', { req: 1, ph: '+7 7__ ___ __ __', max: 30, hint: 'видит только ваш ментор' }],
      ['telegram', 'Telegram', 'text', { ph: '@username', max: 40, hint: 'необязательно' }],
      ['exp', 'Опыт команды', 'select', { opts: ['Первый сезон', '1–2 сезона', '3 сезона и больше'], wide: 1 }],
      ['help', 'С чем нужна помощь', 'chips', { opts: HELP }],
      ['note', 'Комментарий для ментора', 'textarea', { max: 600, ph: 'Что важно знать ментору' }],
    ],
    mentor: [
      ['name', 'Команда / имя ментора', 'text', { req: 1, ph: 'Например, Spirit', max: 80 }],
      ['program', 'Ваш опыт', 'select', { req: 1, opts: ['FLL Challenge', 'FTC', 'FLL + FTC', 'Индивидуальный наставник'] }],
      ['number', 'Номер команды', 'text', { hint: 'если есть', max: 12, mode: 'numeric' }],
      ['city', 'Город', 'text', { req: 1, ph: 'Астана', max: 60 }],
      ['format', 'Формат', 'select', { opts: ['Офлайн и онлайн', 'Только офлайн', 'Только онлайн'] }],
      ['slots', 'Сколько команд готовы взять', 'number', { min: 1, max: 10, def: '2' }],
      ['mentor_for', 'Каких команд готовы менторить', 'chips', { req: 1, opts: ['FLL Challenge', 'FTC'], def: ['FLL Challenge'] }],
      ['skills', 'Направления', 'chips', { opts: SKILLS }],
      ['awards', 'Достижения', 'textarea', { max: 400, ph: 'Награды, сезоны, турниры' }],
      ['phone', 'Телефон или WhatsApp', 'tel', { ph: '+7 7__ ___ __ __', max: 30, hint: 'телефон или Telegram обязательно' }],
      ['telegram', 'Telegram', 'text', { ph: '@username', max: 40, hint: 'видно командам в кабинете' }],
      ['contact', 'Другие контакты', 'text', { max: 100, ph: 'Instagram или сайт', hint: 'необязательно' }],
    ],
  };
  const LBL = Object.fromEntries([...SPEC.team, ...SPEC.mentor].map(f => [f[0], f[1]]));

  function field([k, label, type, o], val) {
    const req = o.req ? ' <span class="req">*</span>' : '', hint = o.hint ? ` <small>${esc(o.hint)}</small>` : '';
    const v = val ?? o.def ?? '';
    const attrs = `name="${k}"${o.req ? ' required' : ''}${o.max && type !== 'number' ? ` maxlength="${o.max}"` : ''}${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}${o.mode ? ` inputmode="${o.mode}"` : ''}`;
    if (type === 'chips') {
      const sel = Array.isArray(v) ? v : [];
      return `<div class="full" data-chips="${k}"><span class="lbl">${esc(label)}${req}</span><div class="chips">${o.opts.map(x => `<label><input type="checkbox" name="${k}" value="${esc(x)}"${sel.includes(x) ? ' checked' : ''}>${esc(x)}</label>`).join('')}</div></div>`;
    }
    if (type === 'select') return `<label${o.wide ? ' class="full"' : ''}>${esc(label)}${req}<select ${attrs}>${o.opts.map(x => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`;
    if (type === 'textarea') return `<label class="full">${esc(label)}${hint}<textarea ${attrs}>${esc(v)}</textarea></label>`;
    const num = type === 'number' ? ` min="${o.min}" max="${o.max}"` : '';
    return `<label>${esc(label)}${req}${hint}<input type="${type}" ${attrs}${num} value="${esc(v)}"></label>`;
  }
  const fields = (role, data = {}) => `<div class="fgrid">${SPEC[role].map(f => field(f, data[f[0]])).join('')}</div>`;
  function collect(form, role) {
    const o = {};
    for (const [k, , type] of SPEC[role]) {
      if (type === 'chips') o[k] = [...form.querySelectorAll(`[name="${k}"]:checked`)].map(x => x.value);
      else { const el = form.querySelector(`[name="${k}"]`); if (el) o[k] = el.value.trim(); }
    }
    return o;
  }
  function mark(el) {
    if (!el) return;
    const box = el.closest('label') || el.closest('.chips')?.parentElement || el;
    box.classList.add('invalid');
    const off = () => { box.classList.remove('invalid'); };
    box.addEventListener('input', off, { once: true }); box.addEventListener('change', off, { once: true });
    try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
    box.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function missing(form, role) {
    for (const [k, label, type, o] of SPEC[role]) {
      if (!o.req) continue;
      if (type === 'chips' ? !form.querySelector(`[name="${k}"]:checked`) : !form.querySelector(`[name="${k}"]`)?.value.trim()) {
        mark(form.querySelector(`[name="${k}"]`)); return label;
      }
    }
    if (role === 'mentor' && !form.querySelector('[name="phone"]')?.value.trim() && !form.querySelector('[name="telegram"]')?.value.trim()) {
      mark(form.querySelector('[name="phone"]')); return 'Телефон или Telegram';
    }
    return null;
  }
  async function api(url, body) {
    const r = await fetch(url, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' } : { credentials: 'same-origin' });
    let d = {}; try { d = await r.json(); } catch (e) {}
    if (!r.ok) { const err = new Error(d.error || 'Сервер не ответил, попробуйте ещё раз.'); err.status = r.status; throw err; }
    return d;
  }
  const msg = (el, text, ok) => { el.textContent = text; el.className = 'msg show ' + (ok ? 'ok' : 'err'); };
  const forOf = m => Array.isArray(m.mentor_for) && m.mentor_for.length ? m.mentor_for : String(m.program || '').includes('+') ? ['FLL Challenge', 'FTC'] : m.program === 'FTC' ? ['FTC'] : ['FLL Challenge'];
  const link = c => /^https:\/\//.test(String(c || '')) ? `<a href="${esc(c)}" target="_blank" rel="noopener">${esc(c)}</a>` : esc(c);
  const MON = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  const WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
  function dparts(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(s || ''));
    if (!m) return null;
    const wd = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay();
    return { day: +m[3], mon: MON[+m[2] - 1], wd: WD[wd], time: `${m[4]}:${m[5]}`, year: m[1] };
  }
  function eventCard(e, action = '') {
    const d = dparts(e.date) || { day: '—', mon: '', wd: '', time: '' };
    const left = e.capacity ? Math.max(0, e.capacity - e.count) : null;
    return `<article class="event"><div class="edate"><b>${d.day}</b><span>${esc(d.mon)}</span><small>${esc(d.wd)} · ${esc(d.time)}</small></div>
    <div class="ebody"><h3>${esc(e.title)}</h3>
    <div class="meta">${e.place ? esc(e.place) + ' · ' : ''}<span class="tag">${esc(e.program === 'Все' ? 'FLL и FTC' : e.program)}</span></div>
    ${e.desc ? `<p>${esc(e.desc)}</p>` : ''}
    <div class="acts"><span class="meta">${left === null ? `Записались: ${e.count}` : left ? `Свободно мест: ${left} из ${e.capacity}` : 'Мест нет'}</span>${action}</div></div></article>`;
  }
  const paras = t => String(t || '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean).map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
  const initials = n => String(n || '').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase();
  const tgUser = t => String(t || '').replace(/^https?:\/\/(www\.)?t(elegram)?\.me\//i, '').replace(/^@/, '').replace(/[^\w]/g, '');
  function contacts(o) {
    const out = [];
    if (o.telegram) out.push(`<a class="chip-link tg" href="https://t.me/${esc(tgUser(o.telegram))}" target="_blank" rel="noopener">Telegram @${esc(tgUser(o.telegram))}</a>`);
    if (o.phone) out.push(`<a class="chip-link" href="tel:${esc(String(o.phone).replace(/[^\d+]/g, ''))}">${esc(o.phone)}</a>`);
    if (o.contact) out.push(/^https:\/\//.test(o.contact) ? `<a class="chip-link" href="${esc(o.contact)}" target="_blank" rel="noopener">${esc(o.contact)}</a>` : `<span class="chip-link">${esc(o.contact)}</span>`);
    return out.join('');
  }
  const BADGES = { certified: ['Сертифицированный ментор', 'b-cert'], ambassador: ['Амбассадор Aspire', 'b-amb'], star: ['Звезда сезона', 'b-star'] };
  const badges = o => Object.keys(BADGES).filter(k => o?.badges?.[k]).map(k => `<span class="hb ${BADGES[k][1]}">${BADGES[k][0]}</span>`).join('');
  return { mark, BADGES, badges, contacts, tgUser, esc, SPEC, LBL, fields, collect, missing, api, msg, forOf, link, SKILLS, dparts, eventCard, paras, initials };
})();
