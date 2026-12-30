/* Countries with active FTC teams (FTCScout, seasons 2025-26 and 2026-27).
   To add a country: put [code, Russian, Kazakh, English] in its region and add the code to api/_countries.js. */
window.AspireGeo = (() => {
  const REGIONS = [
    { ru: "Казахстан и Центральная Азия", kk: "Қазақстан және Орталық Азия", en: "Kazakhstan and Central Asia", list: [
      ["KZ","Казахстан","Қазақстан","Kazakhstan"],
      ["KG","Кыргызстан","Қырғызстан","Kyrgyzstan"],
      ["UZ","Узбекистан","Өзбекстан","Uzbekistan"],
      ["TM","Туркменистан","Түрікменстан","Turkmenistan"]
    ] },
    { ru: "Европа", kk: "Еуропа", en: "Europe", list: [
      ["GB","Великобритания","Ұлыбритания","United Kingdom"],
      ["BE","Бельгия","Бельгия","Belgium"],
      ["HU","Венгрия","Венгрия","Hungary"],
      ["DE","Германия","Германия","Germany"],
      ["GR","Греция","Грекия","Greece"],
      ["DK","Дания","Дания","Denmark"],
      ["ES","Испания","Испания","Spain"],
      ["IT","Италия","Италия","Italy"],
      ["CY","Кипр","Кипр","Cyprus"],
      ["LT","Литва","Литва","Lithuania"],
      ["MD","Молдова","Молдова","Moldova"],
      ["NL","Нидерланды","Нидерланд","Netherlands"],
      ["PL","Польша","Польша","Poland"],
      ["PT","Португалия","Португалия","Portugal"],
      ["RO","Румыния","Румыния","Romania"],
      ["MK","Северная Македония","Солтүстік Македония","North Macedonia"],
      ["RS","Сербия","Сербия","Serbia"],
      ["SM","Сан-Марино","Сан-Марино","San Marino"],
      ["SI","Словения","Словения","Slovenia"],
      ["UA","Украина","Украина","Ukraine"],
      ["FR","Франция","Франция","France"],
      ["CZ","Чехия","Чехия","Czechia"],
      ["CH","Швейцария","Швейцария","Switzerland"],
      ["SE","Швеция","Швеция","Sweden"],
      ["RU","Россия","Ресей","Russia"]
    ] },
    { ru: "Азия и Ближний Восток", kk: "Азия және Таяу Шығыс", en: "Asia and the Middle East", list: [
      ["VN","Вьетнам","Вьетнам","Vietnam"],
      ["IL","Израиль","Израиль","Israel"],
      ["IN","Индия","Үндістан","India"],
      ["ID","Индонезия","Индонезия","Indonesia"],
      ["JO","Иордания","Иордания","Jordan"],
      ["QA","Катар","Катар","Qatar"],
      ["CN","Китай","Қытай","China"],
      ["HK","Гонконг","Гонконг","Hong Kong"],
      ["LA","Лаос","Лаос","Laos"],
      ["MY","Малайзия","Малайзия","Malaysia"],
      ["AE","ОАЭ","БАӘ","UAE"],
      ["SG","Сингапур","Сингапур","Singapore"],
      ["TH","Таиланд","Таиланд","Thailand"],
      ["TW","Тайвань","Тайвань","Taiwan"],
      ["TR","Турция","Түркия","Türkiye"],
      ["PH","Филиппины","Филиппин аралдары","Philippines"],
      ["LK","Шри-Ланка","Шри-Ланка","Sri Lanka"],
      ["KR","Южная Корея","Оңтүстік Корея","South Korea"],
      ["JP","Япония","Жапония","Japan"]
    ] },
    { ru: "Америка", kk: "Америка", en: "The Americas", list: [
      ["AR","Аргентина","Аргентина","Argentina"],
      ["BR","Бразилия","Бразилия","Brazil"],
      ["VE","Венесуэла","Венесуэла","Venezuela"],
      ["HT","Гаити","Гаити","Haiti"],
      ["CA","Канада","Канада","Canada"],
      ["CO","Колумбия","Колумбия","Colombia"],
      ["MX","Мексика","Мексика","Mexico"],
      ["PY","Парагвай","Парагвай","Paraguay"],
      ["US","США","АҚШ","USA"],
      ["SV","Сальвадор","Сальвадор","El Salvador"],
      ["TT","Тринидад и Тобаго","Тринидад және Тобаго","Trinidad and Tobago"],
      ["EC","Эквадор","Эквадор","Ecuador"],
      ["JM","Ямайка","Ямайка","Jamaica"]
    ] },
    { ru: "Африка", kk: "Африка", en: "Africa", list: [
      ["ZW","Зимбабве","Зимбабве","Zimbabwe"],
      ["LY","Ливия","Ливия","Libya"],
      ["MA","Марокко","Марокко","Morocco"],
      ["NG","Нигерия","Нигерия","Nigeria"],
      ["SZ","Эсватини","Эсватини","Eswatini"],
      ["ET","Эфиопия","Эфиопия","Ethiopia"],
      ["ZA","ЮАР","ОАР","South Africa"]
    ] },
    { ru: "Австралия и Океания", kk: "Аустралия және Океания", en: "Australia and Oceania", list: [
      ["AU","Австралия","Аустралия","Australia"],
      ["NZ","Новая Зеландия","Жаңа Зеландия","New Zealand"]
    ] },
  ];
  const OTHER = ['XX', 'Другая страна', 'Басқа ел', 'Other country'];
  const ALL = REGIONS.flatMap(r => r.list), BY = Object.fromEntries([...ALL, OTHER].map(c => [c[0], c]));
  const PICK = { ru: 'Выберите страну', kk: 'Елді таңдаңыз', en: 'Choose a country' };
  const ANY = { ru: 'Все страны', kk: 'Барлық елдер', en: 'All countries' };
  const COL = { ru: 1, kk: 2, en: 3 };
  /* page language: ?lang=, then the saved choice, then the browser. Russian for the CIS, English for everyone else */
  let L = '';
  try { L = new URLSearchParams(location.search).get('lang') || ''; if (!COL[L]) L = localStorage.getItem('aspire-lang') || ''; } catch (e) {}
  if (!COL[L]) { const n = (navigator.language || '').toLowerCase().slice(0, 2); L = n === 'kk' ? 'kk' : ['ru', 'be', 'ky', 'uz', 'tg', 'tk', 'uk'].includes(n) ? 'ru' : 'en'; }
  document.documentElement.lang = L;
  const lang = () => COL[document.documentElement.lang] ? document.documentElement.lang : 'ru';
  const name = (code, l = lang()) => BY[code]?.[COL[l]] || '';
  /* a name in the page that follows the language switch */
  const tag = code => BY[code] ? `<span data-noi18n data-cc="${code}">${name(code)}</span>` : '';
  const words = code => (BY[code] || []).slice(1).join(' ');
  function options(sel, { any = false, only = null } = {}) {
    const l = lang(), cmp = (a, b) => a[COL[l]].localeCompare(b[COL[l]], l);
    let list = [...ALL].filter(c => !only || only.includes(c[0])).sort(cmp);
    if (!only) list = [BY.KZ, ...list.filter(c => c[0] !== 'KZ')];
    if (!only || only.includes('XX')) list.push(OTHER);
    return `<option value="">${(any ? ANY : PICK)[l]}</option>` + list.map(c => `<option value="${c[0]}"${c[0] === sel ? ' selected' : ''}>${c[COL[l]]}</option>`).join('');
  }
  /* called when the language changes */
  function refresh() {
    for (const el of document.querySelectorAll('[data-cc]')) el.textContent = name(el.dataset.cc);
    for (const s of document.querySelectorAll('select[data-geo]')) s.innerHTML = options(s.value, { any: s.dataset.geo === 'any', only: s.dataset.only ? s.dataset.only.split(' ') : null });
    document.dispatchEvent(new Event('aspire-lang'));
  }
  return { REGIONS, ALL, name, tag, words, options, refresh, lang, has: c => !!BY[c] };
})();
