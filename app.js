{
const A=window.Aspire,$=s=>document.querySelector(s),esc=A.esc;
let loggedIn=false,events=[];

try{if(!sessionStorage.getItem('aspire-v')){sessionStorage.setItem('aspire-v','1');fetch('/api/visit',{method:'POST',keepalive:true}).catch(()=>{})}}catch(e){fetch('/api/visit',{method:'POST'}).catch(()=>{})}

/* mobile menu */
const burger=$('#burger'),menu=$('#menu');
burger.addEventListener('click',()=>{const o=menu.classList.toggle('open');burger.setAttribute('aria-expanded',o)});
menu.addEventListener('click',e=>{if(e.target.closest('a')){menu.classList.remove('open');burger.setAttribute('aria-expanded','false')}});

/* register / login */
let role='team';
function setRole(r){
  role=r;
  for(const i of document.querySelectorAll('[name=role]'))i.checked=i.value===r;
  const keep=$('#profileFields').firstChild?A.collect($('#fReg'),role==='team'?'mentor':'team'):{};
  $('#profileFields').innerHTML=A.fields(r,{name:keep.name,city:keep.city,number:keep.number});
  $('#regBtn').textContent=r==='team'?'Создать аккаунт команды':'Создать аккаунт ментора';
}
function setMode(m){
  for(const b of document.querySelectorAll('#join .tabs .tab'))b.setAttribute('aria-selected',b.dataset.mode===m);
  $('#fReg').hidden=m!=='register';$('#fLogin').hidden=m!=='login';
  $('#joinTitle').textContent=m==='login'?'Вход':'Регистрация';
}
for(const b of document.querySelectorAll('[data-mode]'))b.addEventListener('click',()=>{setMode(b.dataset.mode);if(b.dataset.role)setRole(b.dataset.role)});
for(const i of document.querySelectorAll('[name=role]'))i.addEventListener('change',()=>setRole(i.value));
if(location.hash==='#login'){setMode('login');setTimeout(()=>$('#join').scrollIntoView(),50)}

$('#fReg').addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target,box=$('#mReg');
  const email=f.querySelector('[name=email]').value.trim(),pw=f.querySelector('[name=password]').value;
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)){A.msg(box,'Проверьте email.',false);f.querySelector('[name=email]').focus();return}
  if(pw.length<8){A.msg(box,'Пароль должен быть не короче 8 символов.',false);f.querySelector('[name=password]').focus();return}
  const miss=A.missing(f,role);if(miss){A.msg(box,'Заполните поле: '+miss,false);return}
  const btn=$('#regBtn');btn.disabled=true;
  try{await A.api('/api/auth',{action:'register',role,email,password:pw,'bot-field':f.querySelector('[name=bot-field]').value,...A.collect(f,role)});location.href='/app'}
  catch(err){A.msg(box,err.message,false);if(err.status===409)setTimeout(()=>{setMode('login');$('#fLogin [name=email]').value=email},1200)}
  btn.disabled=false;
});
$('#fLogin').addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target,box=$('#mLogin');
  const em=f.querySelector('[name=email]').value.trim(),pw=f.querySelector('[name=password]').value;
  if(!em||!pw){A.msg(box,'Введите email и пароль.',false);return}
  const btn=f.querySelector('[type=submit]');btn.disabled=true;
  try{await A.api('/api/auth',{action:'login',email:em,password:pw});location.href='/app'}
  catch(err){A.msg(box,err.message,false)}
  btn.disabled=false;
});

/* contact form */
$('#fMsg').addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target,box=$('#mMsg');
  const v=n=>f.querySelector(`[name="${n}"]`).value.trim();
  if(!v('name')||!v('contact')||v('text').length<3){A.msg(box,'Заполните имя, контакт и сообщение.',false);return}
  const btn=f.querySelector('[type=submit]');btn.disabled=true;
  try{await A.api('/api/content',{name:v('name'),contact:v('contact'),topic:v('topic'),text:v('text'),'bot-field':v('bot-field')});f.reset();A.msg(box,'Спасибо! Сообщение отправлено, мы ответим по указанному контакту.',true)}
  catch(err){A.msg(box,err.message,false)}
  btn.disabled=false;
});

