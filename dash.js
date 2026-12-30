/* Aspire dashboard: overview, search with filters, requests/offers, chat, events, profile */
{
const A=window.Aspire,$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],esc=A.esc;
let D=null,tab='overview',seg='',CH={list:[],unread:0,with:'',thread:null},poll=null;
const Geo=A.Geo;
const FM={q:'',prog:'',country:'',langs:[],skills:[],format:'',city:'',free:false,cert:false,mine:false,sort:'match'};
const FT={q:'',prog:'',help:[],langs:[],city:'',exp:'',noMentor:false,sort:'match'};
let filtersReady=false;

const isTeam=()=>D.me.role==='team';
const isAdminRole=()=>D.me.role==='admin';
const canAdmin=()=>isAdminRole()||D.me.admin===true;
const myProg=()=>D.me.program||'FLL Challenge';
const free=m=>Math.max(0,(parseInt(m.slots,10)||2)-(m.taken||0));
const tag=(s,hit)=>`<span class="tag${hit?' hit':''}">${esc(s)}</span>`;
const empty=(b,t,extra='')=>`<div class="empty"><b>${b}</b>${t||''}${extra}</div>`;
const uniq=a=>[...new Set(a.filter(Boolean))].sort((x,y)=>x.localeCompare(y,'ru'));
const flag=v=>{try{v?localStorage.setItem('aspire-in','1'):localStorage.removeItem('aspire-in')}catch(e){}};

const IC={
  overview:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  find:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  requests:'<path d="M4 6h16v12H4z"/><path d="M4 7l8 6 8-6"/>',
  chat:'<path d="M4 5h16v11H8l-4 4z"/>',
  events:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  profile:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  admin:'<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  more:'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  filter:'<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
};
const icon=k=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;

function tabs(){
  if(isAdminRole())return [['admin','Админ-панель','Админка']];
  const pend=(D.requests||[]).filter(r=>r.status==='pending').length,offers=(D.offers||[]).length;
  const list=[
    ['overview','Главная','Главная'],
    ['find',isTeam()?'Найти ментора':'Найти команду','Поиск'],
    ['requests','Запросы','Запросы',isTeam()?offers:pend],
    ['chat','Сообщения','Чат','chat'],
    ['events','Мероприятия','Мероприятия',(D.events||[]).length?'':0],
    ['profile','Мой профиль','Профиль'],
  ];
  if(canAdmin())list.push(['admin','Админ-панель','Админка']);
  return list;
}
const dot=(c,id)=>c==='chat'?`<span class="dot" data-unread hidden></span>`:c?`<span class="dot">${c}</span>`:'';

function drawNav(){
  $('#side').innerHTML=`<div class="side-me"><span class="ava sm" aria-hidden="true">${esc(A.initials(D.me.name))}</span><div><b>${esc(D.me.name)}</b><span class="meta">${isAdminRole()?'Организатор сайта':isTeam()?'Команда':'Ментор'}${D.me.admin?' · админ':''}</span></div></div>`+
    tabs().map(([k,l,,c])=>`<button class="snav" data-t="${k}" aria-current="${k===tab}">${icon(k)}<span>${esc(l)}</span>${dot(c)}</button>`).join('')+
    `<a class="snav" href="/">${icon('overview')}<span>На сайт Aspire</span></a>`;
  const bb=tabs().filter(t=>['overview','find','requests','chat'].includes(t[0])||(isAdminRole()&&t[0]==='admin'));
  $('#bottombar').innerHTML=bb.map(([k,,s,c])=>`<button data-t="${k}" aria-current="${k===tab}">${icon(k)}<span>${esc(s)}</span>${dot(c)}</button>`).join('')+
    `<button data-more aria-current="${['events','profile','admin'].includes(tab)&&!isAdminRole()}">${icon('more')}<span>Ещё</span></button>`;
  badge();
}
function badge(){for(const d of $$('[data-unread]')){d.textContent=CH.unread||'';d.hidden=!CH.unread}}

async function load(keep){
  try{[D]=await Promise.all([A.api('/api/me'),loadChats()])}
  catch(e){if(e.status===401){flag(false);location.href='/login?next='+encodeURIComponent('/app'+location.hash);return}$('#loading').innerHTML='<b>Не удалось загрузить кабинет</b>Обновите страницу через минуту.';return}
  flag(true);
  $('#loading').hidden=true;$('#app').hidden=false;
  $('#who').textContent=D.me.email;
  if(!filtersReady){
    filtersReady=true;
    seg=isTeam()?'mentors':'teams';
    FM.prog=isTeam()?myProg():'';FM.free=isTeam();
    FT.noMentor=!isTeam();
    const h=location.hash.slice(1);if(tabs().some(t=>t[0]===h))tab=h;
    if(isAdminRole())tab='admin';
  }
  drawNav();render(keep);
}

function go(t,opts={}){
  tab=t;if(opts.seg)seg=opts.seg;
  history.replaceState(null,'','#'+t);
  if(t==='chat'&&CH.with)openChat(CH.with);
  closeSheet();drawNav();render();
  if(!opts.keepScroll)window.scrollTo({top:0});
}

