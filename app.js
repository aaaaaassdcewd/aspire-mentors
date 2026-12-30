/* Public pages: shared nav + per-page logic (body[data-page]) */
{
const A=window.Aspire,$=s=>document.querySelector(s),esc=A.esc;
const PAGE=document.body.dataset.page||'';
const flag={get(){try{return localStorage.getItem('aspire-in')==='1'}catch(e){return false}},set(v){try{v?localStorage.setItem('aspire-in','1'):localStorage.removeItem('aspire-in')}catch(e){}}};

/* visit counter: once per browser session */
try{if(!sessionStorage.getItem('aspire-v')){sessionStorage.setItem('aspire-v','1');fetch('/api/visit',{method:'POST',keepalive:true}).catch(()=>{})}}catch(e){}

/* nav */
const burger=$('#burger'),menu=$('#menu');
if(burger){
  burger.addEventListener('click',()=>{const o=menu.classList.toggle('open');burger.setAttribute('aria-expanded',o);document.body.classList.toggle('menu-open',o)});
  menu.addEventListener('click',e=>{if(e.target.closest('a')){menu.classList.remove('open');burger.setAttribute('aria-expanded','false');document.body.classList.remove('menu-open')}});
}
function setNav(inside){const g=$('#navGuest'),u=$('#navUser');if(g)g.hidden=inside;if(u)u.hidden=!inside}
setNav(flag.get());
// confirm the session quietly (cheap endpoint: returns 401 fast when logged out)
const sessionCheck=!flag.get()?Promise.resolve(false):fetch('/api/me',{credentials:'same-origin'}).then(r=>{const ok=r.ok;flag.set(ok);setNav(ok);return ok}).catch(()=>flag.get());

/* content (about, faq, contacts, ambassadors, events) */
let contentP=null;
const content=()=>contentP||(contentP=fetch('/api/content').then(r=>r.ok?r.json():Promise.reject()).catch(()=>null));

function renderEvents(list,loggedIn){
  const el=$('#eventsList');if(!el)return;
  const lim=parseInt(el.dataset.limit||'0',10);
  const evs=lim?list.slice(0,lim):list;
  if(!evs.length){el.innerHTML='<div class="empty"><b>Скоро анонсируем</b>Ближайшие мастер-классы появятся здесь. Зарегистрируйтесь, чтобы записываться в один клик.</div>';return}
  el.innerHTML=evs.map(ev=>{
    const full=ev.capacity&&ev.count>=ev.capacity;
    const act=loggedIn?`<a class="btn sm" href="/app#events">${full?'Подробнее':'Записаться в кабинете'}</a>`:`<a class="btn sm" href="/register">Зарегистрироваться и записаться</a>`;
    return A.eventCard(ev,act)}).join('');
}
const person=p=>`<div class="person"><div class="ava" aria-hidden="true">${esc(A.initials(p.name))}</div><div><b>${esc(p.name)}</b><span class="meta">${esc(p.role==='mentor'?'Ментор':p.role==='team'?'Команда':p.role||'')}${p.program?' · '+esc(p.program):''}${A.place(p)?' · '+A.place(p):''}</span>${p.badges?`<div class="hbs" style="margin-top:8px">${A.badges(p)}</div>`:''}${p.bio?`<p>${esc(p.bio)}</p>`:''}</div></div>`;

async function loadContent(){
  const d=await content();
  if(!d){const el=$('#eventsList');if(el)el.innerHTML='<div class="empty"><b>Не удалось загрузить</b>Обновите страницу.</div>';return}
  const c=d.content||{};
  if($('#eventsList'))sessionCheck.then(ok=>renderEvents(d.events||[],ok));
  const amb=d.ambassadors||[];
  if($('#ambWrap')){$('#ambWrap').hidden=!amb.length;$('#amb').innerHTML=amb.map(person).join('')}
  if($('#aLead')){
    $('#aLead').textContent=c.about?.lead||'';
    $('#aText').innerHTML=A.paras(c.about?.text);
    $('#aPoints').innerHTML=(c.about?.points||[]).map((p,i)=>`<div class="point"><span class="pn">${String(i+1).padStart(2,'0')}</span><div><h3>${esc(p.t)}</h3><p>${esc(p.d)}</p></div></div>`).join('');
    $('#teamWrap').hidden=!(c.team||[]).length;
    $('#team').innerHTML=(c.team||[]).map(p=>person({...p})).join('');
  }
  if($('#faqList'))$('#faqList').innerHTML=(c.faq||[]).map(f=>`<details><summary>${esc(f.q)}</summary>${A.paras(f.a)}</details>`).join('')||'<div class="empty"><b>Пока пусто</b></div>';
  if($('#cLinks')){
    const k=c.contacts||{},L=[];
    const url=(v,base)=>/^https:\/\//.test(v)?v:base+v.replace(/^@/,'');
    if(k.instagram)L.push(['Instagram',url(k.instagram,'https://instagram.com/'),k.instagram]);
    if(k.telegram)L.push(['Telegram',url(k.telegram,'https://t.me/'),k.telegram]);
    if(k.email)L.push(['Email','mailto:'+k.email,k.email]);
    if(k.phone)L.push(['Телефон','tel:'+k.phone.replace(/[^\d+]/g,''),k.phone]);
    if(k.city)L.push(['Город',null,k.city]);
    $('#cLinks').innerHTML=L.map(([t,h,v])=>`<div class="clink"><span class="meta">${t}</span>${h?`<a href="${esc(h)}" target="_blank" rel="noopener">${esc(v)}</a>`:`<b>${esc(v)}</b>`}</div>`).join('');
  }
}
if($('#eventsList')||$('#ambWrap')||$('#aLead')||$('#faqList')||$('#cLinks'))loadContent();

function stats(){return fetch('/api/stats').then(r=>r.ok?r.json():null).catch(()=>null)}
if($('#sMentors'))stats().then(d=>{if(!d)return;$('#sMentors').textContent=d.mentors;$('#sFll').textContent=d.fll;$('#sFtc').textContent=d.ftc;$('#sCountries').textContent=Object.keys(d.countries||{}).length});

/* contact form */
$('#fMsg')?.addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target,box=$('#mMsg');
  const v=n=>f.querySelector(`[name="${n}"]`).value.trim();
  if(!v('name')||!v('contact')||v('text').length<3){A.msg(box,'Заполните имя, контакт и сообщение.',false);return}
  const btn=f.querySelector('[type=submit]');btn.disabled=true;
  try{await A.api('/api/content',{name:v('name'),contact:v('contact'),topic:v('topic'),text:v('text'),'bot-field':v('bot-field')});f.reset();A.msg(box,'Спасибо! Сообщение отправлено, мы ответим по указанному контакту.',true)}
  catch(err){A.msg(box,err.message,false)}
  btn.disabled=false;
});

