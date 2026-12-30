/* Shared form builder for registration and profile editing */
window.Aspire = (() => {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const Geo = window.AspireGeo;
  const SKILLS = ['Робот', 'Программирование', 'Innovation Project', 'Core Values', 'Инженерное портфолио', 'Мастер-классы'];
  const HELP = ['Робот', 'Программирование', 'Innovation Project', 'Core Values', 'Инженерное портфолио', 'Открыть кружок'];
  const LANGS = ['Қазақша', 'Русский', 'English'];
  /* s: 1 or 2 = asked at sign-up on that step; without s = only in the profile */
  const SPEC = {
    team: [
      ['name', 'Название команды', 'text', { s: 1, req: 1, ph: 'Например, Keleshek Bots', max: 80 }],
      ['program', 'Программа', 'seg', { s: 1, req: 1, opts: ['FLL Challenge', 'FTC'] }],
      ['school', 'Школа «Келешек»', 'text', { s: 1, req: 1, ph: 'Название школы', max: 120 }],
      ['city', 'Город', 'text', { s: 1, req: 1, ph: 'Астана', max: 60 }],
      ['help', 'С чем нужна помощь', 'chips', { s: 1, opts: HELP, hint: 'необязательно' }],
      ['langs', 'На каких языках удобно общаться', 'chips', { s: 1, opts: LANGS, hint: 'необязательно' }],
      ['want', 'Из каких стран хотите ментора', 'countries', { s: 1 }],
      ['coach', 'Тренер / ответственный', 'text', { s: 2, req: 1, ph: 'Имя и фамилия', max: 80, ac: 'name' }],
      ['phone', 'Телефон или WhatsApp', 'tel', { s: 2, req: 1, ph: '+7 7__ ___ __ __', max: 30, ac: 'tel', hint: 'видит только ваш ментор' }],
      ['telegram', 'Telegram', 'text', { ph: '@username', max: 40, hint: 'необязательно' }],
      ['number', 'Номер команды', 'text', { hint: 'если есть', max: 12, mode: 'numeric' }],
      ['members', 'Участников', 'number', { min: 1, max: 15, ph: '6' }],
      ['exp', 'Опыт команды', 'select', { opts: ['Первый сезон', '1–2 сезона', '3 сезона и больше'] }],
      ['note', 'Комментарий для ментора', 'textarea', { max: 600, ph: 'Что важно знать ментору' }],
    ],
    mentor: [
      ['name', 'Команда / имя ментора', 'text', { s: 1, req: 1, ph: 'Например, Spirit', max: 80 }],
      ['country', 'Страна', 'country', { s: 1, req: 1 }],
      ['mentor_for', 'Каких команд готовы менторить', 'chips', { s: 1, req: 1, opts: ['FLL Challenge', 'FTC'], hint: 'можно обе' }],
      ['langs', 'На каких языках можете менторить', 'chips', { s: 1, req: 1, opts: LANGS }],
      ['skills', 'С чем можете помочь', 'chips', { s: 1, opts: SKILLS, hint: 'необязательно' }],
      ['reach', 'Как с вами связаться', 'reach', { s: 2, req: 1 }],
      ['program', 'Ваш опыт', 'select', { req: 1, opts: ['FLL Challenge', 'FTC', 'FLL + FTC', 'Индивидуальный наставник'] }],
      ['number', 'Номер команды', 'text', { hint: 'если есть', max: 12, mode: 'numeric' }],
      ['city', 'Город', 'text', { hint: 'необязательно', max: 60 }],
      ['format', 'Формат', 'select', { opts: ['Офлайн и онлайн', 'Только офлайн', 'Только онлайн'] }],
      ['slots', 'Сколько команд готовы взять', 'number', { min: 1, max: 10, def: '2' }],
      ['awards', 'Достижения', 'textarea', { max: 400, ph: 'Награды, сезоны, турниры' }],
      ['phone', 'Телефон или WhatsApp', 'tel', { ph: '+7 7__ ___ __ __', max: 30, hint: 'видно командам в кабинете' }],
      ['telegram', 'Telegram', 'text', { ph: '@username', max: 40, hint: 'видно командам в кабинете' }],
      ['contact', 'Другие контакты', 'text', { max: 100, ph: 'Instagram или сайт', hint: 'видно командам в кабинете' }],
    ],
  };
  const LBL = Object.fromEntries([...SPEC.team, ...SPEC.mentor].map(f => [f[0], f[1]]));

  const REACH = { phone: ['WhatsApp', '+7 7__ ___ __ __', 'tel'], telegram: ['Telegram', '@username', 'text'], contact: ['Instagram', '@username', 'text'] };
  function field([k, label, type, o], val) {
    const req = o.req ? ' <span class="req">*</span>' : '', hint = o.hint ? ` <small>${esc(o.hint)}</small>` : '';
    const v = val ?? o.def ?? '';
    const attrs = `name="${k}"${o.req ? ' required' : ''}${o.max && type !== 'number' ? ` maxlength="${o.max}"` : ''}${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}${o.mode ? ` inputmode="${o.mode}"` : ''}${o.ac ? ` autocomplete="${o.ac}"` : ''}`;
    if (type === 'chips') {
      const sel = Array.isArray(v) ? v : [];
      return `<div class="full fbox" role="group" aria-label="${esc(label)}"><span class="lbl">${esc(label)}${req}${hint}</span><div class="chips">${o.opts.map(x => `<label><input type="checkbox" name="${k}" value="${esc(x)}"${sel.includes(x) ? ' checked' : ''}>${esc(x)}</label>`).join('')}</div></div>`;
    }
    if (type === 'seg') return `<div class="fbox" role="radiogroup" aria-label="${esc(label)}"><span class="lbl">${esc(label)}${req}</span><div class="seg">${o.opts.map(x => `<label><input type="radio" name="${k}" value="${esc(x)}"${x === v ? ' checked' : ''}><span>${esc(x)}</span></label>`).join('')}</div></div>`;
    if (type === 'country') return `<label>${esc(label)}${req}<select name="${k}" required data-geo data-noi18n autocomplete="country">${Geo.options(v)}</select></label>`;
    if (type === 'countries') {
      const sel = Array.isArray(v) ? v : [], list = [...Geo.ALL].sort((a, b) => Geo.name(a[0]).localeCompare(Geo.name(b[0]), Geo.lang()));
      return `<div class="full fbox cpick"><span class="lbl">${esc(label)}</span><div class="seg" role="radiogroup" aria-label="${esc(label)}">${[['any', 'Из любой страны'], ['pick', 'Выбрать страны']].map(([m, t]) => `<label><input type="radio" name="wantBy" value="${m}"${(m === 'pick') === !!sel.length ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>
      <div class="cpbox"${sel.length ? '' : ' hidden'}><div class="cptop"><input type="search" data-cq placeholder="Найти страну" aria-label="Найти страну" autocomplete="off"><span class="meta">Выбрано: <b data-cn>${sel.length}</b></span></div>
      <div class="chips cplist" tabindex="0" role="group" aria-label="${esc(label)}">${list.map(([c]) => `<label data-w="${esc(Geo.words(c).toLowerCase())}"><input type="checkbox" name="${k}" value="${c}"${sel.includes(c) ? ' checked' : ''}>${Geo.tag(c)}</label>`).join('')}</div></div></div>`;
    }
    if (type === 'reach') return `<div class="full fbox reach"><span class="lbl">${esc(label)}${req} <small>увидят команды в кабинете</small></span><div class="seg three" role="radiogroup" aria-label="${esc(label)}">${Object.entries(REACH).map(([m, r], i) => `<label><input type="radio" name="reachBy" value="${m}"${i ? '' : ' checked'}><span>${r[0]}</span></label>`).join('')}</div><input name="reach" type="tel" maxlength="100" placeholder="${REACH.phone[1]}" aria-label="${esc(label)}" autocapitalize="none" autocorrect="off" spellcheck="false"></div>`;
    if (type === 'select') return `<label${o.wide ? ' class="full"' : ''}>${esc(label)}${req}<select ${attrs}>${o.opts.map(x => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`;
    if (type === 'textarea') return `<label class="full">${esc(label)}${hint}<textarea ${attrs}>${esc(v)}</textarea></label>`;
    const num = type === 'number' ? ` min="${o.min}" max="${o.max}"` : '';
    return `<label>${esc(label)}${req}${hint}<input type="${type}" ${attrs}${num} value="${esc(v)}"></label>`;
  }
  /* step: 1 or 2 = sign-up steps; empty = the whole profile (the sign-up contact picker is replaced by separate fields there) */
  const specOf = (role, step) => SPEC[role].filter(f => step ? f[3].s === step : f[2] !== 'reach');
  const fields = (role, data = {}, step = 0) => `<div class="fgrid">${specOf(role, step).map(f => field(f, data[f[0]])).join('')}</div>`;
  const igUrl = v => { const u = v.replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').split(/[/?#]/)[0]; return /^[\w.]{1,30}$/.test(u) ? 'https://www.instagram.com/' + u : ''; };
  function reachValue(form) {
    const by = form.querySelector('[name="reachBy"]:checked')?.value || 'phone', raw = (form.querySelector('[name="reach"]')?.value || '').trim();
    if (by === 'phone') return raw.replace(/\D/g, '').length >= 7 ? { phone: raw.slice(0, 30) } : null;
    if (by === 'telegram') { const u = tgUser(raw); return u.length >= 4 ? { telegram: u } : null; }
    const u = igUrl(raw); return u ? { contact: u } : null;
  }
  function collect(form, role, step = 0) {
    const o = {};
    for (const [k, , type] of specOf(role, step)) {
      if (type === 'chips') o[k] = [...form.querySelectorAll(`[name="${k}"]:checked`)].map(x => x.value);
      else if (type === 'countries') o[k] = form.querySelector('[name="wantBy"]:checked')?.value === 'pick' ? [...form.querySelectorAll(`[name="${k}"]:checked`)].map(x => x.value) : [];
      else if (type === 'seg') o[k] = form.querySelector(`[name="${k}"]:checked`)?.value || '';
      else if (type === 'reach') Object.assign(o, reachValue(form) || {});
      else { const el = form.querySelector(`[name="${k}"]`); if (el) o[k] = el.value.trim(); }
    }
    return o;
  }
  function mark(el) {
    if (!el) return;
    const box = el.closest('.fbox') || el.closest('label') || el;
    box.classList.add('invalid');
    const off = () => { box.classList.remove('invalid'); };
    box.addEventListener('input', off, { once: true }); box.addEventListener('change', off, { once: true });
    try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
    box.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  /* returns the label of the first empty required field and points at it */
  function missing(form, role, step = 0) {
    for (const [k, label, type, o] of specOf(role, step)) {
      if (!o.req) continue;
      const first = form.querySelector(`[name="${k}"]`);
      const ok = type === 'chips' || type === 'seg' ? form.querySelector(`[name="${k}"]:checked`) : type === 'reach' ? reachValue(form) : first?.value.trim();
      if (!ok) { mark(first); return label; }
    }
    if (role === 'mentor' && !step && !['phone', 'telegram', 'contact'].some(k => form.querySelector(`[name="${k}"]`)?.value.trim())) {
      mark(form.querySelector('[name="phone"]')); return 'Телефон, Telegram или другой контакт';
    }
    return null;
  }
  const cpSync = box => {
    box.querySelector('.cpbox').hidden = box.querySelector('[name="wantBy"]:checked')?.value !== 'pick';
    box.querySelector('[data-cn]').textContent = box.querySelectorAll('[name="want"]:checked').length;
    const q = box.querySelector('[data-cq]').value.trim().toLowerCase();
    for (const l of box.querySelectorAll('.cplist label')) l.hidden = !!q && !l.dataset.w.includes(q) && !l.firstElementChild.checked;
  };
  document.addEventListener('input', e => { const b = e.target.closest?.('.cpick'); if (b) cpSync(b); });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches?.('[data-cq]')) e.preventDefault(); });
  document.addEventListener('change', e => {
    const cp = e.target.closest?.('.cpick'); if (cp) cpSync(cp);
    if (e.target.name !== 'reachBy') return;
    const i = e.target.closest('.reach').querySelector('[name="reach"]'), r = REACH[e.target.value];
    i.type = r[2]; i.placeholder = r[1]; i.value = ''; i.focus();
  });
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
    const ig = /^https:\/\/(?:www\.)?instagram\.com\/([\w.]+)\/?$/.exec(o.contact || '');
    if (ig) out.push(`<a class="chip-link" href="${esc(o.contact)}" target="_blank" rel="noopener">Instagram @${esc(ig[1])}</a>`);
    else if (o.contact) out.push(/^https:\/\//.test(o.contact) ? `<a class="chip-link" href="${esc(o.contact)}" target="_blank" rel="noopener">${esc(o.contact)}</a>` : `<span class="chip-link">${esc(o.contact)}</span>`);
    return out.join('');
  }
  const BADGES = { certified: ['Сертифицированный ментор', 'b-cert'], ambassador: ['Амбассадор Aspire', 'b-amb'], star: ['Звезда сезона', 'b-star'] };
  const badges = o => Object.keys(BADGES).filter(k => o?.badges?.[k]).map(k => `<span class="hb ${BADGES[k][1]}">${BADGES[k][0]}</span>`).join('');
  /* 'Brazil, São Paulo' with a country name that follows the language */
  const place = o => [Geo.tag(o.country), esc(o.city || '')].filter(Boolean).join(', ');
  return { Geo, cpSync, HELP, LANGS, place, mark, BADGES, badges, contacts, tgUser, esc, SPEC, LBL, fields, collect, missing, api, msg, forOf, link, SKILLS, dparts, eventCard, paras, initials };
})();