/* ---------- matching ---------- */
function mentorMatch(m){
  const me=D.me,fits=A.forOf(m).includes(myProg());
  const hits=isTeam()?(m.skills||[]).filter(s=>(me.help||[]).includes(s)):[];
  const talk=!(me.langs||[]).length||!(m.langs||[]).length||m.langs.some(l=>me.langs.includes(l));
  const wanted=isTeam()&&(me.want||[]).includes(m.country);
  let sc=hits.length*3+(wanted?6:0)+(talk?0:-4)+(m.city&&me.city&&m.city.trim().toLowerCase()===me.city.trim().toLowerCase()?2:0)+(m.badges?.certified?1:0)+(m.badges?.star?1:0)+(free(m)?1:-5)+(isTeam()&&!fits?-10:0);
  return {hits,sc,fits,wanted};
}
function teamMatch(t){
  const me=D.me,fits=isTeam()||A.forOf(me).includes(t.program||'FLL Challenge');
  const hits=isTeam()?[]:(t.help||[]).filter(h=>(me.skills||[]).includes(h));
  const talk=!(me.langs||[]).length||!(t.langs||[]).length||t.langs.some(l=>me.langs.includes(l));
  let sc=hits.length*3+(talk?0:-4)+(t.city&&me.city&&t.city.trim().toLowerCase()===me.city.trim().toLowerCase()?2:0)+(t.hasMentor?-5:2)+(fits?0:-10)+(t.requestedMe?6:0);
  return {hits,sc,fits};
}
const byNew=(a,b)=>String(b.createdAt||'').localeCompare(String(a.createdAt||''));

function filterMentors(){
  const q=FM.q.trim().toLowerCase();
  let list=D.mentors.filter(m=>(!q||[m.name,m.city,Geo.words(m.country),m.program,m.awards,(m.skills||[]).join(' ')].join(' ').toLowerCase().includes(q))
    &&(!FM.prog||A.forOf(m).includes(FM.prog))&&(!FM.country||m.country===FM.country)&&(!FM.mine||(D.me.want||[]).includes(m.country))&&(!FM.langs.length||FM.langs.some(l=>(m.langs||[]).includes(l)))&&FM.skills.every(s=>(m.skills||[]).includes(s))
    &&(!FM.format||m.format===FM.format||(m.format==='Офлайн и онлайн'&&FM.format!=='Офлайн и онлайн'))
    &&(!FM.city||(m.city||'').trim()===FM.city)&&(!FM.free||free(m)>0)&&(!FM.cert||m.badges?.certified));
  if(FM.sort==='slots')list.sort((a,b)=>free(b)-free(a));
  else if(FM.sort==='new')list.sort(byNew);
  else list.sort((a,b)=>mentorMatch(b).sc-mentorMatch(a).sc);
  return list;
}
function filterTeams(){
  const q=FT.q.trim().toLowerCase();
  let list=D.teams.filter(t=>(!q||[t.name,t.school,t.city,t.number].join(' ').toLowerCase().includes(q))
    &&(!FT.prog||(t.program||'FLL Challenge')===FT.prog)&&(!FT.langs.length||FT.langs.some(l=>(t.langs||[]).includes(l)))&&FT.help.every(h=>(t.help||[]).includes(h))
    &&(!FT.city||(t.city||'').trim()===FT.city)&&(!FT.exp||t.exp===FT.exp)&&(!FT.noMentor||!t.hasMentor));
  if(FT.sort==='new')list.sort(byNew);else list.sort((a,b)=>teamMatch(b).sc-teamMatch(a).sc);
  return list;
}
const activeCount=()=>seg==='mentors'
  ?(FM.prog&&!(isTeam()&&FM.prog===myProg())?1:0)+FM.skills.length+FM.langs.length+(FM.country?1:0)+(FM.mine?1:0)+(FM.format?1:0)+(FM.city?1:0)+(FM.free!==isTeam()?1:0)+(FM.cert?1:0)
  :(FT.prog?1:0)+FT.help.length+FT.langs.length+(FT.city?1:0)+(FT.exp?1:0)+(FT.noMentor!==!isTeam()?1:0);