/* login / register: go straight to the dashboard */
const QS=new URLSearchParams(location.search);
const NEXT=(n=>/^\/app(#[a-z]+)?$/.test(n||'')?n:'/app')(QS.get('next'));
if(PAGE==='login'||PAGE==='register')sessionCheck.then(ok=>{if(ok)location.replace(NEXT)});

/* show / hide password */
for(const i of document.querySelectorAll('input[type=password]')){
  const w=document.createElement('span');w.className='pwbox';i.parentNode.insertBefore(w,i);w.appendChild(i);
  const b=document.createElement('button');b.type='button';b.className='pweye';b.textContent='Показать';b.setAttribute('aria-label','Показать пароль');
  b.addEventListener('click',()=>{const s=i.type==='password';i.type=s?'text':'password';b.textContent=s?'Скрыть':'Показать';b.setAttribute('aria-label',s?'Скрыть пароль':'Показать пароль');i.focus()});
  w.appendChild(b);
}
const busy=(btn,on,text)=>{if(on){btn.dataset.t=btn.textContent;btn.textContent=text;btn.disabled=true}else{btn.textContent=btn.dataset.t||btn.textContent;btn.disabled=false}};
const normEm=v=>v.trim().toLowerCase().replace(/\s+/g,'');

if($('#fLogin')){
  const f=$('#fLogin'),em0=QS.get('email');
  if(em0)f.querySelector('[name=email]').value=em0;
  (em0?f.querySelector('[name=password]'):f.querySelector('[name=email]')).focus({preventScroll:true});
  f.addEventListener('submit',async e=>{
    e.preventDefault();const box=$('#mLogin');
    const ei=f.querySelector('[name=email]'),pi=f.querySelector('[name=password]');
    const em=normEm(ei.value),pw=pi.value;ei.value=em;
    if(!em){A.msg(box,'Введите email.',false);A.mark(ei);return}
    if(!pw){A.msg(box,'Введите пароль.',false);A.mark(pi);return}
    const btn=f.querySelector('[type=submit]');busy(btn,true,'Входим…');
    try{const r=await A.api('/api/auth',{action:'login',email:em,password:pw});flag.set(true);location.href=(r.role==='admin'&&NEXT==='/app')?'/app#admin':NEXT}
    catch(err){A.msg(box,err.status===401?'Неверный email или пароль. Проверьте раскладку и Caps Lock.':err.message,false);busy(btn,false);pi.select()}
  });
}
$('#fForgot')?.addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target,box=$('#mForgot'),v=n=>f.querySelector(`[name=${n}]`).value.trim();
  const em=normEm(v('email')),ct=v('contact')||em;
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)){A.msg(box,'Укажите email, с которым регистрировались.',false);A.mark(f.querySelector('[name=email]'));return}
  const btn=f.querySelector('[type=submit]');busy(btn,true,'Отправляем…');
  try{await A.api('/api/content',{name:em,contact:ct,topic:'Восстановление пароля',text:'Прошу выдать временный пароль для аккаунта '+em,'bot-field':v('bot-field')});f.reset();A.msg(box,'Запрос отправлен. Организаторы свяжутся с вами и выдадут временный пароль.',true)}
  catch(err){A.msg(box,err.message,false)}
  busy(btn,false);
});