/* content */
function renderEvents(){
  const el=$('#eventsList');
  if(!events.length){el.innerHTML='<div class="empty"><b>Скоро анонсируем</b>Ближайшие мастер-классы появятся здесь. Зарегистрируйтесь, чтобы записываться в один клик.</div>';return}
  el.innerHTML=events.map(ev=>{
    const full=ev.capacity&&ev.count>=ev.capacity;
    const act=loggedIn?`<a class="btn sm" href="/app#events">${full?'Подробнее':'Записаться в кабинете'}</a>`:`<a class="btn sm" href="#join" data-mode="register">Зарегистрироваться и записаться</a>`;
    return A.eventCard(ev,act)}).join('');
  for(const b of el.querySelectorAll('[data-mode]'))b.addEventListener('click',()=>setMode(b.dataset.mode));
}
function renderContent(c){
  $('#aLead').textContent=c.about.lead||'';
  $('#aText').innerHTML=A.paras(c.about.text);
  $('#aPoints').innerHTML=(c.about.points||[]).map((p,i)=>`<div class="point"><span class="pn">${String(i+1).padStart(2,'0')}</span><div><h3>${esc(p.t)}</h3><p>${esc(p.d)}</p></div></div>`).join('');
  $('#teamWrap').hidden=!(c.team||[]).length;
  $('#team').innerHTML=(c.team||[]).map(p=>`<div class="person"><div class="ava" aria-hidden="true">${esc(A.initials(p.name))}</div><div><b>${esc(p.name)}</b><span class="meta">${esc(p.role)}</span>${p.bio?`<p>${esc(p.bio)}</p>`:''}</div></div>`).join('');
  const amb=window.__amb||[];
  $('#ambWrap').hidden=!amb.length;
  $('#amb').innerHTML=amb.map(p=>`<div class="person"><div class="ava" aria-hidden="true">${esc(A.initials(p.name))}</div><div><b>${esc(p.name)}</b><span class="meta">${esc(p.role==='mentor'?'Ментор':'Команда')}${p.program?' · '+esc(p.program):''}${p.city?' · '+esc(p.city):''}</span><div class="hbs" style="margin-top:8px">${A.badges(p)}</div></div></div>`).join('');
  $('#faqList').innerHTML=(c.faq||[]).map(f=>`<details><summary>${esc(f.q)}</summary>${A.paras(f.a)}</details>`).join('');
  $('#faq').hidden=!(c.faq||[]).length;
  const k=c.contacts||{},L=[];
  const url=(v,base)=>/^https:\/\//.test(v)?v:base+v.replace(/^@/,'');
  if(k.instagram)L.push(['Instagram',url(k.instagram,'https://instagram.com/'),k.instagram]);
  if(k.telegram)L.push(['Telegram',url(k.telegram,'https://t.me/'),k.telegram]);
  if(k.email)L.push(['Email',null,k.email]);
  if(k.phone)L.push(['Телефон',null,k.phone]);
  if(k.city)L.push(['Город',null,k.city]);
  $('#cLinks').innerHTML=L.map(([t,h,v])=>`<div class="clink"><span class="meta">${t}</span>${h?`<a href="${esc(h)}" target="_blank" rel="noopener">${esc(v)}</a>`:`<b>${esc(v)}</b>`}</div>`).join('');
}

setRole('team');
fetch('/api/content').then(r=>r.ok?r.json():null).then(d=>{if(!d)throw 0;window.__amb=d.ambassadors||[];renderContent(d.content);events=d.events||[];renderEvents()})
  .catch(()=>{$('#eventsList').innerHTML='<div class="empty"><b>Не удалось загрузить</b>Обновите страницу.</div>'});
A.api('/api/me').then(()=>{loggedIn=true;$('#navGuest').hidden=true;$('#navUser').hidden=false;renderEvents()}).catch(()=>{});
fetch('/api/stats').then(r=>r.ok?r.json():null).then(d=>{if(!d)return;$('#sMentors').textContent=d.mentors;$('#sFll').textContent=d.fll;$('#sFtc').textContent=d.ftc}).catch(()=>{});
}