/* ---------- cards ---------- */
function mentorCard(m,{compact}={}){
  const {hits,fits,wanted}=mentorMatch(m);let act='';
  if(isTeam()){
    const r=D.me.request,mine=r&&r.mentorId===m.id,offered=(D.offers||[]).some(o=>o.id===m.id);
    if(mine&&r.status==='accepted')act='<span class="badge on">Ваш ментор</span>';
    else if(offered&&r?.status!=='accepted')act=`<span class="badge hot">Предлагает вам менторство</span><button class="btn sm" data-accoffer="${esc(m.id)}">Принять</button><button class="btn ghost sm" data-decoffer="${esc(m.id)}">Отклонить</button>`;
    else if(mine&&r.status==='pending')act=`<span class="badge">Запрос отправлен</span><button class="btn ghost sm" data-cancel>Отменить</button>`;
    else if(mine&&r.status==='declined')act='<span class="badge off">Отказал</span>';
    else if(r?.status==='accepted')act='';
    else if(!fits)act=`<span class="meta">Не берёт команды ${esc(myProg())}</span>`;
    else if(!free(m))act='<span class="meta">Свободных мест нет</span>';
    else act=`<button class="btn sm" data-req="${esc(m.id)}">${r?.status==='pending'?'Выбрать вместо текущего':'Выбрать ментором'}</button>`;
    act+=`<button class="btn ghost sm" data-chat="${esc(m.id)}">Написать</button>`;
  }
  return `<article class="card">
  <div class="card-h"><span class="ava" aria-hidden="true">${esc(A.initials(m.name))}</span><div><h3>${esc(m.name)}${m.number?' <span class="meta">#'+esc(m.number)+'</span>':''}</h3><div class="meta">${A.place(m)}${m.format?' · '+esc(m.format):''}</div></div></div>
  ${A.badges(m)||wanted?`<div class="hbs">${wanted?'<span class="badge on">Из выбранной вами страны</span>':''}${A.badges(m)}</div>`:''}
  <div class="kv"><span>Менторит</span><b>${esc(A.forOf(m).join(' и '))}</b>${(m.langs||[]).length?`<span>Языки</span><b data-noi18n>${esc(m.langs.join(', '))}</b>`:''}<span>Свободно мест</span><b class="${free(m)?'ok':'bad'}">${free(m)} <span class="meta">из ${esc(m.slots)}</span></b></div>
  ${(m.skills||[]).length?`<div class="tags">${m.skills.map(s=>tag(s,hits.includes(s))).join('')}</div>`:''}
  ${hits.length?`<div class="match">${icon('find')}<span>Совпадает с вашим запросом:</span> <b>${esc(hits.join(', '))}</b></div>`:''}
  ${m.awards&&!compact?`<p class="desc">${esc(m.awards)}</p>`:''}
  ${!compact&&A.contacts(m)?`<div class="cl">${A.contacts(m)}</div>`:''}
  ${act?`<div class="acts">${act}</div>`:''}</article>`;
}
function teamCard(t,{extra='',compact}={}){
  const {hits,fits}=teamMatch(t);let act='';
  if(!isTeam()&&!extra){
    const mine=(D.requests||[]).some(r=>r.id===t.id&&r.status==='accepted');
    if(!D.me.approved)act='';
    else if(mine)act='<span class="badge on">Вы ментор этой команды</span>';
    else if(t.requestedMe)act=`<span class="badge hot">Просит вас стать ментором</span><button class="btn sm" data-acc="${esc(t.id)}">Принять</button><button class="btn ghost sm" data-dec="${esc(t.id)}">Отказать</button>`;
    else if(t.hasMentor)act='';
    else if(t.offered)act=`<span class="badge">Предложение отправлено</span><button class="btn ghost sm" data-withdraw="${esc(t.id)}">Отозвать</button>`;
    else if(!fits)act=`<span class="meta">Не ваша программа</span>`;
    else if(!free({slots:D.me.slots,taken:D.me.taken}))act='<span class="meta">У вас нет свободных мест</span>';
    else act=`<button class="btn sm" data-offer="${esc(t.id)}">Предложить менторство</button>`;
    if(D.me.approved)act+=`<button class="btn ghost sm" data-chat="${esc(t.id)}">Написать</button>`;
  }
  return `<article class="card">
  <div class="card-h"><span class="ava team" aria-hidden="true">${esc(A.initials(t.name))}</span><div><h3>${esc(t.name)}${t.number?' <span class="meta">#'+esc(t.number)+'</span>':''}</h3><div class="meta">${esc(t.program||'FLL Challenge')} · ${esc(t.school||'')}${t.city?' · '+esc(t.city):''}</div></div></div>
  <div class="hbs">${t.hasMentor?'<span class="badge on">Есть ментор</span>':'<span class="badge hot">Ищет ментора</span>'}${A.badges(t)}</div>
  ${t.exp||t.members?`<div class="meta">${esc(t.exp||'')}${t.members?' · участников: '+esc(t.members):''}</div>`:''}
  ${(t.langs||[]).length?`<div class="kv"><span>Языки</span><b data-noi18n>${esc(t.langs.join(', '))}</b></div>`:''}
  ${(t.want||[]).length?`<div class="kv"><span>Хотят ментора из</span><b>${t.want.map(Geo.tag).join(', ')}</b></div>`:''}
  ${t.help?.length?`<div class="meta">Нужна помощь:</div><div class="tags">${t.help.map(h=>tag(h,hits.includes(h))).join('')}</div>`:''}
  ${hits.length?`<div class="match">${icon('find')}<span>Совпадает с вашими направлениями:</span> <b>${esc(hits.join(', '))}</b></div>`:''}
  ${extra}${act?`<div class="acts">${act}</div>`:''}</article>`;
}