/* sign-up: two buttons (who are you) -> about you -> contact and login */
if($('#fReg')){
  const f=$('#fReg'),box=$('#mReg'),DK='aspire-reg-2';
  const TXT={
    team:{title:'Регистрация команды',other:'Я не команда',note:'Телефон команды видят только организаторы и ментор, которому вы отправите запрос.'},
    mentor:{title:'Регистрация ментора',other:'Я не ментор',note:'После регистрации организаторы проверят профиль, и команды увидят вас в списке.'},
  };
  let role='',step=0,draft={};
  try{draft=JSON.parse(sessionStorage.getItem(DK)||'{}')}catch(e){}
  const saveDraft=()=>{if(!role)return;try{
    const v={};for(const el of f.elements){if(!el.name||el.name==='password'||el.name==='bot-field')continue;
      if(el.type==='checkbox'||el.type==='radio'){if(el.checked)(v[el.name]=v[el.name]||[]).push(el.value)}else v[el.name]=el.value}
    draft[role]=v;draft.role=role;draft.step=step;sessionStorage.setItem(DK,JSON.stringify(draft))}catch(e){}};
  const fill=v=>{for(const [k,x] of Object.entries(v||{}))for(const el of f.querySelectorAll(`[name="${k}"]`)){
    if(el.type==='checkbox'||el.type==='radio')el.checked=[].concat(x).includes(el.value);else el.value=x}
    const cp=f.querySelector('.cpick');if(cp)A.cpSync(cp);
    const by=f.querySelector('[name=reachBy]:checked');if(by&&v?.reach!==undefined){by.dispatchEvent(new Event('change',{bubbles:true}));f.querySelector('[name=reach]').value=v.reach}};
  function setRole(r){
    if(role===r)return;
    const email=f.querySelector('[name=email]').value;role=r;
    const L=document.documentElement.lang,def={langs:[L==='kk'?'Қазақша':L==='en'?'English':'Русский'],country:QS.get('country')||''};
    $('#step1').innerHTML=A.fields(r,def,1);$('#step2f').innerHTML=A.fields(r,{},2);
    fill(draft[r]);if(email)f.querySelector('[name=email]').value=email;
    if(QS.get('country')&&r==='mentor')f.querySelector('[name=country]').value=QS.get('country');
    $('#regTitle').textContent=TXT[r].title;$('#regSwitch').textContent=TXT[r].other;$('#regNote').textContent=TXT[r].note;
  }
  function show(n,{push=true,focus=true}={}){
    step=n;box.className='msg';
    $('#regChoice').hidden=n>0;f.hidden=n===0;
    if(n){
      $('#step1').hidden=n!==1;$('#step2').hidden=n!==2;
      $('#regStep').textContent=`Шаг ${n} из 2`;
      f.querySelectorAll('.prog i').forEach((b,i)=>b.classList.toggle('on',i<n));
      $('#regBtn').textContent=n===1?'Далее':'Создать аккаунт';
      if(focus&&matchMedia('(pointer:fine)').matches)$('#step'+n).querySelector('input,select')?.focus({preventScroll:true});
    }
    if(push)history.pushState({step:n,role},'',location.pathname+(n?'?role='+role:''));
    if(focus)window.scrollTo({top:0});
    saveDraft();
  }
  const start=r=>{setRole(r);show(1)};
  for(const b of document.querySelectorAll('.pick'))b.addEventListener('click',()=>start(b.dataset.role));
  $('#regSwitch').addEventListener('click',()=>show(0));
  $('#regBack').addEventListener('click',()=>show(step-1));
  addEventListener('popstate',e=>{const s=e.state||{step:0};if(s.role)setRole(s.role);show(s.role?s.step:0,{push:false})});
  f.addEventListener('input',()=>{box.className='msg';saveDraft()});f.addEventListener('change',saveDraft);
  const q0=QS.get('role');
  if(q0==='team'||q0==='mentor'){setRole(q0);show(draft.role===q0&&draft.step===2?2:1,{push:false,focus:false})}
  history.replaceState({step,role},'',location.href);

  f.addEventListener('submit',async e=>{
    e.preventDefault();
    const miss=A.missing(f,role,step);if(miss){A.msg(box,'Заполните поле: '+miss,false);return}
    if(step===1){show(2);return}
    const ei=f.querySelector('[name=email]'),pi=f.querySelector('[name=password]');
    const email=normEm(ei.value),pw=pi.value;ei.value=email;
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)){A.msg(box,'Проверьте email: он должен быть вида name@mail.com.',false);A.mark(ei);return}
    if(pw.length<8){A.msg(box,'Пароль должен быть не короче 8 символов.',false);A.mark(pi);return}
    const btn=$('#regBtn');busy(btn,true,'Создаём аккаунт…');
    try{await A.api('/api/auth',{action:'register',role,email,password:pw,'bot-field':f.querySelector('[name=bot-field]').value,...A.collect(f,role,1),...A.collect(f,role,2)});
      try{sessionStorage.removeItem(DK)}catch(e){}flag.set(true);location.href='/app?welcome=1'}
    catch(err){busy(btn,false);
      if(err.status===409){box.className='msg err show';box.innerHTML='Аккаунт с этим email уже есть. <a href="/login?email='+encodeURIComponent(email)+'">Войти</a>'}
      else A.msg(box,err.message,false);
      box.scrollIntoView({block:'center'})}
  });
}

