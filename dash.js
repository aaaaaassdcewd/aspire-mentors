{
const A=window.Aspire,$=s=>document.querySelector(s),esc=A.esc;
let D=null,tab='',F={q:'',prog:'',skill:''},CH={list:[],unread:0,with:'',thread:null},poll=null;

const isTeam=()=>D.me.role==='team';
const myProg=()=>D.me.program||'FLL Challenge';
const tag=s=>`<span class="tag">${esc(s)}</span>`;
const free=m=>Math.max(0,(parseInt(m.slots,10)||2)-(m.taken||0));

async function load(keepTab){
  try{[D]=await Promise.all([A.api('/api/me'),loadChats()])}
  catch(e){if(e.status===401){location.href='/#login';return}$('#loading').innerHTML='<b>Не удалось загрузить кабинет</b>Обновите страницу через минуту.';return}
  $('#loading').hidden=true;$('#app').hidden=false;
  const pend=(D.requests||[]).filter(r=>r.status==='pending').length,ev=(D.events||[]).length;
  const evTab=['events','Мероприятия'+(ev?` (${ev})`:'')],chTab=['chat','Сообщения'];
  const tabs=isTeam()?[['mentors','Менторы'],chTab,['teams','Команды FLL и FTC'],evTab,['profile','Мой профиль']]
    :[['requests','Запросы'+(pend?` (${pend})`:'')],chTab,['teams','Команды FLL и FTC'],['mentors','Другие менторы'],evTab,['profile','Мой профиль']];
  if(!keepTab||!tabs.some(t=>t[0]===tab)){tab=(location.hash.slice(1)&&tabs.some(t=>t[0]===location.hash.slice(1)))?location.hash.slice(1):tabs[0][0];F.prog=isTeam()?myProg():''}
  $('#tabs').innerHTML=tabs.map(([k,l])=>`<button class="tab" role="tab" data-t="${k}" aria-selected="${k===tab}">${esc(l)}${k==='chat'?'<span class="dot" id="chUnread"></span>':''}</button>`).join('');
  badge();head();render();
}
function head(){
  const m=D.me;
  $('#who').textContent=m.email;
  $('#hello').textContent=m.name;
  $('#sub').textContent=isTeam()?`Команда ${myProg()} · ${m.school||''} · ${m.city||''}`:`Ментор · менторит ${A.forOf(m).join(' и ')} · ${m.city||''}`;
  let s='';
  if(isTeam()){
    const r=m.request,mm=D.myMentor;
    if(!r||!mm)s='<span class="badge">Ментор не выбран</span> Выберите ментора во вкладке «Менторы».';
    else if(r.status==='pending')s=`<span class="badge">Запрос отправлен</span> Ждём ответа от «${esc(mm.name)}».`;
    else if(r.status==='accepted')s=`<span class="badge on">Ваш ментор</span> ${esc(mm.name)}<div class="cl">${A.contacts(mm)}<button class="btn ghost sm" data-chat="${esc(mm.id)}">Написать</button></div>`;
    else if(r.status==='declined')s=`<span class="badge off">Отказ</span> «${esc(mm.name)}» не может взять команду. Выберите другого ментора.`;
  }else{
    s=m.approved?`<span class="badge on">Профиль одобрен</span> Команды видят вас в списке. Занято мест: ${m.taken||0} из ${esc(m.slots||2)}.`
      :'<span class="badge">На проверке</span> Организаторы проверят профиль, после этого команды увидят вас и смогут отправлять запросы.';
  }
  const mb=A.badges(m);
  if(mb)s+=`<div class="hbs">${mb}</div>`;
  $('#status').innerHTML=s;
}
function filters(withSkill){
  return `<div class="filters">
  <input id="fq" type="search" placeholder="Поиск по названию, школе или городу" aria-label="Поиск" value="${esc(F.q)}">
  <select id="fp" aria-label="Программа"><option value="">FLL и FTC</option><option value="FLL Challenge"${F.prog==='FLL Challenge'?' selected':''}>FLL Challenge</option><option value="FTC"${F.prog==='FTC'?' selected':''}>FTC</option></select>
  ${withSkill?`<select id="fs" aria-label="Направление"><option value="">Все направления</option>${A.SKILLS.map(s=>`<option${F.skill===s?' selected':''}>${esc(s)}</option>`).join('')}</select>`:''}
  </div>`;
}
const match=(o,keys)=>!F.q||keys.map(k=>o[k]||'').join(' ').toLowerCase().includes(F.q.toLowerCase());

function mentorCard(m){
  let act='';
  if(isTeam()){
    const r=D.me.request,mine=r&&r.mentorId===m.id,fits=A.forOf(m).includes(myProg());
    if(mine&&r.status==='accepted')act='<span class="badge on">Ваш ментор</span>';
    else if(mine&&r.status==='pending')act=`<span class="badge">Запрос отправлен</span><button class="btn ghost sm" data-cancel>Отменить</button>`;
    else if(mine&&r.status==='declined')act='<span class="badge off">Отказал</span>';
    else if(r?.status==='accepted')act='';
    else if(!fits)act=`<span class="meta">Не берёт команды ${esc(myProg())}</span>`;
    else if(!free(m))act='<span class="meta">Свободных мест нет</span>';
    else act=`<button class="btn sm" data-req="${esc(m.id)}">${r?.status==='pending'?'Выбрать вместо текущего':'Выбрать ментором'}</button>`;
    act+=`<button class="btn ghost sm" data-chat="${esc(m.id)}">Написать</button>`;
  }
  return `<article class="mentor"><h3>${esc(m.name)}${m.number?' <span class="meta">#'+esc(m.number)+'</span>':''}</h3>
  ${A.badges(m)?`<div class="hbs">${A.badges(m)}</div>`:''}
  <div class="meta">${esc(m.program)} · ${esc(m.city)}${m.format?' · '+esc(m.format):''}</div>
  <div class="meta">Менторит: <b class="ice">${esc(A.forOf(m).join(' и '))}</b> · свободно мест: <b class="ice">${free(m)}</b> из ${esc(m.slots)}</div>
  <div class="tags">${(m.skills||[]).map(tag).join('')}</div>
  ${m.awards?`<p>${esc(m.awards)}</p>`:''}
  <div class="cl">${A.contacts(m)}</div>
  ${act?`<div class="acts">${act}</div>`:''}</article>`;
}
function teamCard(t,extra=''){
  return `<article class="mentor"><h3>${esc(t.name)}${t.number?' <span class="meta">#'+esc(t.number)+'</span>':''}</h3>
  ${A.badges(t)?`<div class="hbs">${A.badges(t)}</div>`:''}
  <div class="meta"><b class="ice">${esc(t.program)}</b> · ${esc(t.school||'')} · ${esc(t.city||'')}</div>
  <div class="meta">${esc(t.exp||'')}${t.members?' · участников: '+esc(t.members):''}</div>
  ${t.help?.length?`<div class="meta">Нужна помощь:</div><div class="tags">${t.help.map(tag).join('')}</div>`:''}
  ${t.hasMentor?'<span class="badge on">Есть ментор</span>':''}${extra}${!extra&&!isTeam()&&D.me.approved?`<div class="acts"><button class="btn ghost sm" data-chat="${esc(t.id)}">Написать</button></div>`:''}</article>`;
}
const empty=(b,t)=>`<div class="empty"><b>${b}</b>${t}</div>`;

function render(){
  for(const b of document.querySelectorAll('#tabs .tab'))b.setAttribute('aria-selected',b.dataset.t===tab);
  const v=$('#view');
  if(tab==='mentors'){
    const sc=m=>(m.badges?.star?4:0)+(m.badges?.certified?2:0)+(m.badges?.ambassador?1:0);
    const list=D.mentors.filter(m=>match(m,['name','city','program'])&&(!F.prog||A.forOf(m).includes(F.prog))&&(!F.skill||(m.skills||[]).includes(F.skill))).sort((a,b)=>sc(b)-sc(a));
    v.innerHTML=filters(true)+(list.length?`<div class="grid">${list.map(mentorCard).join('')}</div>`
      :D.mentors.length?empty('Ничего не найдено','Измените поиск или фильтры.'):empty('Менторов пока нет','Организаторы проверяют заявки менторов. Загляните сюда позже.'));
  }else if(tab==='teams'){
    const list=D.teams.filter(t=>match(t,['name','school','city'])&&(!F.prog||t.program===F.prog));
    v.innerHTML=filters(false)+`<p class="meta" style="margin:-8px 0 18px">Всего команд: FLL — ${D.teams.filter(t=>t.program==='FLL Challenge').length+(isTeam()&&myProg()==='FLL Challenge'?1:0)}, FTC — ${D.teams.filter(t=>t.program==='FTC').length+(isTeam()&&myProg()==='FTC'?1:0)} (вместе с вашей). Контакты команд скрыты.</p>`
      +(list.length?`<div class="grid">${list.map(t=>teamCard(t)).join('')}</div>`:empty(D.teams.length?'Ничего не найдено':'Других команд пока нет','Как только зарегистрируются новые команды, они появятся здесь.'));
  }else if(tab==='requests'){
    const rq=D.requests||[];
    v.innerHTML=rq.length?`<div class="grid">${rq.map(t=>teamCard(t,`<dl class="mini"><dt>Тренер</dt><dd>${esc(t.coach)}</dd>${t.note?`<dt>Комментарий</dt><dd>${esc(t.note)}</dd>`:''}</dl>
      <div class="cl">${A.contacts(t)}</div><div class="acts"><button class="btn ghost sm" data-chat="${esc(t.id)}">Написать</button>${t.status==='pending'?`<button class="btn sm" data-acc="${esc(t.id)}">Принять</button><button class="btn ghost sm" data-dec="${esc(t.id)}">Отказать</button>`
      :t.status==='accepted'?'<span class="badge on">Вы ментор этой команды</span>':'<span class="badge off">Отказано</span>'}</div>`)).join('')}</div>`
      :empty('Запросов пока нет',D.me.approved?'Когда команда выберет вас ментором, запрос появится здесь вместе с её контактами.':'Сначала организаторы одобрят ваш профиль.');
  }else if(tab==='chat'){
    v.innerHTML=`<div class="chat${CH.with?' open':''}"><aside class="clist" id="clist"></aside><section class="thread" id="thread"></section></div>`;
    drawList();drawThread();
  }else if(tab==='events'){
    const evs=D.events||[];
    v.innerHTML=evs.length?`<div class="events">${evs.map(e=>{
      const full=e.capacity&&e.count>=e.capacity;
      const act=e.going?`<span class="badge on">Вы записаны</span><button class="btn ghost sm" data-unrsvp="${esc(e.id)}">Отменить запись</button>`
        :full?'':`<button class="btn sm" data-rsvp="${esc(e.id)}">Записаться</button>`;
      return A.eventCard(e,act)}).join('')}</div>`
      :empty('Пока нет мероприятий','Когда организаторы объявят мастер-класс, он появится здесь, и на него можно будет записаться.');
  }else if(tab==='profile'){
    v.innerHTML=`<form id="fProf" class="panel" novalidate><h2 style="font-size:28px;margin-bottom:8px">Профиль</h2>
    <p class="meta">Email: ${esc(D.me.email)}</p>${A.fields(D.me.role,D.me)}
    <details class="pw"><summary>Сменить пароль</summary><div class="fgrid">
    <label>Текущий пароль<input type="password" name="oldPassword" autocomplete="current-password"></label>
    <label>Новый пароль <small>не короче 8</small><input type="password" name="newPassword" autocomplete="new-password"></label></div></details>
    <div class="msg" id="pMsg"></div><button class="btn" type="submit">Сохранить</button></form>`;
  }
}

$('#tabs').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;tab=b.dataset.t;history.replaceState(null,'','#'+tab);$('#gMsg').className='msg';if(tab==='chat'&&CH.with)openChat(CH.with);render()});