/* ---------- filters ---------- */
const opt=(v,cur,label)=>`<option value="${esc(v)}"${v===cur?' selected':''}>${esc(label??v)}</option>`;
const chip=(name,v,on)=>`<label class="fchip"><input type="checkbox" data-f="${name}" value="${esc(v)}"${on?' checked':''}><span>${esc(v)}</span></label>`;
const tog=(name,on,label)=>`<label class="ftog"><input type="checkbox" data-f="${name}"${on?' checked':''}><span>${esc(label)}</span></label>`;
function filtersPanel(){
  const head=`<div class="fhead"><b>Фильтры</b><button class="linkbtn" data-freset>Сбросить</button><button class="btn ghost sm fclose" data-fclose aria-label="Закрыть">✕</button></div>`;
  if(seg==='mentors'){
    const cities=uniq(D.mentors.filter(m=>!FM.country||m.country===FM.country).map(m=>(m.city||'').trim())),lands=uniq(D.mentors.map(m=>m.country));
    if(FM.city&&!cities.includes(FM.city))FM.city='';
    return head+`<label>Программа<select data-f="prog">${opt('',FM.prog,'FLL и FTC')}${opt('FLL Challenge',FM.prog)}${opt('FTC',FM.prog)}</select></label>
    <label>Страна<select data-f="country" data-geo="any" data-only="${esc(lands.join(' '))}" data-noi18n>${Geo.options(FM.country,{any:true,only:lands})}</select></label>
    <div><span class="lbl">Языки</span><div class="fchips">${A.LANGS.map(s=>chip('langs',s,FM.langs.includes(s))).join('')}</div></div>
    <div><span class="lbl">Направления</span><div class="fchips">${A.SKILLS.map(s=>chip('skills',s,FM.skills.includes(s))).join('')}</div></div>
    <label>Формат<select data-f="format">${opt('',FM.format,'Любой формат')}${opt('Офлайн и онлайн',FM.format)}${opt('Только офлайн',FM.format)}${opt('Только онлайн',FM.format)}</select></label>
    <label>Город<select data-f="city">${opt('',FM.city,'Все города')}${cities.map(c=>opt(c,FM.city)).join('')}</select></label>
    ${(D.me.want||[]).length?tog('mine',FM.mine,'Только из выбранных мной стран'):''}${tog('free',FM.free,'Только со свободными местами')}${tog('cert',FM.cert,'Только сертифицированные')}
    <button class="btn wide fapply" data-fclose>Показать результаты</button>`;
  }
  const cities=uniq(D.teams.map(t=>(t.city||'').trim()));
  return head+`<label>Программа<select data-f="prog">${opt('',FT.prog,'FLL и FTC')}${opt('FLL Challenge',FT.prog)}${opt('FTC',FT.prog)}</select></label>
  <div><span class="lbl">Нужна помощь</span><div class="fchips">${A.HELP.map(s=>chip('help',s,FT.help.includes(s))).join('')}</div></div>
  <div><span class="lbl">Языки</span><div class="fchips">${A.LANGS.map(s=>chip('langs',s,FT.langs.includes(s))).join('')}</div></div>
  <label>Город<select data-f="city">${opt('',FT.city,'Все города')}${cities.map(c=>opt(c,FT.city)).join('')}</select></label>
  <label>Опыт команды<select data-f="exp">${opt('',FT.exp,'Любой опыт')}${opt('Первый сезон',FT.exp)}${opt('1–2 сезона',FT.exp)}${opt('3 сезона и больше',FT.exp)}</select></label>
  ${tog('noMentor',FT.noMentor,'Только без ментора')}
  <button class="btn wide fapply" data-fclose>Показать результаты</button>`;
}
function readFilters(){
  const F=seg==='mentors'?FM:FT,root=$('#fcol');if(!root)return;
  for(const el of root.querySelectorAll('select[data-f]'))F[el.dataset.f]=el.value;
  for(const k of ['skills','help','langs'])if(k in F)F[k]=[...root.querySelectorAll(`input[data-f="${k}"]:checked`)].map(i=>i.value);
  for(const k of ['free','cert','noMentor','mine'])if(k in F){const i=root.querySelector(`input[data-f="${k}"]`);if(i)F[k]=i.checked}
}
function drawResults(){
  const el=$('#results');if(!el)return;
  const list=seg==='mentors'?filterMentors():filterTeams();
  const n=activeCount();
  $('#fcount').textContent=list.length;
  for(const b of $$('[data-fopen] .fbadge')){b.textContent=n||'';b.hidden=!n}
  const base=seg==='mentors'?D.mentors:D.teams;
  el.innerHTML=list.length?list.map(x=>seg==='mentors'?mentorCard(x):teamCard(x)).join('')
    :seg==='teams'&&FT.noMentor&&base.length&&base.every(t=>t.hasMentor)?empty('Сейчас у всех команд есть ментор','Выключите фильтр «Только без ментора», чтобы увидеть все команды.','<button class="btn ghost sm" data-freset>Сбросить фильтры</button>')
    :base.length?empty('Ничего не найдено','Измените поиск или фильтры.','<button class="btn ghost sm" data-freset>Сбросить фильтры</button>')
    :seg==='mentors'?empty('Менторов пока нет','Организаторы проверяют заявки менторов. Загляните сюда позже.'):empty('Команд пока нет','Как только зарегистрируются новые команды, они появятся здесь.');
}
function resetFilters(){
  if(seg==='mentors')Object.assign(FM,{q:'',prog:isTeam()?myProg():'',country:'',langs:[],skills:[],format:'',city:'',free:isTeam(),cert:false,mine:false});
  else Object.assign(FT,{q:'',prog:'',help:[],langs:[],city:'',exp:'',noMentor:!isTeam()});
  render(true);
}

