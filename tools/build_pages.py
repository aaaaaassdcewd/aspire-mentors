#!/usr/bin/env python3
"""Builds the public pages from one shared layout. Run: python3 tools/build_pages.py"""
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent

NAV = [('about', '/about', 'Кто мы'), ('how', '/how', 'Как это работает'), ('countries', '/countries', 'Страны'), ('events', '/events', 'Мероприятия'),
       ('faq', '/faq', 'Вопросы'), ('contacts', '/contacts', 'Контакты')]


def page(slug, title, body, desc='Aspire — менторы для команд FLL и FTC школ «Келешек мектебі»: наставничество, мастер-классы, сообщество робототехников.'):
    links = ''.join(f'<a href="{h}"{" aria-current=\"page\"" if s == slug else ""}>{t}</a>' for s, h, t in NAV)
    return f'''<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta property="og:title" content="{title}">
<meta property="og:image" content="/logo.webp">
<link rel="icon" type="image/png" href="/favicon.png">
<meta name="theme-color" content="#000000">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Russo+One&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/style.css">
</head>
<body data-page="{slug}">
<a class="skip" href="#main">К содержанию</a>
<nav class="topnav"><div class="wrap">
<a class="brand" href="/" aria-label="Aspire — на главную"><img class="wordmark" src="/logo.webp" alt="Aspire" width="61" height="42"></a>
<button class="burger" id="burger" aria-label="Меню" aria-expanded="false" aria-controls="menu"><span></span><span></span><span></span></button>
<div class="links" id="menu">
{links}
<span class="navcta" id="navGuest"><a class="btn ghost sm" href="/login">Войти</a><a class="btn sm" href="/register">Регистрация</a></span>
<span class="navcta" id="navUser" hidden><a class="btn sm" href="/app">Мой кабинет</a></span>
</div>
</div></nav>
<main id="main">
{body}
</main>
<footer><div class="wrap">
<a class="brand" href="/" aria-label="Aspire"><img class="wordmark" src="/logo.webp" alt="Aspire" width="53" height="36" style="height:36px"></a>
<div class="flinks">{''.join(f'<a href="{h}">{t}</a>' for s, h, t in NAV)}<a href="/app">Кабинет</a></div>
<span>Проект для школ «Келешек мектебі» · FIRST LEGO League Challenge и FIRST Tech Challenge</span>
</div></footer>
<script src="/countries.js"></script>
<script src="/fields.js"></script>
<script src="/app.js" defer></script>
<script src="/i18n.js" defer></script>
</body>
</html>
'''


def head(h1, lead=''):
    return f'<section class="band pagehead"><div class="wrap"><h1>{h1}</h1>{f"<p>{lead}</p>" if lead else ""}</div></section>'


STEPS = '''<div class="steps">
<div class="step"><div class="n">1</div><h3>Аккаунт</h3><p>Выберите, кто вы: команда или ментор, и заполните два коротких шага.</p></div>
<div class="step"><div class="n">2</div><h3>Кабинет</h3><p>В кабинете видно всех проверенных менторов и другие команды FLL и FTC.</p></div>
<div class="step"><div class="n">3</div><h3>Запрос</h3><p>Команда выбирает ментора или ментор сам предлагает помощь команде. Вторая сторона подтверждает.</p></div>
<div class="step"><div class="n">4</div><h3>Работа</h3><p>Переписывайтесь во встроенном чате или в Telegram и договаривайтесь о занятиях.</p></div>
</div>'''

ROLES = '''<div class="roles">
<div class="role"><h3>Командам</h3><ul><li>Ментор под вашу программу: FLL Challenge или FTC</li><li>Фильтры по стране, языку и направлению — легко найти подходящего наставника</li><li>Менторы сами могут предложить вам помощь</li><li>Чат с ментором прямо в кабинете</li><li>Запись на мастер-классы в один клик</li></ul><a class="btn sm" href="/register?role=team">Зарегистрировать команду</a></div>
<div class="role"><h3>Менторам</h3><ul><li>Список команд, которым нужен наставник, с фильтрами</li><li>Предложите менторство команде в один клик</li><li>Вы сами решаете, сколько команд взять</li><li>Можно менторить онлайн из любой страны</li><li>Значок «Сертифицированный ментор» в профиле — команды сразу видят, что вы проверенный наставник</li></ul><a class="btn ghost sm" href="/register?role=mentor">Стать ментором</a></div>
</div>'''