/* home page: every country at a glance */
if($('#cMini')){
  const G=A.Geo;let have={};
  const draw=()=>{const l=G.lang();$('#cMini').innerHTML=[...G.ALL].sort((a,b)=>(have[b[0]]?1:0)-(have[a[0]]?1:0)||G.name(a[0]).localeCompare(G.name(b[0]),l)).map(([c])=>`<a class="cchip${have[c]?' on':''}" href="${have[c]?'/countries':'/register?role=mentor&country='+c}">${G.tag(c)}</a>`).join('')};
  draw();document.addEventListener('aspire-lang',draw);stats().then(d=>{if(d){have=d.countries||{};draw()}});
}

/* countries: where mentors already are and where we are still looking */
if($('#cList')){
  const G=A.Geo;let have={};
  const draw=()=>{
    const q=$('#cq').value.trim().toLowerCase(),l=G.lang();let any=false;
    $('#cList').innerHTML=G.REGIONS.map(r=>{
      const list=r.list.filter(c=>!q||G.words(c[0]).toLowerCase().includes(q)).sort((a,b)=>(have[b[0]]?1:0)-(have[a[0]]?1:0)||G.name(a[0]).localeCompare(G.name(b[0]),l));
      if(!list.length)return '';any=true;
      return `<section class="cregion"><h2 data-noi18n>${esc(r[l])}</h2><div class="cgrid">${list.map(([c])=>have[c]
        ?`<div class="country on"><b>${G.tag(c)}</b><span>Менторов: ${have[c]}</span></div>`
        :`<a class="country" href="/register?role=mentor&country=${c}"><b>${G.tag(c)}</b><span>Ищем ментора</span></a>`).join('')}</div></section>`}).join('');
    $('#cNone').hidden=any;
    $('#cHave').textContent=`${Object.keys(have).filter(c=>c!=='XX').length} из ${G.ALL.length}`;
  };
  draw();$('#cq').addEventListener('input',draw);document.addEventListener('aspire-lang',draw);
  stats().then(d=>{if(d){have=d.countries||{};draw()}});
}
}