/* ---------- views ---------- */
function head(title,sub){return `<header class="vhead"><h1>${title}</h1>${sub?`<p class="meta">${sub}</p>`:''}</header>`}
function statusCard(){
  const m=D.me;let s='';
  if(isTeam()){
    const r=m.request,mm=D.myMentor;
    if(!r||!mm)s=`<span class="badge">Ментор не выбран</span><p>Выберите ментора во вкладке «Найти ментора» или дождитесь предложения от ментора.</p>`;
    else if(r.status==='pending')s=`<span class="badge">Запрос отправлен</span><p>Ждём ответа от ментора <b>${esc(mm.name)}</b>.</p>`;
    else if(r.status==='accepted')s=`<span class="badge on">Ваш ментор</span><p><b>${esc(mm.name)}</b></p><div class="cl">${A.contacts(mm)}<button class="btn ghost sm" data-chat="${esc(mm.id)}">Написать</button></div>`;
    else s=`<span class="badge off">Отказ</span><p>Ментор <b>${esc(mm.name)}</b> не может взять команду. Выберите другого ментора.</p>`;
  }else{
    s=m.approved?`<span class="badge on">Профиль одобрен</span><p>Команды видят вас в списке.</p><div class="kv"><span>Занято мест</span><b>${m.taken||0} <span class="meta">из ${esc(m.slots||2)}</span></b></div>`
      :`<span class="badge">На проверке</span><p>Организаторы проверят профиль, после этого команды увидят вас и смогут отправлять запросы.</p>`;
  }
  const mb=A.badges(m);
  return `<div class="panel statuscard">${s}${mb?`<div class="hbs">${mb}</div>`:''}</div>`;
}
function overview(){
  const m=D.me,team=isTeam();
  let alerts='';
  if(team&&(D.offers||[]).length&&m.request?.status!=='accepted')alerts+=`<div class="alert"><div><b>Менторы предлагают вам помощь</b><span class="meta">Предложений: ${(D.offers||[]).length}</span></div><button class="btn sm" data-go="requests">Посмотреть</button></div>`;
  const pend=(D.requests||[]).filter(r=>r.status==='pending').length;
  if(!team&&pend)alerts+=`<div class="alert"><div><b>Новые запросы от команд</b><span class="meta">Ждут ответа: ${pend}</span></div><button class="btn sm" data-go="requests">Ответить</button></div>`;
  if(CH.unread)alerts+=`<div class="alert"><div><b>Новые сообщения</b><span class="meta">Непрочитанных: ${CH.unread}</span></div><button class="btn ghost sm" data-go="chat">Открыть чат</button></div>`;

  const done1=team?!!(m.help||[]).length:!!(m.skills||[]).length;
  const done2=team?m.request?.status==='accepted':!!m.approved;
  const done3=team?m.request?.status==='accepted'&&CH.list.length>0:(D.requests||[]).some(r=>r.status==='accepted');
  const step=(ok,t,d,btn)=>`<li class="${ok?'done':''}"><span class="chk" aria-hidden="true">${ok?'✓':''}</span><div><b>${t}</b><span class="meta">${d}</span></div>${!ok&&btn?btn:''}</li>`;
  const steps=team
    ?step(done1,'Заполните профиль','Отметьте, с чем нужна помощь — так проще найти ментора.','<button class="btn ghost sm" data-go="profile">Профиль</button>')+step(done2,'Выберите ментора','Используйте фильтры по стране, языку и направлению.','<button class="btn ghost sm" data-go="find">Найти</button>')+step(done3,'Напишите ментору','Договоритесь о первом занятии в чате или в Telegram.','')
    :step(done1,'Заполните профиль','Укажите направления — командам проще вас найти.','<button class="btn ghost sm" data-go="profile">Профиль</button>')+step(done2,'Дождитесь одобрения','Организаторы проверяют профиль ментора.','')+step(done3,'Возьмите первую команду','Предложите менторство команде или примите запрос.','<button class="btn ghost sm" data-go="find">Найти</button>');

  let picks='';
  if(team){
    const list=D.mentors.filter(x=>A.forOf(x).includes(myProg())&&free(x)>0).sort((a,b)=>mentorMatch(b).sc-mentorMatch(a).sc).slice(0,3);
    if(m.request?.status!=='accepted')picks=`<div class="sec-row"><h2>Подходящие менторы</h2><button class="linkbtn" data-go="find">Все менторы</button></div>`+(list.length?`<div class="grid">${list.map(x=>mentorCard(x,{compact:true})).join('')}</div>`:empty('Менторов пока нет','Организаторы проверяют заявки менторов. Загляните сюда позже.'));
  }else{
    const list=D.teams.filter(t=>!t.hasMentor&&teamMatch(t).fits).sort((a,b)=>teamMatch(b).sc-teamMatch(a).sc).slice(0,3);
    picks=`<div class="sec-row"><h2>Командам нужна помощь</h2><button class="linkbtn" data-go="find">Все команды</button></div>`+(list.length?`<div class="grid">${list.map(x=>teamCard(x,{compact:true})).join('')}</div>`:empty('Пока все команды с менторами','Как только зарегистрируются новые команды, они появятся здесь.'));
  }
  const evs=(D.events||[]).slice(0,2);
  const ev=evs.length?`<div class="sec-row"><h2>Ближайшие мероприятия</h2><button class="linkbtn" data-go="events">Все мероприятия</button></div><div class="events">${evs.map(evCard).join('')}</div>`:'';
  return `<header class="vhead hello"><div><h1>${esc(m.name)}</h1><p class="meta">${team?`${esc(myProg())} · ${esc(m.school||'')} · ${esc(m.city||'')}`:`Ментор · ${esc(A.forOf(m).join(' и '))} · ${A.place(m)}`}</p></div></header>
  ${alerts}<div class="ov-grid">${statusCard()}<div class="panel"><h3 class="ph">С чего начать</h3><ol class="steps2">${steps}</ol></div></div>${picks}${ev}`;
}
function findView(){
  const team=isTeam(),F=seg==='mentors'?FM:FT;
  return head(team?'Найти ментора':'Найти команду',team?'Фильтруйте по стране, языку и направлению и отправьте запрос подходящему ментору.':'Команды, которым нужен наставник. Предложите менторство — команда увидит предложение в своём кабинете.')+
  `<div class="findbar">
    <div class="segbar" role="tablist"><button data-seg="mentors" aria-selected="${seg==='mentors'}">Менторы</button><button data-seg="teams" aria-selected="${seg==='teams'}">Команды</button></div>
    <input id="fq" type="search" placeholder="${seg==='mentors'?'Поиск по имени, стране или навыку':'Поиск по названию, школе или городу'}" aria-label="Поиск" value="${esc(F.q)}">
    <select id="fsort" aria-label="Сортировка">${opt('match',F.sort,'Лучшее совпадение')}${seg==='mentors'?opt('slots',F.sort,'Больше свободных мест'):''}${opt('new',F.sort,'Сначала новые')}</select>
    <button class="btn ghost sm fbtn" data-fopen>${icon('filter')}<span>Фильтры</span><span class="fbadge" hidden></span></button>
  </div>
  <div class="findgrid"><aside class="fcol" id="fcol">${filtersPanel()}</aside>
  <div>${team&&seg==='mentors'&&(D.me.want||[]).length&&!D.mentors.some(m=>D.me.want.includes(m.country))?`<div class="alert"><div><b>Из выбранных вами стран менторов пока нет</b><span class="meta">Организаторы видят ваш выбор. Пока можно взять ментора из другой страны.</span></div></div>`:''}<p class="meta found">Найдено: <b id="fcount">0</b></p><div class="grid" id="results"></div></div></div>
  <div class="fshade" data-fclose></div>`;
}
function requestsView(){
  if(isTeam()){
    const r=D.me.request,mm=D.myMentor,offers=D.offers||[];
    const mine=!r||!mm?empty('Ментор не выбран','Найдите ментора с помощью фильтров или примите предложение ниже.','<button class="btn sm" data-go="find">Найти ментора</button>'):mentorCard(mm);
    return head('Запросы','Ваш запрос ментору и предложения от менторов.')+
      `<h2 class="sub-h">Мой ментор</h2><div class="grid one">${mine}</div>
      <h2 class="sub-h">Предложения от менторов${offers.length?` <span class="dot">${offers.length}</span>`:''}</h2>
      ${offers.length?`<div class="grid">${offers.map(x=>mentorCard(x)).join('')}</div>`:empty('Пока предложений нет','Менторы видят вашу команду в списке и могут предложить помощь. Заполните в профиле, с чем нужна помощь.')}`;
  }
  const rq=D.requests||[],pend=rq.filter(t=>t.status==='pending'),acc=rq.filter(t=>t.status==='accepted'),dec=rq.filter(t=>t.status==='declined'),offs=D.myOffers||[];
  const contactsBlock=t=>`<dl class="mini"><dt>Тренер</dt><dd>${esc(t.coach)}</dd>${t.note?`<dt>Комментарий</dt><dd>${esc(t.note)}</dd>`:''}</dl><div class="cl">${A.contacts(t)}</div>`;
  const pendCard=t=>teamCard(t,{extra:contactsBlock(t)+`<div class="acts"><button class="btn sm" data-acc="${esc(t.id)}">Принять</button><button class="btn ghost sm" data-dec="${esc(t.id)}">Отказать</button><button class="btn ghost sm" data-chat="${esc(t.id)}">Написать</button></div>`});
  const accCard=t=>teamCard(t,{extra:contactsBlock(t)+`<div class="acts"><span class="badge on">Вы ментор этой команды</span><button class="btn ghost sm" data-chat="${esc(t.id)}">Написать</button></div>`});
  const offCard=t=>teamCard(t,{extra:`<div class="acts"><span class="badge">Предложение отправлено</span><button class="btn ghost sm" data-withdraw="${esc(t.id)}">Отозвать</button><button class="btn ghost sm" data-chat="${esc(t.id)}">Написать</button></div>`});
  return head('Запросы','Запросы от команд, ваши команды и отправленные предложения.')+
    (!D.me.approved?`<div class="alert"><div><b>Профиль на проверке</b><span class="meta">Отвечать на запросы и предлагать менторство можно после одобрения организаторами.</span></div></div>`:'')+
    `<h2 class="sub-h">Новые запросы${pend.length?` <span class="dot">${pend.length}</span>`:''}</h2>${pend.length?`<div class="grid">${pend.map(pendCard).join('')}</div>`:empty('Новых запросов нет','Когда команда выберет вас ментором, запрос появится здесь вместе с её контактами.')}
    <h2 class="sub-h">Мои команды</h2>${acc.length?`<div class="grid">${acc.map(accCard).join('')}</div>`:empty('Пока нет команд','Предложите менторство команде во вкладке «Найти команду».','<button class="btn sm" data-go="find">Найти команду</button>')}
    <h2 class="sub-h">Мои предложения</h2>${offs.length?`<div class="grid">${offs.map(offCard).join('')}</div>`:empty('Вы пока никому не предлагали менторство','')}
    ${dec.length?`<details class="pw"><summary>Отклонённые запросы (${dec.length})</summary><div class="grid" style="margin-top:14px">${dec.map(t=>teamCard(t,{extra:'<span class="badge off">Отказано</span>'})).join('')}</div></details>`:''}`;
}
function evCard(e){
  const full=e.capacity&&e.count>=e.capacity;
  const act=e.going?`<span class="badge on">Вы записаны</span><button class="btn ghost sm" data-unrsvp="${esc(e.id)}">Отменить запись</button>`
    :full?'':`<button class="btn sm" data-rsvp="${esc(e.id)}">Записаться</button>`;
  return A.eventCard(e,act);
}
function eventsView(){
  const evs=D.events||[];
  return head('Мероприятия','Мастер-классы и встречи для команд.')+(evs.length?`<div class="events">${evs.map(evCard).join('')}</div>`:empty('Пока нет мероприятий','Когда организаторы объявят мастер-класс, он появится здесь, и на него можно будет записаться.'));
}
function profileView(){
  return head('Мой профиль','Эти данные видят организаторы, а часть — менторы и команды.')+`<form id="fProf" class="panel" novalidate>
  <p class="meta">Email: ${esc(D.me.email)}</p>${A.fields(D.me.role,D.me)}
  <details class="pw"><summary>Сменить пароль</summary><div class="fgrid">
  <label>Текущий пароль<input type="password" name="oldPassword" autocomplete="current-password"></label>
  <label>Новый пароль <small>не короче 8</small><input type="password" name="newPassword" autocomplete="new-password"></label></div></details>
  <div class="msg" id="pMsg"></div><div class="acts"><button class="btn" type="submit">Сохранить</button><button class="btn ghost" type="button" data-logout>Выйти</button></div></form>`;
}
function chatView(){
  return `<div class="chat${CH.with?' open':''}"><aside class="clist" id="clist"></aside><section class="thread" id="thread"></section></div>`;
}