PAGES = {
    'index': ('Aspire — менторы FLL и FTC', f'''
<header class="hero band" id="top"><div class="wrap">
<div>
<h1>Менторы для команд <span>FLL и&nbsp;FTC</span> школ «Келешек»</h1>
<p class="lead">Aspire соединяет команды FIRST LEGO League Challenge и FIRST Tech Challenge из школ «Келешек мектебі» с опытными командами-наставниками. Стать ментором можно из любой страны.</p>
<div class="cta">
<a class="btn" href="/register?role=team">Мы команда, ищем ментора</a>
<a class="btn ghost" href="/register?role=mentor">Я ментор, ищу команды</a>
</div>
<div class="stats">
<div><b id="sMentors">—</b>менторов</div>
<div><b id="sFll">—</b>команд FLL</div>
<div><b id="sFtc">—</b>команд FTC</div>
<div><b id="sCountries">—</b><a href="/countries">стран</a></div>
</div>
</div>
<div class="mark"><img src="/logo.webp" alt="Логотип Aspire" width="560" height="384"></div>
</div></header>

<section class="band"><div class="wrap">
<div class="sec-h"><h2>Как это работает</h2><p>Четыре шага от регистрации до первого занятия с наставником.</p></div>
{STEPS}
<div class="center-cta"><a class="btn ghost" href="/how">Подробнее</a></div>
</div></section>

<section class="band about"><div class="wrap">
{ROLES}
</div></section>

<section class="band"><div class="wrap">
<div class="sec-h"><h2>Ищем менторов по всему миру</h2><p>Команда выбирает, из каких стран хочет ментора. Синим отмечены страны, где ментор уже есть.</p></div>
<div class="cmini" id="cMini"></div>
<div class="center-cta"><a class="btn ghost" href="/countries">Все страны</a></div>
</div></section>

<section class="band events-band"><div class="wrap">
<div class="sec-h"><h2>Мероприятия</h2><a class="btn ghost sm" href="/events">Все мероприятия</a></div>
<div id="eventsList" class="events" data-limit="3"><div class="empty"><b>Загрузка…</b></div></div>
</div></section>

<section class="band" id="ambWrap" hidden><div class="wrap">
<div class="sec-h"><h2>Амбассадоры Aspire</h2><p>Ребята, которые представляют проект в своих школах и городах.</p></div>
<div class="people" id="amb"></div>
</div></section>

<section class="band ctaband"><div class="wrap">
<h2>Готовы начать?</h2>
<p>Регистрация займёт около минуты. После неё вы сразу попадёте в кабинет.</p>
<div class="cta"><a class="btn" href="/register">Регистрация</a><a class="btn ghost" href="/login">Войти</a></div>
</div></section>'''),

    'about': ('Кто мы — Aspire', head('Кто мы') + '''
<section class="band about"><div class="wrap">
<div class="about-grid">
<div>
<p class="about-lead" id="aLead">Aspire — проект робототехнической команды Aspire FTC из Астаны для школ «Келешек мектебі».</p>
<div class="about-text" id="aText"></div>
</div>
<div class="points" id="aPoints"></div>
</div>
<div id="ambWrap" hidden>
<h3 class="sub-h">Амбассадоры Aspire</h3>
<p class="meta" style="margin:-8px 0 18px">Ребята, которые представляют проект в своих школах и городах.</p>
<div class="people" id="amb"></div>
</div>
<div id="teamWrap" hidden>
<h3 class="sub-h">Команда проекта</h3>
<div class="people" id="team"></div>
</div>
</div></section>'''),

    'how': ('Как это работает — Aspire', head('Как это работает', 'Четыре шага от регистрации до первого занятия с наставником.') + f'''
<section class="band"><div class="wrap">{STEPS}{ROLES}
<div class="center-cta"><a class="btn" href="/register">Регистрация</a><a class="btn ghost" href="/faq">Частые вопросы</a></div>
</div></section>'''),

    'events': ('Мероприятия — Aspire', head('Мероприятия', 'Мастер-классы и встречи для команд. Записаться можно после входа в аккаунт.') + '''
<section class="band"><div class="wrap">
<div id="eventsList" class="events"><div class="empty"><b>Загрузка…</b></div></div>
</div></section>'''),

    'faq': ('Частые вопросы — Aspire', head('Частые вопросы') + '''
<section class="band"><div class="wrap faq-wrap">
<div class="faq" id="faqList"><div class="empty"><b>Загрузка…</b></div></div>
<div class="center-cta"><a class="btn ghost" href="/contacts">Контакты</a></div>
</div></section>'''),

    'contacts': ('Контакты — Aspire', head('Контакты', 'Есть вопрос, хотите провести мастер-класс или стать партнёром проекта? Напишите нам.') + '''
<section class="band"><div class="wrap reg">
<aside><div class="clinks" id="cLinks"></div></aside>
<form id="fMsg" class="panel" novalidate>
<p hidden><input name="bot-field" tabindex="-1" autocomplete="off"></p>
<div class="fgrid">
<label>Имя <span class="req">*</span><input name="name" maxlength="80" autocomplete="name"></label>
<label>Телефон, email или Telegram <span class="req">*</span><input name="contact" maxlength="120"></label>
<label class="full">Тема<select name="topic"><option>Вопрос</option><option>Хочу стать партнёром или спонсором</option><option>Хочу провести мастер-класс</option><option>Восстановить пароль</option><option>Другое</option></select></label>
<label class="full">Сообщение <span class="req">*</span><textarea name="text" maxlength="2000" rows="5"></textarea></label>
</div>
<div class="msg" id="mMsg"></div>
<button class="btn" type="submit">Отправить</button>
</form>
</div></section>'''),

    'login': ('Вход — Aspire', '''
<section class="band authband"><div class="authcard panel">
<h1>Вход</h1>
<p class="meta">Войдите, чтобы открыть кабинет команды или ментора.</p>
<form id="fLogin" novalidate>
<label>Email<input name="email" type="email" required autocomplete="username" inputmode="email" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="coach@mail.kz"></label>
<label>Пароль<input name="password" type="password" required autocomplete="current-password"></label>
<div class="msg" id="mLogin" role="alert"></div>
<button class="btn wide" type="submit">Войти</button>
</form>
<details class="pw forgot" id="forgot"><summary>Забыли пароль?</summary>
<form id="fForgot" novalidate>
<p class="note">Оставьте email аккаунта и как с вами связаться. Организаторы выдадут временный пароль, обычно в течение дня.</p>
<p hidden><input name="bot-field" tabindex="-1" autocomplete="off"></p>
<label>Email аккаунта<input name="email" type="email" inputmode="email" autocapitalize="none" autocomplete="email"></label>
<label>Телефон или Telegram<input name="contact" autocomplete="tel"></label>
<div class="msg" id="mForgot" role="status"></div>
<button class="btn ghost wide" type="submit">Отправить запрос</button>
</form></details>
<p class="note">Организаторы входят здесь же — админ-панель откроется в кабинете.</p>
<p class="authswitch">Нет аккаунта? <a href="/register">Регистрация</a></p>
</div></section>'''),

    'countries': ('Страны — Aspire', head('Страны', 'Мы ищем менторов из каждой страны, где есть команды FTC. Нет вашей страны? Станьте первыми.') + '''
<section class="band"><div class="wrap">
<div class="cbar"><p class="cnum"><span>Страны с менторами</span> <b id="cHave">0 из 70</b></p>
<input id="cq" type="search" placeholder="Найти страну" aria-label="Найти страну"></div>
<div id="cList"></div>
<div class="empty" id="cNone" hidden><b>Такой страны нет в списке</b>Вы всё равно можете стать ментором: при регистрации выберите «Другая страна».<div class="center-cta"><a class="btn sm" href="/register?role=mentor&amp;country=XX">Стать ментором</a></div></div>
</div></section>'''),

    '404': ('Страница не найдена — Aspire', '''
<section class="band authband"><div class="authcard panel" style="text-align:center">
<h1>Страница не найдена</h1>
<p class="meta">Возможно, ссылка устарела или в адресе опечатка.</p>
<div class="center-cta" style="margin-top:0"><a class="btn" href="/">На главную</a><a class="btn ghost" href="/app">Мой кабинет</a></div>
</div></section>'''),

    'register': ('Регистрация — Aspire', '''
<section class="band authband"><div class="regbox">
<div id="regChoice">
<h1>Кто вы?</h1>
<p class="meta">Выберите, и мы покажем только нужные поля. Регистрация займёт около минуты.</p>
<div class="choice">
<button type="button" class="pick" data-role="team"><span class="pick-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg></span><b>Мы команда, ищем ментора</b><span class="meta">Для команд FLL Challenge и FTC из школ «Келешек мектебі»</span></button>
<button type="button" class="pick" data-role="mentor"><span class="pick-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.6 3.5-5.5 6.5-5.5s5.5 1.9 6.5 5.5"/><path d="M18 7v6M15 10h6"/></svg></span><b>Я ментор, ищу команды</b><span class="meta">Для опытных команд и наставников из любой страны</span></button>
</div>
<p class="authswitch">Уже есть аккаунт? <a href="/login">Войти</a></p>
</div>
<form id="fReg" class="panel" novalidate hidden>
<p hidden><input name="bot-field" tabindex="-1" autocomplete="off"></p>
<div class="reghead"><div><h1 id="regTitle">Регистрация команды</h1><p class="meta" id="regStep" aria-live="polite">Шаг 1 из 2</p></div><button type="button" class="linkbtn" id="regSwitch">Я не команда</button></div>
<div class="prog" aria-hidden="true"><i></i><i></i></div>
<div id="step1"></div>
<div id="step2" hidden>
<div id="step2f"></div>
<div class="fgrid">
<label>Email <span class="req">*</span> <small>это ваш логин</small><input name="email" type="email" required autocomplete="email" maxlength="120" placeholder="name@mail.com" inputmode="email" autocapitalize="none" autocorrect="off" spellcheck="false"></label>
<label>Пароль <span class="req">*</span> <small>не короче 8 символов</small><input name="password" type="password" required autocomplete="new-password" minlength="8"></label>
</div>
</div>
<div class="msg" id="mReg" role="alert"></div>
<div class="regbtns"><button class="btn ghost" type="button" id="regBack">Назад</button><button class="btn" type="submit" id="regBtn">Далее</button></div>
<p class="note" id="regNote"></p>
</form>
</div></section>'''),
}

for slug, (title, body) in PAGES.items():
    (ROOT / f'{slug}.html').write_text(page(slug, title, body), encoding='utf-8')
    print('built', slug)
