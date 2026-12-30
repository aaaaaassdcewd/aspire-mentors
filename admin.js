{
const A=window.Aspire,$=s=>document.querySelector(s),esc=A.esc;
const EMBED=!!window.ASPIRE_ADMIN_EMBED;
let pw='',data=null,view='teams',q='',editing=null,cab=null;
const store={get(){try{return sessionStorage.getItem('aspire-admin')||''}catch(e){return ''}},set(v){try{v?sessionStorage.setItem('aspire-admin',v):sessionStorage.removeItem('aspire-admin')}catch(e){}}};
const day=d=>new Date(d).toLocaleDateString('en-CA',{timeZone:'Asia/Almaty'});
const when=d=>d?new Date(d).toLocaleString('ru-RU',{timeZone:'Asia/Almaty',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'';
const say=(t,ok)=>A.msg($('#pMsg'),t,ok);

async function call(body){
  const r=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify(EMBED?body:{password:pw,...body})});
  let d={};try{d=await r.json()}catch(e){}
  if(r.status===401)throw new Error('auth');
  if(!r.ok)throw new Error(d.error||'Не удалось выполнить действие.');
  return d;
}
async function load(){
  try{data=await call({action:'list'});render()}
  catch(e){if(e.message==='auth'){logout();A.msg($('#lMsg'),'Неверный пароль.',false)}else say('Не удалось загрузить данные. Нажмите «Обновить».',false)}
}
function show(on){if(EMBED)return;$('#loginBox').hidden=on;$('#panel').hidden=!on;$('#logout').hidden=!on}
function logout(){if(EMBED){location.href='/login?next=/app%23admin';return}pw='';store.set('');show(false)}

const dl=pairs=>'<dl>'+pairs.filter(p=>p[1]!=null&&String(p[1]).length).map(([k,val])=>`<dt>${k}</dt><dd>${esc(Array.isArray(val)?val.join(', '):val)}</dd>`).join('')+'</dl>';
const search=()=>`<div class="filters"><input id="aq" type="search" placeholder="Поиск" aria-label="Поиск" value="${esc(q)}"></div>`;
const hit=o=>!q||(JSON.stringify(o)+(o.role==='mentor'?A.Geo.words(o.country||'KZ'):'')).toLowerCase().includes(q.toLowerCase());
const uidOf=p=>String(p||'').slice(6,30);
const badgeBtns=a=>a.account?(a.role==='mentor'?['certified','ambassador','star']:['ambassador','star']).map(k=>{const on=!!a.badges?.[k];return `<button class="btn ghost sm${on?' on':''}" data-badge="${k}" data-bpath="${esc(a.path)}" data-on="${on?'0':'1'}">${on?'✓ ':'+ '}${esc(A.BADGES[k][0])}</button>`}).join(''):'';
const roleBtn=a=>`<button class="btn ghost sm" data-role="${a.role==='mentor'?'team':'mentor'}" data-rpath="${esc(a.path)}" data-name="${esc(a.name)}">${a.role==='mentor'?'Перевести в команды':'Перевести в менторы'}</button>`;
const admBtn=a=>a.account?`<button class="btn ghost sm${a.admin?' on':''}" data-adm="${esc(a.path)}" data-on="${a.admin?'0':'1'}" data-name="${esc(a.name)}">${a.admin?'✓ Админ (снять права)':'Сделать админом'}</button>`:'';
const userActs=a=>a.account?`<div class="acts"><button class="btn sm" data-cab="${esc(a.path)}">Открыть кабинет</button>${badgeBtns(a)}</div><div class="acts"><button class="btn ghost sm" data-reset="${esc(a.path)}">Выдать временный пароль</button>${roleBtn(a)}${admBtn(a)}<button class="btn ghost sm danger" data-del="${esc(a.path)}" data-name="${esc(a.name)}">Удалить</button></div><div class="msg" data-out="${esc(a.path)}"></div>`
  :`<div class="acts"><button class="btn ghost sm danger" data-del="${esc(a.path)}" data-name="${esc(a.name)}">Удалить заявку</button></div>`;
const st={pending:'ждёт ответа',accepted:'принял',declined:'отказал'};

function render(){
  const v=data.visits||{total:0,days:{}},days=v.days||{};
  $('#kTotal').textContent=v.total||0;$('#kToday').textContent=days[day(Date.now())]||0;
  $('#kTeams').textContent=data.teams.length;$('#kMentors').textContent=data.mentors.length;
  $('#kPending').textContent=data.mentors.filter(m=>!m.approved).length;
  const unread=data.messages.filter(m=>!m.read).length;$('#kMsgs').textContent=unread;
  const rows=[];for(let i=13;i>=0;i--){const d=day(Date.now()-i*864e5);rows.push([d,days[d]||0])}
  const max=Math.max(1,...rows.map(r=>r[1]));
  $('#bars').innerHTML=rows.map(([d,n])=>`<div class="bar"><span>${esc(new Date(d+'T12:00').toLocaleDateString('ru-RU',{day:'numeric',month:'short'}))}</span><i style="width:${n/max*100}%"></i><em>${n}</em></div>`).join('');
  for(const b of document.querySelectorAll('#atabs .tab')){b.setAttribute('aria-selected',b.dataset.v===view);if(b.dataset.v==='messages')b.textContent='Сообщения'+(unread?` (${unread})`:'');if(b.dataset.v==='mentors'){const p=data.mentors.filter(m=>!m.approved).length;b.textContent='Менторы'+(p?` (${p} ждут)`:'')}}
  const el=$('#aview'),empty=t=>`<div class="empty"><b>Пока пусто</b>${t}</div>`;
  if(cab){el.innerHTML=cabView(cab,empty);return}

  if(view==='teams'){
    const list=data.teams.filter(hit);
    el.innerHTML=search()+(list.length?`<div class="apps">${list.map(a=>`<article class="app"><h3>${esc(a.name)}${a.number?' <span class="meta">#'+esc(a.number)+'</span>':''} <span class="tag">${esc(a.program||'FLL Challenge')}</span> ${A.badges(a)}</h3><div class="meta">${esc(when(a.createdAt))}</div>
      ${dl([['Аккаунт',a.account?a.email:'старая заявка без аккаунта'],['Ментор',a.mentorName?a.mentorName+' ('+(st[a.requestStatus]||'')+')':'не выбран'],['Школа',a.school],['Город',a.city],['Тренер',a.coach],['Телефон',a.phone],['Telegram',a.telegram?'@'+a.telegram:''],['Участников',a.members],['Опыт',a.exp],['Нужна помощь',a.help],['Хотят ментора из',(a.want||[]).map(c=>A.Geo.name(c))],['Комментарий',a.note],['Последний вход',when(a.lastSeen)]])}${userActs(a)}</article>`).join('')}</div>`:empty('Зарегистрированные команды появятся здесь.'));
  }else if(view==='mentors'){
    const list=data.mentors.filter(hit).sort((a,b)=>(a.approved?1:0)-(b.approved?1:0));
    el.innerHTML=search()+(list.length?`<div class="apps">${list.map(a=>`<article class="app"><h3>${esc(a.name)} <span class="badge ${a.approved?'on':''}">${a.approved?'Одобрен':'Ждёт проверки'}</span> ${A.badges(a)}</h3><div class="meta">${esc(when(a.createdAt))}</div>
      ${dl([['Аккаунт',a.account?a.email:'старая заявка без аккаунта'],['Менторит',a.mentor_for],['Опыт',a.program],['Страна',A.Geo.name(a.country||'KZ')],['Город',a.city],['Языки',a.langs],['Номер',a.number],['Формат',a.format],['Мест',a.slots],['Команды',a.taken?.length?a.taken:null],['Направления',a.skills],['Достижения',a.awards],['Телефон',a.phone],['Telegram',a.telegram?'@'+a.telegram:''],['Другие контакты',a.contact],['Последний вход',when(a.lastSeen)]])}
      <div class="acts"><button class="btn sm ${a.approved?'ghost':''}" data-path="${esc(a.path)}" data-approve="${a.approved?'0':'1'}">${a.approved?'Снять одобрение':'Одобрить — команды увидят ментора'}</button></div>${userActs(a)}</article>`).join('')}</div>`:empty('Зарегистрированные менторы появятся здесь.'));
  }else if(view==='countries'){
    const by={};for(const m of data.mentors)(by[m.country||'KZ']??=[]).push(m);
    const want={};for(const t of data.teams)for(const c of t.want||[])want[c]=(want[c]||0)+1;
    const ok=c=>(by[c]||[]).some(m=>m.approved),have=A.Geo.ALL.filter(c=>ok(c[0])).length;
    el.innerHTML=search()+`<p class="meta">Одобренные менторы есть в ${have} из ${A.Geo.ALL.length} стран. Эти страны видны на странице <a href="/countries">«Страны»</a>.</p>`+
      A.Geo.REGIONS.map(r=>{const list=r.list.filter(c=>!q||A.Geo.words(c[0]).toLowerCase().includes(q.toLowerCase()));
        return list.length?`<h3 class="sub-h">${esc(r.ru)}</h3><div class="cgrid">${list.map(([c])=>`<div class="country${ok(c)?' on':''}"><b>${esc(A.Geo.name(c))}</b><span>${by[c]?esc(by[c].map(m=>m.name+(m.approved?'':' (ждёт проверки)')).join(', ')):'нет ментора'}</span>${want[c]?`<span class="cwant">Ждут команд: ${want[c]}</span>`:''}</div>`).join('')}</div>`:''}).join('')+
      (by.XX?`<h3 class="sub-h">Другая страна</h3><div class="cgrid"><div class="country"><span>${esc(by.XX.map(m=>m.name).join(', '))}</span></div></div>`:'');
  }else if(view==='messages'){
    const list=data.messages.filter(hit);
    el.innerHTML=search()+(list.length?`<div class="apps">${list.map(m=>`<article class="app${m.read?' read':''}"><h3>${esc(m.name)} <span class="badge ${m.read?'on':''}">${m.read?'Прочитано':'Новое'}</span></h3><div class="meta">${esc(when(m.createdAt))} · ${esc(m.topic)}</div>
      ${dl([['Контакт',m.contact]])}${A.paras(m.text)}
      <div class="acts"><button class="btn ghost sm" data-mark="${esc(m.path)}" data-read="${m.read?'0':'1'}">${m.read?'Отметить новым':'Отметить прочитанным'}</button><button class="btn ghost sm danger" data-del="${esc(m.path)}" data-name="сообщение от ${esc(m.name)}">Удалить</button></div></article>`).join('')}</div>`:empty('Сообщения из формы «Контакты» появятся здесь.'));
  }else if(view==='events'){
    const e=editing||{title:'',date:'',place:'',desc:'',program:'Все',capacity:''};
    el.innerHTML=`<form id="evForm" class="panel" novalidate><h3 style="font-size:22px">${editing?.id?'Изменить мероприятие':'Новое мероприятие'}</h3>
    <div class="fgrid"><label class="full">Название <span class="req">*</span><input name="title" maxlength="120" value="${esc(e.title)}" placeholder="Мастер-класс по программированию"></label>
    <label>Дата и время (Астана) <span class="req">*</span><input name="date" type="datetime-local" value="${esc(e.date)}"></label>
    <label>Место<input name="place" maxlength="160" value="${esc(e.place)}" placeholder="Адрес или онлайн"></label>
    <label>Для кого<select name="program">${['Все','FLL Challenge','FTC'].map(p=>`<option${p===e.program?' selected':''}>${p}</option>`).join('')}</select></label>
    <label>Мест <small>0 — без ограничения</small><input name="capacity" type="number" min="0" max="1000" value="${esc(e.capacity)}"></label>
    <label class="full">Описание<textarea name="desc" maxlength="1500">${esc(e.desc)}</textarea></label></div>
    <div class="acts"><button class="btn" type="submit">${editing?.id?'Сохранить':'Опубликовать'}</button>${editing?'<button class="btn ghost" type="button" data-evcancel>Отмена</button>':''}</div></form>
    <h3 class="sub-h">Все мероприятия</h3>`+(data.events.length?`<div class="apps">${[...data.events].reverse().map(ev=>`<article class="app"><h3>${esc(ev.title)} <span class="tag">${esc(ev.program)}</span></h3>
      <div class="meta">${esc(ev.date.replace('T',' '))} · ${esc(ev.place||'место не указано')} · записались ${ev.signups.length}${ev.capacity?' из '+ev.capacity:''}</div>
      ${ev.signups.length?`<details class="pw"><summary>Список записавшихся</summary><dl>${ev.signups.map(s=>`<dt>${esc(s.name)}</dt><dd>${esc(s.role==='team'?'команда':'ментор')} · ${esc(s.email||'')} ${esc(s.phone||'')}</dd>`).join('')}</dl></details>`:''}
      <div class="acts"><button class="btn ghost sm" data-evedit="${esc(ev.id)}">Изменить</button><button class="btn ghost sm danger" data-evdel="${esc(ev.id)}" data-name="${esc(ev.title)}">Удалить</button></div></article>`).join('')}</div>`:empty('Создайте первое мероприятие формой выше.'));
  }else if(view==='site'){
    const c=data.content;
    const rowsOf=(arr,f,n)=>[...arr,...Array(Math.max(0,n-arr.length)).fill({})].map(f).join('');
    el.innerHTML=`<form id="siteForm" class="panel" novalidate>
    <h3 style="font-size:22px">Кто мы</h3>
    <label>Короткое описание (первая строка)<input name="lead" maxlength="300" value="${esc(c.about.lead)}"></label>
    <label>Текст <small>пустая строка между абзацами</small><textarea name="text" rows="7" maxlength="3000">${esc(c.about.text)}</textarea></label>
    <span class="lbl">Ключевые пункты</span><div class="rows">${rowsOf(c.about.points,p=>`<div class="row2" data-g="points"><input data-k="t" maxlength="60" placeholder="Заголовок" value="${esc(p.t||'')}"><input data-k="d" maxlength="240" placeholder="Описание" value="${esc(p.d||'')}"></div>`,4)}</div>
    <h3 style="font-size:22px;margin-top:10px">Команда проекта</h3><p class="note">Пустые строки не публикуются. Если никого не указать, блок на сайте скрыт.</p>
    <div class="rows">${rowsOf(c.team,p=>`<div class="row3" data-g="team"><input data-k="name" maxlength="80" placeholder="Имя" value="${esc(p.name||'')}"><input data-k="role" maxlength="80" placeholder="Роль" value="${esc(p.role||'')}"><input data-k="bio" maxlength="300" placeholder="Пара слов о себе" value="${esc(p.bio||'')}"></div>`,c.team.length+3)}</div>
    <h3 style="font-size:22px;margin-top:10px">Частые вопросы</h3>
    <div class="rows">${rowsOf(c.faq,p=>`<div class="row2 tall" data-g="faq"><input data-k="q" maxlength="200" placeholder="Вопрос" value="${esc(p.q||'')}"><textarea data-k="a" maxlength="1200" placeholder="Ответ">${esc(p.a||'')}</textarea></div>`,c.faq.length+2)}</div>
    <h3 style="font-size:22px;margin-top:10px">Контакты</h3>
    <div class="fgrid">${[['instagram','Instagram','https://instagram.com/... или @ник'],['telegram','Telegram','@ник или ссылка'],['email','Email',''],['phone','Телефон',''],['city','Город','']].map(([k,l,ph])=>`<label>${l}<input data-c="${k}" maxlength="120" placeholder="${esc(ph)}" value="${esc(c.contacts[k]||'')}"></label>`).join('')}</div>
    <div class="acts"><button class="btn" type="submit">Сохранить тексты</button><a class="btn ghost" href="/#about" target="_blank" rel="noopener">Посмотреть на сайте</a></div></form>`;
  }
}

const rst={pending:'ждёт ответа',accepted:'принят',declined:'отказ'};
function cabView(c,empty){
  const u=c.user,team=u.role==='team';
  const prof=team?[['Email',u.email],['Программа',u.program],['Номер',u.number],['Школа',u.school],['Город',u.city],['Тренер',u.coach],['Телефон',u.phone],['Telegram',u.telegram?'@'+u.telegram:''],['Участников',u.members],['Опыт',u.exp],['Нужна помощь',u.help],['Хотят ментора из',(u.want||[]).map(c=>A.Geo.name(c))],['Комментарий',u.note]]
    :[['Email',u.email],['Статус',u.approved?'одобрен':'ждёт проверки'],['Менторит',u.mentor_for],['Опыт',u.program],['Страна',A.Geo.name(u.country||'KZ')],['Город',u.city],['Языки',u.langs],['Номер',u.number],['Формат',u.format],['Мест',u.slots],['Направления',u.skills],['Достижения',u.awards],['Телефон',u.phone],['Telegram',u.telegram?'@'+u.telegram:''],['Другие контакты',u.contact]];
  return `<div class="cab-head"><button class="btn ghost sm" data-cabback>← Назад к списку</button><button class="btn ghost sm" data-cab="${esc(u.path)}">Обновить</button></div>
  <article class="app"><h3>${esc(u.name)} <span class="tag">${team?'Команда':'Ментор'}</span> ${A.badges(u)}</h3>
  <div class="meta">Аккаунт создан ${esc(when(u.createdAt))} · последний вход: ${esc(u.lastSeen?when(u.lastSeen):'нет данных')}</div>
  ${dl(prof)}<div class="acts">${badgeBtns(u)}</div><div class="acts"><button class="btn ghost sm" data-reset="${esc(u.path)}">Выдать временный пароль</button>${roleBtn(u)}${admBtn(u)}</div><div class="msg" data-out="${esc(u.path)}"></div></article>
  <h3 class="sub-h">${team?'Ментор команды':'Команды (менти)'}</h3>
  ${c.rel.length?`<div class="apps">${c.rel.map(r=>`<div class="app rel"><b>${esc(r.name)}${r.program?' <span class="tag">'+esc(r.program)+'</span>':''}</b><span class="badge ${r.status==='accepted'?'on':r.status==='declined'?'off':''}">${esc(rst[r.status]||r.status)}</span><span class="meta">${esc(when(r.at))}</span></div>`).join('')}</div>`:empty(team?'Команда ещё не выбрала ментора.':'Запросов от команд пока нет.')}
  <h3 class="sub-h">Мероприятия</h3>
  ${c.events.length?`<div class="apps">${c.events.map(e=>`<div class="app rel"><b>${esc(e.title)}</b><span class="meta">${esc(String(e.date).replace('T',' '))}</span></div>`).join('')}</div>`:empty('Не записан ни на одно мероприятие.')}
  <h3 class="sub-h">Переписка</h3>
  ${c.chats.length?`<div class="apps">${c.chats.map(ch=>`<details class="pw" data-chatpath="${esc(ch.path)}"><summary>С «${esc(ch.with)}» · сообщений: ${ch.count} · ${esc(when(ch.last))}</summary><div class="msgs adm" data-chatbox><p class="meta">Загрузка…</p></div></details>`).join('')}</div>`:empty('Переписки нет.')}`;
}
async function openCab(path,btn){
  if(btn)btn.disabled=true;
  try{cab=await call({action:'cabinet',path});render();window.scrollTo({top:$('#atabs').offsetTop-80})}
  catch(e){if(e.message==='auth'){logout();return}say(e.message,false);if(btn)btn.disabled=false}
}
function collectSite(f){
  const g=n=>[...f.querySelectorAll(`[data-g="${n}"]`)].map(r=>Object.fromEntries([...r.querySelectorAll('[data-k]')].map(i=>[i.dataset.k,i.value.trim()])));
  return{about:{lead:f.querySelector('[name=lead]').value,text:f.querySelector('[name=text]').value,points:g('points')},team:g('team'),faq:g('faq'),
    contacts:Object.fromEntries([...f.querySelectorAll('[data-c]')].map(i=>[i.dataset.c,i.value.trim()]))};
}
async function doAct(body,okText,btn,after){
  if(btn)btn.disabled=true;
  try{const r=await call(body);if(after)after(r);else{await load();say(okText,true)}}
  catch(e){if(e.message==='auth'){logout();return}say(e.message,false);if(btn)btn.disabled=false}
}

$('#atabs').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;view=b.dataset.v;q='';cab=null;$('#pMsg').className='msg';render()});
$('#aview').addEventListener('input',e=>{if(e.target.id==='aq'){q=e.target.value;const p=e.target.selectionStart;render();const i=$('#aq');i.focus();i.setSelectionRange(p,p)}});
$('#aview').addEventListener('click',e=>{
  const t=e.target.closest('button,a');if(!t)return;const d=t.dataset;
  if(d.cab){openCab(d.cab,t);return}
  if('cabback' in d){cab=null;render();return}
  if(d.badge){doAct({action:'setBadge',path:d.bpath,badge:d.badge,on:d.on==='1'},'',t,async()=>{await load();if(cab)await openCab(cab.user.path);say(d.on==='1'?'Значок выдан.':'Значок снят.',true)});return}
  if(d.adm){const on=d.on==='1';if(!confirm(on?`Дать «${d.name}» права администратора? Он сможет входить в админ-панель со своего аккаунта.`:`Снять с «${d.name}» права администратора?`))return;
    doAct({action:'setAdmin',path:d.adm,on},'',t,async()=>{await load();if(cab)await openCab(cab.user.path);say(on?'Права администратора выданы.':'Права администратора сняты.',true)});return}
  if(d.role){const toM=d.role==='mentor';if(!confirm(toM?`Перевести «${d.name}» в менторы? Текущий ментор и предложения этой команды будут сброшены. Ментор сразу станет одобренным.`:`Перевести «${d.name}» в команды? Все команды этого ментора останутся без ментора, его предложения будут отозваны.`))return;
    doAct({action:'setRole',path:d.rpath,role:d.role},'',t,async()=>{await load();if(cab)await openCab(cab.user.path);say(toM?'Аккаунт переведён в менторы.':'Аккаунт переведён в команды.',true)});return}
  if(d.approve)doAct({action:'approve',path:d.path,approved:d.approve==='1'},d.approve==='1'?'Ментор одобрен.':'Одобрение снято.',t);
  else if(d.reset){if(!confirm('Выдать новый временный пароль? Старый перестанет работать.'))return;
    doAct({action:'resetPassword',path:d.reset},'',t,r=>{t.disabled=false;const o=document.querySelector(`[data-out="${CSS.escape(d.reset)}"]`);A.msg(o,'Временный пароль: '+r.password+' — передайте его владельцу аккаунта, он сможет сменить пароль в профиле.',true)})}
  else if(d.del){if(!confirm(`Удалить «${d.name}»? Это действие нельзя отменить.`))return;doAct({action:'delete',path:d.del},'Удалено.',t)}
  else if(d.mark)doAct({action:'markMessage',path:d.mark,read:d.read==='1'},'Готово.',t);
  else if(d.evedit){editing={...data.events.find(x=>x.id===d.evedit)};render();window.scrollTo({top:$('#aview').offsetTop-80,behavior:'smooth'})}
  else if('evcancel' in d){editing=null;render()}
  else if(d.evdel){if(!confirm(`Удалить мероприятие «${d.name}» вместе со списком записавшихся?`))return;doAct({action:'deleteEvent',id:d.evdel},'Мероприятие удалено.',t)}
});
$('#aview').addEventListener('submit',e=>{
  e.preventDefault();const f=e.target,btn=f.querySelector('[type=submit]');
  if(f.id==='evForm'){const v=n=>f.querySelector(`[name=${n}]`).value.trim();
    if(!v('title')||!v('date')){say('Укажите название и дату со временем.',false);return}
    doAct({action:'saveEvent',event:{id:editing?.id,title:v('title'),date:v('date').slice(0,16),place:v('place'),program:v('program'),capacity:v('capacity'),desc:v('desc')}},editing?.id?'Мероприятие сохранено.':'Мероприятие опубликовано.',btn,async()=>{editing=null;await load();say('Мероприятие сохранено и видно на сайте.',true)})}
  if(f.id==='siteForm')doAct({action:'saveContent',content:collectSite(f)},'',btn,async()=>{await load();say('Тексты сохранены. На сайте они обновятся в течение минуты.',true)});
});
$('#aview').addEventListener('toggle',async e=>{const det=e.target;if(!det.matches?.('details[data-chatpath]')||!det.open||det.dataset.loaded)return;det.dataset.loaded='1';const box=det.querySelector('[data-chatbox]');
  try{const r=await call({action:'chat',path:det.dataset.chatpath});box.innerHTML=r.messages.map(m=>`<div class="bub"><b>${esc(m.from)}</b><p>${esc(m.text).replace(/\n/g,'<br>')}</p><time>${esc(when(m.at))}</time></div>`).join('')||'<p class="meta">Пусто</p>'}
  catch(err){det.dataset.loaded='';box.innerHTML='<p class="meta">Не удалось загрузить.</p>'}},true);