let adminMounted=false;
function mountAdmin(){
  if(adminMounted){window.AspireAdmin?.reload();return}
  adminMounted=true;window.ASPIRE_ADMIN_EMBED=true;
  const s=document.createElement('script');s.src='/admin.js';document.body.appendChild(s);
}
function render(keep){
  const v=$('#view'),ar=$('#adminRoot');
  document.body.dataset.tab=tab;
  if(ar){ar.hidden=tab!=='admin';v.hidden=tab==='admin'}
  if(tab==='admin'){mountAdmin();return}
  if(tab==='overview')v.innerHTML=overview();
  else if(tab==='find'){
    const sx=window.scrollY,focusQ=document.activeElement?.id==='fq',pos=focusQ?document.activeElement.selectionStart:0;
    v.innerHTML=findView();drawResults();
    if(keep)window.scrollTo({top:sx});
    if(focusQ){const q=$('#fq');q.focus();q.setSelectionRange(pos,pos)}
  }
  else if(tab==='requests')v.innerHTML=requestsView();
  else if(tab==='chat'){v.innerHTML=chatView();drawList();drawThread()}
  else if(tab==='events')v.innerHTML=eventsView();
  else if(tab==='profile')v.innerHTML=profileView();
}

/* ---------- sheet (mobile "more") ---------- */
function openSheet(html){$('#sheetCard').innerHTML=html;$('#sheet').hidden=false;document.body.classList.add('noscroll')}
function closeSheet(){$('#sheet').hidden=true;document.body.classList.remove('noscroll')}
$('#sheet').addEventListener('click',e=>{if(e.target.closest('[data-close]'))closeSheet()});

