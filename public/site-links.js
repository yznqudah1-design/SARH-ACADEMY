/* روابط التواصل والهوية المشتركة بين الصفحة الرئيسية والصفحات القانونية.
   كل الروابط تُبنى من SARH_CONFIG، وأي رابط قيمته فارغة يُخفى. */
(function(){
  const cfg=window.SARH_CONFIG||{};
  const digits=String(cfg.WHATSAPP_NUMBER||'').replace(/\D/g,'');
  const waUrl=digits?`https://wa.me/${digits}`:'';
  const localPhone=digits.startsWith('962')?'0'+digits.slice(3):digits;
  const email=String(cfg.SUPPORT_EMAIL||'').trim();
  const safeUrl=v=>{try{const u=new URL(String(v||'').trim());return u.protocol==='https:'?u.href:''}catch{return ''}};
  const fb=safeUrl(cfg.FACEBOOK_URL),ig=safeUrl(cfg.INSTAGRAM_URL);

  // الوضع المظلم للصفحات التي لا تحمّل app.js
  try{if(!document.documentElement.hasAttribute('data-theme')){const t=localStorage.getItem('sarhTheme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.setAttribute('data-theme',t)}}catch{}

  function link(href,icon,label,{external=true,ltr=false}={}){
    const a=document.createElement('a');a.href=href;if(external){a.target='_blank';a.rel='noopener'}if(ltr)a.dir='ltr';
    const i=document.createElement('span');i.className=`social-icon ${icon}`;i.textContent={fb:'f',ig:'◎',phone:'☎',wa:'◉',mail:'@'}[icon];
    const t=document.createElement('span');t.textContent=label;a.append(i,t);return a;
  }
  function render(){
    document.querySelectorAll('[data-contact-links]').forEach(box=>{
      box.querySelectorAll('a').forEach(a=>a.remove());
      if(fb)box.appendChild(link(fb,'fb','صفحتنا على فيسبوك'));
      if(ig)box.appendChild(link(ig,'ig','sarh courses'));
      if(digits)box.appendChild(link(`tel:+${digits}`,'phone',localPhone,{external:false,ltr:true}));
      if(waUrl)box.appendChild(link(waUrl,'wa',`WhatsApp ${localPhone}`,{ltr:true}));
      if(email)box.appendChild(link(`mailto:${email}`,'mail',email,{external:false,ltr:true}));
      box.classList.toggle('hidden',!box.querySelector('a'));
    });
    document.querySelectorAll('[data-whatsapp-link]').forEach(a=>{if(waUrl){a.href=waUrl;a.target='_blank';a.rel='noopener';a.classList.remove('hidden')}else a.classList.add('hidden')});
    document.querySelectorAll('[data-support-email]').forEach(a=>{if(email){a.href=`mailto:${email}`;if(!a.dataset.keepText)a.textContent=email;a.classList.remove('hidden')}else a.classList.add('hidden')});
    document.querySelectorAll('[data-legal-name]').forEach(el=>{const n=String(cfg.LEGAL_ENTITY_NAME||'').trim();el.textContent=n||'الجهة المشغّلة لأكاديمية صرح'});
    document.querySelectorAll('[data-contact-fallback]').forEach(el=>el.classList.toggle('hidden',Boolean(waUrl||email)));
    document.querySelectorAll('[data-year]').forEach(el=>el.textContent=new Date().getFullYear());
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render);else render();
})();