$('#reload')?.addEventListener('click',async()=>{await load();if(cab)openCab(cab.user.path)});
if(!EMBED)$('#logout')?.addEventListener('click',logout);
$('#login')?.addEventListener('submit',async e=>{
  e.preventDefault();const v=$('#pw').value;if(!v){A.msg($('#lMsg'),'Введите пароль.',false);return}
  const btn=e.target.querySelector('[type=submit]');btn.disabled=true;pw=v;
  try{data=await call({action:'list'});store.set(v);$('#pw').value='';$('#lMsg').className='msg';show(true);render()}
  catch(err){pw='';A.msg($('#lMsg'),err.message==='auth'?'Неверный пароль.':'Сервер не отвечает, попробуйте позже.',false)}
  btn.disabled=false;
});
$('#dbSave')?.addEventListener('click',async e=>{const b=e.target;b.disabled=true;
  try{const d=await call({action:'export'}),n=Object.keys(d.files).filter(p=>p.startsWith('users/')).length;
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(d,null,2)],{type:'application/json'}));a.download='aspire-base-'+day(Date.now())+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
    say('База скачана. Аккаунтов в файле: '+n,true)}
  catch(err){say(err.message==='auth'?'Войдите заново.':err.message,false)}b.disabled=false});
$('#dbLoad')?.addEventListener('click',()=>$('#dbFile').click());
$('#dbFile')?.addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{let d;try{d=JSON.parse(await f.text())}catch(_){throw new Error('Это не файл копии базы Aspire.')}
    const n=Object.keys(d.files||{}).filter(p=>p.startsWith('users/')).length;
    if(!confirm(`Загрузить базу из файла? Аккаунтов в файле: ${n}. Уже существующие записи не изменятся.`))return;
    say('Загружаем…',true);const r=await call({action:'import',dump:d});await load();
    say(`Готово. Добавлено аккаунтов: ${r.usersAdded}, уже были: ${r.usersSkipped}.`,true)}
  catch(err){say(err.message==='auth'?'Войдите заново.':err.message,false)}});
if(EMBED)load();else{pw=store.get();if(pw){show(true);load()}}
window.AspireAdmin={reload:()=>load().then(()=>{if(cab)openCab(cab.user.path)})};
}