/* ---------- toast ---------- */
let toastT;
function toast(text,ok=true){
  let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.setAttribute('role','status');document.body.appendChild(t)}
  t.className='toast show '+(ok?'ok':'err');t.textContent=text;clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),3800);
}

/* ---------- chat ---------- */
const tm=s=>{const d=new Date(s),n=new Date();const same=d.toDateString()===n.toDateString();return d.toLocaleString('ru-RU',same?{hour:'2-digit',minute:'2-digit'}:{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})};
async function loadChats(){try{const r=await A.api('/api/chat');CH.list=r.chats||[];CH.unread=r.unread||0}catch(e){}badge()}
function drawList(){
  const el=$('#clist');if(!el)return;
  el.innerHTML=`<h3>Диалоги</h3>`+(CH.list.length?CH.list.map(c=>`<button class="citem${c.id===CH.with?' on':''}" data-open="${esc(c.id)}"><span class="ava sm" aria-hidden="true">${esc(A.initials(c.name))}</span><span class="cbody"><b>${esc(c.name)}</b><span class="meta">${c.last.mine?'Вы: ':''}${esc(c.last.text)}</span></span>${c.unread?`<span class="dot">${c.unread}</span>`:''}</button>`).join('')
    :`<p class="meta">${isTeam()?'Начните диалог кнопкой «Написать» на карточке ментора.':'Здесь появятся сообщения от команд. Написать команде можно с её карточки.'}</p>`);
}
function drawThread(){
  const el=$('#thread');if(!el)return;const t=CH.thread;
  if(!CH.with){el.innerHTML='<div class="empty"><b>Выберите диалог</b>Сообщения хранятся в кабинете.</div>';return}
  if(!t){el.innerHTML='<div class="empty"><b>Загрузка…</b></div>';return}
  el.innerHTML=`<header class="thead"><button class="btn ghost sm back" data-back aria-label="Назад">←</button><div><b>${esc(t.other.name)}</b><span class="meta">${t.other.role==='mentor'?'Ментор':'Команда'}${t.other.program?' · '+esc(t.other.program):''}</span></div><div class="cl">${A.contacts(t.other)}</div></header>
  <div class="msgs" id="msgs">${msgs(t)}</div>
  ${t.canWrite?`<form id="fChat" class="compose"><textarea name="text" rows="1" maxlength="2000" placeholder="Сообщение… (Enter — отправить)"></textarea><button class="btn" type="submit">Отправить</button></form><p class="meta cnote">Организаторы проекта могут просматривать переписку, чтобы общение оставалось безопасным.</p>`:'<p class="meta" style="padding:12px">Писать в этот диалог сейчас нельзя.</p>'}`;
  const m=$('#msgs');m.scrollTop=m.scrollHeight;
}
const msgs=t=>t.messages.length?t.messages.map(m=>`<div class="bub${m.mine?' mine':''}"><p>${esc(m.text).replace(/\n/g,'<br>')}</p><time>${esc(tm(m.at))}</time></div>`).join(''):'<p class="meta" style="text-align:center;margin:auto">Сообщений пока нет. Напишите первым!</p>';
async function openChat(id,silent){
  if(!silent){CH.with=id;CH.thread=null;if(tab!=='chat'){go('chat')}else{$('.chat')?.classList.add('open');drawList();drawThread()}}
  try{const t=await A.api('/api/chat?with='+encodeURIComponent(id));if(CH.with!==id)return;
    const prev=CH.thread?.messages.length;CH.thread=t;
    if(silent&&$('#msgs')){if(prev!==t.messages.length){const m=$('#msgs'),bottom=m.scrollHeight-m.scrollTop-m.clientHeight<60;m.innerHTML=msgs(t);if(bottom)m.scrollTop=m.scrollHeight}}else drawThread();
    await loadChats();drawList();
  }catch(e){if(!silent)toast(e.message,false)}
}
let ticks=0,lastLoad=Date.now();
const canRefresh=()=>['overview','requests','find'].includes(tab)&&!document.querySelector('#fcol.open')&&!(document.activeElement&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName));
/* light polling: an open conversation every 10 s, the chat list every 30 s, the rest every 2 min; nothing while the tab is hidden */
function startPoll(){clearInterval(poll);poll=setInterval(async()=>{if(document.hidden||!D||tab==='admin')return;ticks++;
  if(tab==='chat'&&CH.with){openChat(CH.with,true);return}
  if(ticks%12===0&&canRefresh()){lastLoad=Date.now();await load(true);return}
  if(ticks%3===0){await loadChats();if(tab==='chat')drawList()}},10000)}
window.addEventListener('focus',()=>{if(D&&Date.now()-lastLoad>60000&&canRefresh()){lastLoad=Date.now();load(true)}});
startPoll();