/* ---------- chat ---------- */
const tm=s=>{const d=new Date(s),n=new Date();const same=d.toDateString()===n.toDateString();return d.toLocaleString('ru-RU',same?{hour:'2-digit',minute:'2-digit'}:{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})};
async function loadChats(){try{const r=await A.api('/api/chat');CH.list=r.chats||[];CH.unread=r.unread||0}catch(e){}badge()}
function badge(){const d=$('#chUnread');if(d){d.textContent=CH.unread||'';d.hidden=!CH.unread}}
function drawList(){
  const el=$('#clist');if(!el)return;
  el.innerHTML=`<h3>Диалоги</h3>`+(CH.list.length?CH.list.map(c=>`<button class="citem${c.id===CH.with?' on':''}" data-open="${esc(c.id)}"><span class="ava sm" aria-hidden="true">${esc(A.initials(c.name))}</span><span class="cbody"><b>${esc(c.name)}</b><span class="meta">${c.last.mine?'Вы: ':''}${esc(c.last.text)}</span></span>${c.unread?`<span class="dot">${c.unread}</span>`:''}</button>`).join('')
    :`<p class="meta">${isTeam()?'Начните диалог кнопкой «Написать» на карточке ментора.':'Здесь появятся сообщения от команд. Написать команде можно с её карточки.'}</p>`);
}
function drawThread(){
  const el=$('#thread');if(!el)return;const t=CH.thread;
  if(!CH.with){el.innerHTML='<div class="empty"><b>Выберите диалог</b>Сообщения хранятся в кабинете, их видите только вы и собеседник.</div>';return}
  if(!t){el.innerHTML='<div class="empty"><b>Загрузка…</b></div>';return}
  el.innerHTML=`<header class="thead"><button class="btn ghost sm back" data-back>←</button><div><b>${esc(t.other.name)}</b><span class="meta">${t.other.role==='mentor'?'Ментор':'Команда'}${t.other.program?' · '+esc(t.other.program):''}</span></div><div class="cl">${A.contacts(t.other)}</div></header>
  <div class="msgs" id="msgs">${msgs(t)}</div>
  ${t.canWrite?`<form id="fChat" class="compose"><textarea name="text" rows="1" maxlength="2000" placeholder="Сообщение… (Enter — отправить)"></textarea><button class="btn" type="submit">Отправить</button></form><p class="meta cnote">Организаторы проекта могут просматривать переписку, чтобы общение оставалось безопасным.</p>`:'<p class="meta" style="padding:12px">Писать в этот диалог сейчас нельзя.</p>'}`;
  const m=$('#msgs');m.scrollTop=m.scrollHeight;
}
const msgs=t=>t.messages.length?t.messages.map(m=>`<div class="bub${m.mine?' mine':''}"><p>${esc(m.text).replace(/\n/g,'<br>')}</p><time>${esc(tm(m.at))}</time></div>`).join(''):'<p class="meta" style="text-align:center;margin:auto">Сообщений пока нет. Напишите первым!</p>';
async function openChat(id,silent){
  if(!silent){CH.with=id;CH.thread=null;if(tab!=='chat'){tab='chat';history.replaceState(null,'','#chat');for(const b of document.querySelectorAll('#tabs .tab'))b.setAttribute('aria-selected',b.dataset.t==='chat');render()}else{$('.chat')?.classList.add('open');drawList();drawThread()}}
  try{const t=await A.api('/api/chat?with='+encodeURIComponent(id));if(CH.with!==id)return;
    const prev=CH.thread?.messages.length;CH.thread=t;
    if(silent&&$('#msgs')){if(prev!==t.messages.length){const m=$('#msgs'),bottom=m.scrollHeight-m.scrollTop-m.clientHeight<60;m.innerHTML=msgs(t);if(bottom)m.scrollTop=m.scrollHeight}}else drawThread();
    await loadChats();drawList();
  }catch(e){if(!silent)A.msg($('#gMsg'),e.message,false)}
}
function startPoll(){clearInterval(poll);poll=setInterval(async()=>{if(document.hidden)return;if(tab==='chat'&&CH.with)openChat(CH.with,true);else{await loadChats();if(tab==='chat')drawList()}},8000)}
startPoll();
$('#status').addEventListener('click',e=>{const b=e.target.closest('[data-chat]');if(b)openChat(b.dataset.chat)});
$('#view').addEventListener('input',e=>{if(e.target.id==='fq'){F.q=e.target.value;const pos=e.target.selectionStart;render();const q=$('#fq');q.focus();q.setSelectionRange(pos,pos)}});
$('#view').addEventListener('change',e=>{if(e.target.id==='fp'){F.prog=e.target.value;render()}if(e.target.id==='fs'){F.skill=e.target.value;render()}});

