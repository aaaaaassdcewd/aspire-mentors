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
const person=p=>`<div class="person"><div class="ava" aria-hidden="true">${esc(A.initials(p.name))}</div><div><b>${esc(p.name)}</b><span class="meta">${esc(p.role==='mentor'?'Ментор':p.role==='team'?'Команда':p.role||'')}${p.program?' · '+esc(p.program):''}${p.city?' · '+esc(p.city):''}</span>${p.badges?`<div class="hbs" style="margin-top:8px">${A.badges(p)}</div>`:''}${p.bio?`<p>${esc(p.bio)}</p>`:''}</div></div>`;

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

if($('#sMentors'))fetch('/api/stats').then(r=>r.ok?r.json():null).then(d=>{if(!d)return;$('#sMentors').textContent=d.mentors;$('#sFll').textContent=d.fll;$('#sFtc').textContent=d.ftc}).catch(()=>{});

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

if($('#fReg')){
  const NOTE={team:'Команды — школы «Келешек мектебі» с командами FLL Challenge или FTC.',mentor:'Менторы — опытные команды FLL / FTC и наставники. Профиль появится в кабинетах команд после проверки организаторами.'};
  let role=new URLSearchParams(location.search).get('role')==='mentor'?'mentor':'team';
  const setRole=r=>{
    const keep=$('#profileFields').firstChild?A.collect($('#fReg'),role):{};
    role=r;
    for(const i of document.querySelectorAll('[name=role]'))i.checked=i.value===r;
    $('#profileFields').innerHTML=A.fields(r,{name:keep.name,city:keep.city,number:keep.number,phone:keep.phone,telegram:keep.telegram});
    $('#regBtn').textContent=r==='team'?'Создать аккаунт команды':'Создать аккаунт ментора';
    $('#roleNote').textContent=NOTE[r];
  };
  for(const i of document.querySelectorAll('[name=role]'))i.addEventListener('change',()=>setRole(i.value));
  /* draft: keep what was typed if the page is reloaded or the network fails */
  const DK='aspire-reg-draft';
  let draft={};try{draft=JSON.parse(sessionStorage.getItem(DK)||'{}')}catch(e){}
  if(draft.role&&!QS.get('role'))role=draft.role;
  setRole(role);
  if(draft.data){const f=$('#fReg');if(draft.email)f.querySelector('[name=email]').value=draft.email;
    for(const [k,v] of Object.entries(draft.data)){if(Array.isArray(v)){for(const c of f.querySelectorAll(`[name="${k}"]`))c.checked=v.includes(c.value)}else{const el=f.querySelector(`[name="${k}"]`);if(el&&v)el.value=v}}}
  const saveDraft=()=>{try{const f=$('#fReg');sessionStorage.setItem(DK,JSON.stringify({role,email:f.querySelector('[name=email]').value,data:A.collect(f,role)}))}catch(e){}};
  $('#fReg').addEventListener('input',saveDraft);$('#fReg').addEventListener('change',saveDraft);
  $('#fReg').addEventListener('submit',async e=>{
    e.preventDefault();const f=e.target,box=$('#mReg');
    const ei=f.querySelector('[name=email]'),pi=f.querySelector('[name=password]');
    const email=normEm(ei.value),pw=pi.value;ei.value=email;
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)){A.msg(box,'Проверьте email: он должен быть вида name@mail.kz.',false);A.mark(ei);return}
    if(pw.length<8){A.msg(box,'Пароль должен быть не короче 8 символов.',false);A.mark(pi);return}
    const miss=A.missing(f,role);if(miss){A.msg(box,'Заполните поле: '+miss,false);return}
    const btn=$('#regBtn');busy(btn,true,'Создаём аккаунт…');
    try{await A.api('/api/auth',{action:'register',role,email,password:pw,'bot-field':f.querySelector('[name=bot-field]').value,...A.collect(f,role)});
      try{sessionStorage.removeItem(DK)}catch(e){}flag.set(true);location.href='/app?welcome=1'}
    catch(err){busy(btn,false);
      if(err.status===409){box.className='msg err show';box.innerHTML='Аккаунт с этим email уже есть. <a href="/login?email='+encodeURIComponent(email)+'">Войти</a>';box.scrollIntoView({block:'center'})}
      else{A.msg(box,err.message,false);box.scrollIntoView({block:'center'})}}
  });
}
}