/* ---------- actions ---------- */
async function act(body,okText,btn){
  if(btn)btn.disabled=true;
  try{const r=await A.api('/api/me',body);await load(true);toast(r.accepted?'Готово! Ментор уже предлагал вам помощь — теперь он ваш ментор.':okText,true)}
  catch(err){if(err.status===401){location.href='/login';return}toast(err.message,false);if(btn)btn.disabled=false}
}
async function logout(){try{await A.api('/api/auth',{action:'logout'})}catch(e){}flag(false);location.href='/'}

document.addEventListener('click',e=>{
  const t=e.target.closest('button,a[data-t]');if(!t||!$('#app')||t.closest('#sheet .sheet-bg'))return;const d=t.dataset;
  if(d.t){e.preventDefault();go(d.t);return}
  if(d.go){go(d.go);return}
  if('more' in d){openSheet(`<div class="sheet-h"><b>Ещё</b><button class="btn ghost sm" data-close aria-label="Закрыть">✕</button></div>`+
    [['events','Мероприятия'],['profile','Мой профиль'],...(canAdmin()&&!isAdminRole()?[['admin','Админ-панель']]:[])].filter(([k])=>!isAdminRole()||k==='admin').map(([k,l])=>`<button class="snav" data-t="${k}">${icon(k)}<span>${l}</span></button>`).join('')+
    `<a class="snav" href="/">${icon('overview')}<span>На сайт Aspire</span></a><button class="snav" data-logout>${icon('profile')}<span>Выйти</span></button>`);return}
  if('logout' in d){logout();return}
  if(d.seg){seg=d.seg;render();return}
  if('fopen' in d){$('#fcol')?.classList.add('open');document.body.classList.add('noscroll');return}
  if('fclose' in d){$('#fcol')?.classList.remove('open');document.body.classList.remove('noscroll');return}
  if('freset' in d){resetFilters();return}
  if(d.chat){openChat(d.chat);return}
  if(d.open){openChat(d.open);return}
  if('back' in d){CH.with='';CH.thread=null;$('.chat')?.classList.remove('open');drawList();drawThread();return}
  if(d.req)act({action:'request',mentorId:d.req},'Запрос отправлен. Ментор увидит его в своём кабинете.',t);
  else if('cancel' in d)act({action:'cancel'},'Запрос отменён.',t);
  else if(d.accoffer)act({action:'acceptOffer',mentorId:d.accoffer},'Готово! Теперь это ваш ментор.',t);
  else if(d.decoffer)act({action:'declineOffer',mentorId:d.decoffer},'Предложение отклонено.',t);
  else if(d.offer)act({action:'offer',teamId:d.offer},'Предложение отправлено. Команда увидит его в своём кабинете.',t);
  else if(d.withdraw)act({action:'withdrawOffer',teamId:d.withdraw},'Предложение отозвано.',t);
  else if(d.acc)act({action:'respond',teamId:d.acc,accept:true},'Готово! Команда увидит, что вы её ментор.',t);
  else if(d.dec)act({action:'respond',teamId:d.dec,accept:false},'Запрос отклонён.',t);
  else if(d.rsvp)act({action:'rsvp',eventId:d.rsvp,going:true},'Вы записаны на мероприятие.',t);
  else if(d.unrsvp)act({action:'rsvp',eventId:d.unrsvp,going:false},'Запись отменена.',t);
});
$('#logout').addEventListener('click',logout);
document.addEventListener('input',e=>{
  if(e.target.id==='fq'){(seg==='mentors'?FM:FT).q=e.target.value;drawResults();return}
  if(e.target.closest('#fcol')){readFilters();drawResults()}
});
document.addEventListener('change',e=>{
  if(e.target.id==='fsort'){(seg==='mentors'?FM:FT).sort=e.target.value;drawResults();return}
  if(e.target.closest('#fcol')){readFilters();if(e.target.dataset.f==='country')$('#fcol').innerHTML=filtersPanel();drawResults()}
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){closeSheet();$('#fcol')?.classList.remove('open');document.body.classList.remove('noscroll')}
  if(e.target.closest?.('#fChat')&&e.key==='Enter'&&!e.shiftKey&&!matchMedia('(pointer:coarse)').matches){e.preventDefault();const fc=$('#fChat');fc.requestSubmit?fc.requestSubmit():fc.dispatchEvent(new Event('submit',{cancelable:true,bubbles:true}))}
});
document.addEventListener('submit',async e=>{
  if(e.target.id==='fChat'){e.preventDefault();const f=e.target,ta=f.querySelector('textarea'),text=ta.value.trim();if(!text)return;
    const btn=f.querySelector('[type=submit]');btn.disabled=true;
    try{await A.api('/api/chat',{to:CH.with,text});ta.value='';await openChat(CH.with,true);const m=$('#msgs');if(m)m.scrollTop=m.scrollHeight}
    catch(err){toast(err.message,false)}
    btn.disabled=false;ta.focus();return}
  if(e.target.id!=='fProf')return;e.preventDefault();
  const f=e.target,box=$('#pMsg'),role=D.me.role;
  const miss=A.missing(f,role);if(miss){A.msg(box,'Заполните поле: '+miss,false);return}
  const body={action:'update',...A.collect(f,role)};
  if(f.querySelector('[name=newPassword]').value){body.oldPassword=f.querySelector('[name=oldPassword]').value;body.newPassword=f.querySelector('[name=newPassword]').value}
  const btn=f.querySelector('[type=submit]');btn.disabled=true;
  try{await A.api('/api/me',body);await load(true);toast('Профиль сохранён.',true)}
  catch(err){A.msg(box,err.message,false);btn.disabled=false}
});
window.addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(D&&h!==tab&&tabs().some(t=>t[0]===h))go(h)});

if(new URLSearchParams(location.search).get('welcome')){history.replaceState(null,'',location.pathname+location.hash);setTimeout(()=>toast('Аккаунт создан! Добро пожаловать в Aspire.',true),600)}
load();
}