async function act(body,okText,btn){
  if(btn)btn.disabled=true;
  try{await A.api('/api/me',body);await load(true);A.msg($('#gMsg'),okText,true)}
  catch(err){if(err.status===401){location.href='/#login';return}A.msg($('#gMsg'),err.message,false);if(btn)btn.disabled=false}
}
$('#view').addEventListener('click',e=>{
  const t=e.target.closest('button')||e.target;
  if(t.dataset.chat){openChat(t.dataset.chat);return}
  if(t.dataset.open){openChat(t.dataset.open);return}
  if('back' in t.dataset){CH.with='';CH.thread=null;$('.chat')?.classList.remove('open');drawList();drawThread();return}
  if(t.dataset.req)act({action:'request',mentorId:t.dataset.req},'Запрос отправлен. Ментор увидит его в своём кабинете.',t);
  else if('cancel' in t.dataset)act({action:'cancel'},'Запрос отменён.',t);
  else if(t.dataset.acc)act({action:'respond',teamId:t.dataset.acc,accept:true},'Готово! Команда увидит, что вы её ментор.',t);
  else if(t.dataset.rsvp)act({action:'rsvp',eventId:t.dataset.rsvp,going:true},'Вы записаны на мероприятие.',t);
  else if(t.dataset.unrsvp)act({action:'rsvp',eventId:t.dataset.unrsvp,going:false},'Запись отменена.',t);
  else if(t.dataset.dec)act({action:'respond',teamId:t.dataset.dec,accept:false},'Запрос отклонён.',t);
});
$('#view').addEventListener('keydown',e=>{if(e.target.closest('#fChat')&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();const fc=$('#fChat');if(fc.requestSubmit)fc.requestSubmit();else fc.dispatchEvent(new Event('submit',{cancelable:true,bubbles:true}))}});
$('#view').addEventListener('submit',async e=>{
  if(e.target.id==='fChat'){e.preventDefault();const f=e.target,ta=f.querySelector('textarea'),text=ta.value.trim();if(!text)return;
    const btn=f.querySelector('[type=submit]');btn.disabled=true;
    try{await A.api('/api/chat',{to:CH.with,text});ta.value='';await openChat(CH.with,true);const m=$('#msgs');if(m)m.scrollTop=m.scrollHeight}
    catch(err){A.msg($('#gMsg'),err.message,false)}
    btn.disabled=false;ta.focus();return}
  if(e.target.id!=='fProf')return;e.preventDefault();
  const f=e.target,box=$('#pMsg'),role=D.me.role;
  const miss=A.missing(f,role);if(miss){A.msg(box,'Заполните поле: '+miss,false);return}
  const body={action:'update',...A.collect(f,role)};
  if(f.querySelector('[name=newPassword]').value){body.oldPassword=f.querySelector('[name=oldPassword]').value;body.newPassword=f.querySelector('[name=newPassword]').value}
  const btn=f.querySelector('[type=submit]');btn.disabled=true;
  try{await A.api('/api/me',body);await load(true);tab='profile';render();A.msg($('#pMsg'),'Профиль сохранён.',true)}
  catch(err){A.msg(box,err.message,false)}
  btn.disabled=false;
});
$('#logout').addEventListener('click',async()=>{try{await A.api('/api/auth',{action:'logout'})}catch(e){}location.href='/'});
load();
}
