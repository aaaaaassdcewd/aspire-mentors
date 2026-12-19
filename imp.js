(()=>{
const css=document.createElement('style');
css.textContent='.impbar{position:sticky;top:0;z-index:20;display:flex;gap:12px;align-items:center;justify-content:center;flex-wrap:wrap;padding:10px 16px;background:#3a2a00;border-bottom:1px solid rgba(255,200,60,.5);color:#ffd36a;font:14px Manrope,sans-serif}.impbar .btn{min-height:36px}';
document.head.appendChild(css);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

if(document.getElementById('aview')){
  const add=()=>{for(const b of document.querySelectorAll('#aview [data-cab]')){
    if(b.closest('.cab-head')||!/^users\//.test(b.dataset.cab))continue;
    if(b.parentElement.querySelector('[data-imp]'))continue;
    const name=b.closest('article')?.querySelector('h3')?.firstChild?.textContent?.trim()||'';
    const x=document.createElement('button');x.className='btn ghost sm';x.dataset.imp=b.dataset.cab;x.dataset.name=name;x.textContent='Войти в аккаунт';b.after(x)}
    for(const r of document.querySelectorAll('#aview [data-reset]')){
      if(!r.closest('article')?.previousElementSibling?.classList.contains('cab-head')||r.parentElement.querySelector('[data-imp]'))continue;
      const x=document.createElement('button');x.className='btn sm';x.dataset.imp=r.dataset.reset;x.dataset.name=r.closest('article').querySelector('h3')?.firstChild?.textContent?.trim()||'';x.textContent='Войти в аккаунт';r.before(x)}};
  new MutationObserver(add).observe(document.getElementById('aview'),{childList:true,subtree:true});add();
  document.getElementById('aview').addEventListener('click',async e=>{
    const b=e.target.closest('[data-imp]');if(!b)return;e.stopPropagation();
    if(!confirm(`Войти в аккаунт «${b.dataset.name}»? Его кабинет откроется в новой вкладке. Если вы были залогинены на сайте своим аккаунтом, вход сменится на этот.`))return;
    let pw='';try{pw=sessionStorage.getItem('aspire-admin')||''}catch(_){}
    const w=window.open('about:blank','_blank');b.disabled=true;
    try{const r=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:pw,action:'impersonate',path:b.dataset.imp})});
      if(!r.ok)throw new Error(r.status===401?'Сессия админа истекла, войдите заново.':'Не удалось войти в аккаунт.');
      if(w)w.location='/app';else location.href='/app'}
    catch(err){if(w)w.close();alert(err.message)}
    b.disabled=false},true);
}

if(document.getElementById('dash')){
  fetch('/api/me',{credentials:'same-origin'}).then(r=>r.ok?r.json():null).then(d=>{
    if(!d?.impersonated)return;
    const bar=document.createElement('div');bar.className='impbar';
    bar.innerHTML=`<span><b>Режим администратора:</b> вы в аккаунте «${esc(d.me.name)}». Всё, что вы делаете, выполняется от его имени.</span><button class="btn sm" type="button">Выйти из аккаунта</button>`;
    bar.querySelector('button').onclick=async()=>{try{await fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'logout'})})}catch(_){}location.href='/admin'};
    document.body.prepend(bar)}).catch(()=>{});
}
})();
