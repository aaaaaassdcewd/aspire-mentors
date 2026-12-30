# Aspire — менторы для команд «Келешек мектебі»

Сайт, где команды FLL Challenge и FTC школ «Келешек мектебі» находят менторов, а менторы находят команды. Есть кабинеты команды и ментора, поиск с фильтрами, запросы и предложения менторства, чат, мероприятия, админ-панель и три языка: казахский, русский, английский.

## Быстрый запуск (свой сервер + встроенная база данных)
1. Установите Node.js 18 или новее: https://nodejs.org
2. Скачайте репозиторий (Code → Download ZIP) и распакуйте.
3. Windows: `ЗАПУСК-Windows.bat`, Mac: `ЗАПУСК-Mac.command`, или в терминале: `node server.js`
4. Откройте http://localhost:3000

- Устанавливать ничего не нужно (`npm install` не нужен).
- База данных — папка `data/` (JSON-файлы). Резервная копия — скопировать папку.
- Настройки (`port`, `adminPassword`, `https`) лежат в `config.json`. Он создаётся при первом запуске, пароль админа сервер покажет в окне.
- Админ входит на обычной странице «Войти»: логин `admin` и пароль из `config.json`.

Подробная инструкция: `ПРОЧТИ-МЕНЯ.txt`.

---
# Aspire — mentors for FIRST robotics teams

**Live:** https://aspire-mentors.vercel.app

Aspire connects new FIRST LEGO League Challenge and FIRST Tech Challenge teams from the «Keleshek mektebi» school network in Kazakhstan with experienced teams and coaches who mentor them. It is run by the robotics team Aspire FTC (Astana) as an outreach project.

*Русская версия ниже.*

## Features

- **Accounts** for teams and mentors (email + password, signed HttpOnly session cookie).
- **Mentor matching**: teams browse approved mentors, filter by program (FLL / FTC) and skill, send a request; mentors accept or decline. Mentors set how many teams they can take.
- **Contacts**: phone / Telegram shared only with the matched mentor and the organizers.
- **Built-in chat** between a team and an approved mentor, with unread badges.
- **Events**: organizers publish workshops; teams and mentors sign up in one click.
- **Admin panel** (`/admin`): approve mentors, review teams and messages, manage events, edit site texts (About, FAQ, contacts), visit statistics, issue temporary passwords.

## Tech stack

- Static HTML/CSS/vanilla JS frontend (no build step).
- Vercel Serverless Functions (Node.js, ES modules) in `api/`.
- Vercel Blob (private store) as a JSON document store: `users/`, `chats/`, `events/`, `messages/`, `content/`, `stats/`.

```
index.html  app.js       landing page, registration and login
app.html    dash.js      user cabinet (mentors, teams, requests, chat, events, profile)
admin.html  admin.js     organizer panel
fields.js                shared form definitions and helpers
style.css                styles
api/_store.js            storage, auth, validation helpers (not an endpoint)
api/auth.js              register / login / logout
api/me.js                profile, mentor requests, event sign-ups
api/chat.js              conversations
api/admin.js             admin actions
api/content.js           public site content, contact form
api/stats.js  visit.js   public counters
```

## Run your own copy

1. Create a Vercel project from this repository (framework preset: **Other**, no build command).
2. Add a **Blob** store to the project (this sets `BLOB_READ_WRITE_TOKEN`).
3. Set environment variables:
   - `ADMIN_PASSWORD` — password for `/admin`
   - `SESSION_SECRET` — any long random string
4. Deploy.

No secrets are stored in this repository.

---

## Aspire — менторы для команд FLL и FTC

Платформа, где команды FLL Challenge и FTC из школ «Келешек мектебі» находят менторов — опытные команды и тренеров. Регистрация команд и менторов, выбор ментора и запросы, чат, контакты (телефон и Telegram видит только ментор команды), запись на мастер-классы и панель организаторов. Проект ведёт команда Aspire FTC (Астана).

Сайт: https://aspire-mentors.vercel.app


## Структура (v3)
- Публичные страницы: `index`, `about`, `how`, `events`, `faq`, `contacts`, `login`, `register`. Общий шаблон шапки и подвала лежит в `tools/build_pages.py`. После правки шаблона запустите `python3 tools/build_pages.py`.
- Кабинет: `app.html` + `dash.js`. Разделы: главная, поиск с фильтрами, запросы и предложения, сообщения, мероприятия, профиль.
- Встречные предложения: ментор предлагает менторство команде (`offer` / `withdrawOffer`), команда принимает или отклоняет (`acceptOffer` / `declineOffer`).
- Переводы (казахский, английский): `i18n.js`.

## Админ-панель (v4)
- Живёт внутри кабинета: `/app#admin`. Старый адрес `/admin` перенаправляет туда.
- Вход на обычной странице `/login`: логин `admin` и пароль из переменной `ADMIN_PASSWORD`. Можно и обычным аккаунтом, которому в админке выданы права («Сделать админом»).
- «Войти в аккаунт» открывает чужой кабинет в той же вкладке. Кнопка «Вернуться в админ-панель» возвращает обратно.

## Хостинг: Netlify
- Статика копируется в `dist/` (команда сборки в `netlify.toml`). Все `/api/*` обслуживает одна функция `netlify/functions/api.mjs`, она вызывает обработчики из `api/`.
- Данные лежат в Netlify Blobs, хранилище `aspire`. Адаптер `api/_blob.js` вне Netlify использует `@vercel/blob`.
- Переменные окружения: `ADMIN_PASSWORD`, `SESSION_SECRET`.

## Страны и регистрация
- Список стран: `countries.js` (названия на трёх языках) и `api/_countries.js` (коды для сервера). Новую страну добавляйте в оба файла.
- Поля регистрации: `fields.js`. Поле с `s: 1` или `s: 2` показывается на этом шаге регистрации, без `s` остаётся только в профиле.
- Открыть или закрыть весь сайт: `site-switch.js` (`true` — открыт, `false` — страница «Сайт обновляется»).
