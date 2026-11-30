// الدورات تُملأ من قاعدة البيانات فقط عبر api.listPublicCourses()
const courses = [];
let coursesState = 'loading'; // loading | ready | error

// بيانات لوحة الإدارة تُملأ من الخادم فقط (لا توجد بيانات تجريبية محلية)
let data = {requests:[],users:[],activities:[]};
let loginRole = 'student';
let requestFilter = 'all';
let requestSearch = '';
let currentUser = null;
const sarhConfig = window.SARH_CONFIG || {};
const api = window.SarhAPI ? new window.SarhAPI(sarhConfig) : null;
const productionMode = Boolean(api && api.enabled);
const SERVER_ERROR = 'تعذر الاتصال بالخادم، حاول لاحقاً';
function $(s,scope=document){return scope.querySelector(s)}
function $$(s,scope=document){return [...scope.querySelectorAll(s)]}
function escapeHTML(str=''){return String(str).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}
function showToast(message,type='success'){
  const toast=$('#toast'); toast.textContent=message; toast.className=`toast ${type} show`;
  clearTimeout(showToast.t); showToast.t=setTimeout(()=>toast.classList.remove('show'),3300);
}
function openModal(id){
  $$('.modal').forEach(m=>m.classList.remove('open'));
  const modal=$('#'+id); if(!modal)return; modal.classList.add('open');modal.setAttribute('aria-hidden','false');document.body.classList.add('modal-open');
}
function closeModals(){
  $$('.modal').forEach(m=>{m.classList.remove('open');m.setAttribute('aria-hidden','true')});document.body.classList.remove('modal-open');stopVideo();
}
// تحويل رابط الفيديو إلى مصدر تضمين آمن (YouTube / Vimeo / Google Drive / ملف مباشر)
function videoEmbedSource(url=''){
  let u;try{u=new URL(String(url).trim())}catch{return null}
  if(u.protocol!=='https:')return null;const host=u.hostname.replace(/^www\.|^m\./,'');
  if(host==='youtu.be'||host.endsWith('youtube.com')||host==='youtube-nocookie.com'){
    const m=u.href.match(/(?:youtu\.be\/|\/embed\/|\/shorts\/|\/live\/|\/v\/)([A-Za-z0-9_-]{6,})/);const id=m?.[1]||u.searchParams.get('v');
    return id&&/^[A-Za-z0-9_-]+$/.test(id)?{type:'iframe',src:`https://www.youtube-nocookie.com/embed/${id}?rel=0&autoplay=1`}:null;
  }
  if(host.endsWith('vimeo.com')){
    const m=u.pathname.match(/(?:\/video)?\/(\d+)(?:\/([A-Za-z0-9]+))?/);if(!m)return null;const h=m[2]||u.searchParams.get('h');
    return{type:'iframe',src:`https://player.vimeo.com/video/${m[1]}?autoplay=1${h?`&h=${encodeURIComponent(h)}`:''}`};
  }
  if(host==='drive.google.com'||host==='docs.google.com'){
    const m=u.pathname.match(/\/(?:file\/)?d\/([A-Za-z0-9_-]+)/);const id=m?.[1]||u.searchParams.get('id');
    return id&&/^[A-Za-z0-9_-]+$/.test(id)?{type:'iframe',src:`https://drive.google.com/file/d/${id}/preview`}:null;
  }
  if(/\.(mp4|webm|ogg)$/i.test(u.pathname))return{type:'video',src:u.href};
  return null;
}
function mountVideo(container,url){
  container.replaceChildren();const source=videoEmbedSource(url);
  if(!source){container.innerHTML='<div class="video-unavailable"><span>▷</span><p>تعذر تشغيل هذا الفيديو حالياً.</p></div>';return false}
  const el=document.createElement(source.type==='iframe'?'iframe':'video');el.src=source.src;
  if(source.type==='iframe'){el.allow='autoplay; fullscreen; picture-in-picture; encrypted-media';el.allowFullscreen=true;el.referrerPolicy='strict-origin-when-cross-origin';el.title='مشغل الفيديو'}
  else{el.controls=true;el.autoplay=true;el.preload='metadata'}
  container.appendChild(el);return true;
}

// Course cards
let courseFilter='all';
function renderCourses(filter=courseFilter){
  courseFilter=filter;const grid=$('#coursesGrid');
  if(coursesState==='loading'){grid.innerHTML='<p class="courses-status">جارٍ تحميل الدورات…</p>';return}
  if(coursesState==='error'){grid.innerHTML=`<p class="courses-status">${SERVER_ERROR}</p>`;return}
  const list=filter==='all'?courses:courses.filter(c=>c.type===filter);
  if(!list.length){grid.innerHTML='<p class="courses-status">لا توجد دورات منشورة في هذا القسم حالياً.</p>';return}
  grid.innerHTML=list.map(c=>`<article class="course-card">
    <div class="course-cover ${c.type}"><span class="cover-level">${escapeHTML(c.level)}</span><span class="cover-symbol">${escapeHTML(c.symbol)}</span></div>
    <div class="course-body"><span class="course-category">${escapeHTML(c.category)}</span><h3>${escapeHTML(c.title)}</h3><p>${escapeHTML(c.desc)}</p>
    <div class="course-meta"><span>▤ ${c.lessons} درساً</span><span>◷ ${c.hours} ساعة</span></div></div></article>`).join('');
}
renderCourses();
function courseType(category=''){
  const value=category.toLowerCase();if(value.includes('إدارة')||value.includes('مشاريع'))return'management';if(value.includes('مكتب')||value.includes('كميات')||value.includes('حصر'))return'technical';return'design';
}
function courseSymbol(slug='',title=''){
  const value=(slug+' '+title).toLowerCase();if(value.includes('primavera'))return'P6';if(value.includes('revit'))return'R';if(value.includes('quantity')||value.includes('كميات'))return'QS';if(value.includes('excel'))return'X';if(value.includes('civil'))return'C3';if(value.includes('autocad'))return'A';return title.trim().charAt(0)||'S';
}
function syncCourseSelect(){
  const select=$('#joinForm select[name="course"]');if(!select)return;const selected=select.value;
  const placeholder=coursesState==='loading'?'جارٍ تحميل الدورات…':coursesState==='error'?'تعذر تحميل الدورات':(courses.length?'اختر الدورة':'لا توجد دورات متاحة حالياً');
  select.innerHTML=`<option value="">${placeholder}</option>`+courses.filter(c=>c.dbId).map(c=>`<option value="${escapeHTML(c.dbId)}">${escapeHTML(c.title)}</option>`).join('');
  if(courses.some(c=>c.dbId===selected))select.value=selected;
}
async function syncPublishedCourses(){
  if(!productionMode){coursesState='error';renderCourses();syncCourseSelect();return}
  try{const rows=await api.listPublicCourses();courses.splice(0,courses.length,...(rows||[]).map(c=>({id:c.slug,dbId:c.id,title:c.title,category:c.category||'دورة هندسية',type:courseType(c.category),level:c.level||'جميع المستويات',symbol:courseSymbol(c.slug,c.title),desc:c.description||'دورة هندسية تطبيقية من أكاديمية صرح.',lessons:Number(c.lessons_count||0),hours:Number(c.duration_hours||0),introVideo:c.intro_video_url||'',introDuration:c.intro_video_duration||''})));coursesState='ready'}
  catch(err){console.warn('Could not load production courses',err);coursesState='error'}
  renderCourses();syncCourseSelect();renderIntroVideos();
}
// قسم «تعرّف على دوراتنا»: من الدورات المنشورة التي لديها فيديو تعريفي فقط
function renderIntroVideos(){
  const list=courses.filter(c=>c.introVideo&&videoEmbedSource(c.introVideo)).slice(0,3);const has=list.length>0;
  $('#intro-videos').classList.toggle('hidden',!has);$$('[data-intro-link]').forEach(a=>a.classList.toggle('hidden',!has));
  const art={design:['thumb-autocad','<div class="screen-art cad-screen"><span class="toolbar"></span><svg viewBox="0 0 300 160"><path d="M35 130L80 45l53 29 50-35 78 48-40 43zM80 45v85m53-56v56m50-91v91M35 130h226"/></svg></div>'],management:['thumb-primavera','<div class="screen-art primavera-screen"><span class="sidebars"></span><div class="gantt"><i></i><i></i><i></i><i></i><i></i></div></div>'],technical:['thumb-quantity','<div class="screen-art quantity-screen"><div class="plan-lines"></div><div class="calc"><b>128.50</b><span>× 24.00</span><em>3,084</em></div></div>']};
  $('#introVideoGrid').innerHTML=list.map((c,i)=>{const [cls,svg]=art[c.type]||art.design;return`<article class="video-card reveal${i?` delay-${i}`:''}" data-video="${escapeHTML(c.id)}" tabindex="0" role="button" aria-label="تشغيل الفيديو التعريفي لدورة ${escapeHTML(c.title)}">
    <div class="video-thumb ${cls}">${svg}${c.introDuration?`<span class="duration">${escapeHTML(c.introDuration)}</span>`:''}<span class="play-button" aria-hidden="true">▶</span></div>
    <div class="video-info"><div><small>${escapeHTML(c.category)}</small><h3>${escapeHTML(c.title)}</h3></div><span class="circle-arrow">↗</span></div></article>`}).join('');
}
syncCourseSelect();syncPublishedCourses();
// أرقام الثقة: تُعرض فقط من قاعدة البيانات، ولا يظهر عدد المتدربين إلا إذا تجاوز الحد الأدنى
async function loadPublicStats(){
  const row=$('#trustRow');if(!row||!productionMode)return;
  try{
    const stats=await api.getPublicStats();const min=Number(sarhConfig.MIN_PUBLIC_STUDENTS??50);const nf=new Intl.NumberFormat('ar-JO');
    if(stats.active_students>=min){$('#trustValue').textContent=nf.format(stats.active_students);$('#trustLabel').textContent='متدرب نشط في صرح'}
    else if(stats.published_courses>0){$('#trustValue').textContent=nf.format(stats.published_courses);$('#trustLabel').textContent=stats.published_courses===1?'دورة هندسية منشورة':'دورات هندسية منشورة'}
    else return;
    row.classList.remove('hidden');
  }catch(err){console.warn('Could not load public stats',err)}
}
loadPublicStats();
if(!productionMode)setTimeout(()=>showToast(SERVER_ERROR,'error'),300);
$('#courseFilters').addEventListener('click',e=>{if(!e.target.dataset.filter)return;$$('#courseFilters button').forEach(b=>b.classList.remove('active'));e.target.classList.add('active');renderCourses(e.target.dataset.filter)});

// Navigation
$('#menuToggle').addEventListener('click',()=>$('#mainNav').classList.toggle('open'));
$$('#mainNav a').forEach(a=>a.addEventListener('click',()=>$('#mainNav').classList.remove('open')));
window.addEventListener('scroll',()=>{
  const ids=['home','intro-videos','courses','how-it-works','faq'];let current='home';
  ids.forEach(id=>{const s=$('#'+id);if(s&&!s.classList.contains('hidden')&&scrollY>=s.offsetTop-150)current=id});
  $$('#mainNav a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#'+current));
});

// FAQ
$$('.faq-item>button').forEach(btn=>btn.addEventListener('click',()=>{
  const item=btn.parentElement; const was=item.classList.contains('open');
  $$('.faq-item').forEach(i=>{i.classList.remove('open');$('button b',i).textContent='+'});
  if(!was){item.classList.add('open');$('b',btn).textContent='−'}
}));

// Modal common
$$('[data-close-modal]').forEach(el=>el.addEventListener('click',closeModals));
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModals()});
$$('[data-open-login]').forEach(b=>b.addEventListener('click',()=>{setLoginRole('student');openModal('loginModal')}));
$$('[data-admin-login]').forEach(b=>b.addEventListener('click',()=>{setLoginRole('admin');openModal('loginModal')}));
$$('[data-go-join]').forEach(b=>b.addEventListener('click',()=>{closeModals();setTimeout(()=>$('#join').scrollIntoView(),100)}));

// Login
function setLoginRole(role){
  loginRole=role; $$('.login-tabs button').forEach(b=>b.classList.toggle('active',b.dataset.role===role));
  const usernameInput=$('#loginForm input[name="username"]');
  usernameInput.placeholder=role==='admin'?'أدخل اسم مستخدم الإدارة':'أدخل اسم المستخدم الصادر من الإدارة';
  $('#loginError').textContent='';
}
$$('.login-tabs button').forEach(b=>b.addEventListener('click',()=>setLoginRole(b.dataset.role)));
$('.show-pass').addEventListener('click',e=>{const input=$('#loginForm input[name=password]');input.type=input.type==='password'?'text':'password';e.target.textContent=input.type==='password'?'إظهار':'إخفاء'});
$('#forgotBtn').addEventListener('click',()=>showToast('يرجى التواصل مع إدارة الأكاديمية لاستعادة بيانات الدخول.','error'));
$('#loginForm').addEventListener('submit',async e=>{
  e.preventDefault();const fd=new FormData(e.target);const username=fd.get('username').trim();const password=fd.get('password');const error=$('#loginError');const submit=$('button[type="submit"]',e.target);error.textContent='';
  if(!productionMode){error.textContent=SERVER_ERROR;return}
  submit.disabled=true;submit.querySelector('b').textContent='…';
  try{
    const result=await api.signIn(username,password);const p=result.profile;
    if(p.role!==loginRole)throw new Error(loginRole==='admin'?'هذا الحساب لا يملك صلاحية الإدارة':'يرجى استخدام بوابة المتدربين لهذا الحساب');
    if(p.status!=='active')throw new Error('هذا الحساب غير نشط، يرجى التواصل مع الإدارة');
    await startSession(p);
    closeModals();showDashboard(p.role);showToast(`مرحباً ${p.full_name}، تم تسجيل الدخول بأمان`);
  }catch(err){await api.signOut().catch(()=>{});error.textContent=humanizeAuthError(err.message)}
  finally{submit.disabled=false;submit.querySelector('b').textContent='←'}
});
async function startSession(p){
  currentUser={id:p.id,name:p.full_name,email:p.contact_email,username:p.username,phone:p.phone,role:p.role,status:p.status,course:'',enrollments:[]};
  if(p.role==='admin')await hydrateAdminData();else{currentUser.enrollments=await api.getMyEnrollments();currentUser.course=currentUser.enrollments[0]?.courses?.title||'';}
}
function humanizeAuthError(message=''){
  if(/invalid login credentials/i.test(message))return 'اسم المستخدم أو كلمة المرور غير صحيحة.';
  if(/email not confirmed/i.test(message))return 'الحساب لم يُفعّل بعد من الإدارة.';
  if(/failed to fetch|network/i.test(message))return 'تعذر الاتصال بالخادم. تحقق من الإنترنت وحاول مجدداً.';
  return message||'تعذر تسجيل الدخول.';
}

// Request form
$('#joinForm').addEventListener('submit',async e=>{
  e.preventDefault();const fd=new FormData(e.target);const applicantStatus=fd.get('applicantStatus');
  const form={name:fd.get('name').trim(),phone:fd.get('phone').trim(),email:fd.get('email').trim(),specialty:fd.get('specialty'),courseId:fd.get('course'),applicantStatus};
  if(applicantStatus==='student'){form.university=(fd.get('university')||'').trim();form.studyYear=Number(fd.get('studyYear')||0)}
  const submit=$('button[type="submit"]',e.target);
  if(!productionMode){showToast(SERVER_ERROR,'error');return}
  form.turnstileToken=turnstileToken();
  if(!form.turnstileToken){showToast(turnstileState==='unavailable'?'التحقق الأمني غير متاح حالياً، حاول لاحقاً أو تواصل معنا عبر واتساب':turnstileState==='error'?'تعذر التحقق الأمني في متصفحك. حدّث الصفحة وحاول مجدداً، أو تواصل معنا عبر واتساب':'يرجى إكمال التحقق الأمني قبل الإرسال','error');return}
  submit.disabled=true;const label=$('span',submit);const original=label.textContent;label.textContent='جارٍ إرسال الطلب...';
  try{const result=await api.submitApplication(form);e.target.reset();syncApplicantFields();$('#newRequestId').textContent=result.reference_id;openModal('successModal')}
  catch(err){showToast(/failed to fetch|network/i.test(err.message||'')?SERVER_ERROR:(err.message||'تعذر إرسال الطلب، حاول مجدداً'),'error')}
  finally{submit.disabled=false;label.textContent=original;resetTurnstile()}
});

// حقلا «الجامعة» و«السنة الدراسية» يظهران فقط للطالب الجامعي
function syncApplicantFields(){
  const f=$('#joinForm'),student=f.applicantStatus.value==='student';
  $('#studentFields').classList.toggle('hidden',!student);f.university.required=student;f.studyYear.required=student;
  if(!student){f.university.value='';f.studyYear.value=''}
}
$('#joinForm select[name="applicantStatus"]').addEventListener('change',syncApplicantFields);

// Cloudflare Turnstile (المفتاح العام فقط — السر في Cloudflare)
let turnstileWidgetId=null,turnstileState='idle';
function turnstileToken(){try{return turnstileWidgetId!==null&&window.turnstile?window.turnstile.getResponse(turnstileWidgetId)||'':''}catch{return ''}}
function resetTurnstile(){try{if(turnstileWidgetId!==null)window.turnstile?.reset(turnstileWidgetId)}catch{}}
function initTurnstile(){
  const box=$('#turnstileWidget'),siteKey=String(sarhConfig.TURNSTILE_SITE_KEY||'').trim();
  if(!box||!siteKey||!productionMode){turnstileState='unavailable';box?.classList.add('hidden');return}
  window.onSarhTurnstileLoad=()=>{try{let retried=false;turnstileWidgetId=window.turnstile.render(box,{sitekey:siteKey,action:'apply',language:'ar',theme:document.documentElement.getAttribute('data-theme')==='dark'?'dark':'light','refresh-expired':'auto',
    // عند فشل التحقق: نسجّل الرمز ونعيد المحاولة مرة واحدة بدلاً من خطأ غير معالج
    'error-callback':code=>{console.warn('Turnstile error',code);turnstileState='error';if(!retried){retried=true;setTimeout(resetTurnstile,1500)}return true},
    callback:()=>{turnstileState='ready'}});turnstileState='ready'}catch(err){console.warn('Turnstile render failed',err);turnstileState='unavailable'}};
  const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onSarhTurnstileLoad';s.async=true;s.defer=true;s.onerror=()=>{turnstileState='unavailable'};document.head.appendChild(s);
}
initTurnstile();

// Intro videos (real embeds)
let platformIntroUrl='';let previewLesson=null;
document.addEventListener('click',e=>{const el=e.target.closest('[data-video]');if(!el)return;e.preventDefault();openVideo(el.dataset.video)});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('.video-card[data-video]')){e.preventDefault();openVideo(e.target.dataset.video)}});
async function openVideo(key){
  const c=key==='academy'?null:courses.find(x=>x.id===key);const url=c?c.introVideo:platformIntroUrl;if(!url)return;
  $('#videoKicker').textContent='فيديو تعريفي';$('#captionTitle').textContent=c?c.title:'كيف تعمل أكاديمية صرح؟';$('#videoCategory').textContent=c?c.category:'جولة داخل المنصة';
  $('#videoPreview').classList.add('hidden');previewLesson=null;
  openModal('videoModal');mountVideo($('#videoFrame'),url);
  if(c?.dbId&&productionMode){try{const lesson=await api.getPreviewLesson(c.dbId);if(lesson?.video_url&&videoEmbedSource(lesson.video_url)&&$('#videoModal').classList.contains('open')){previewLesson=lesson;$('#previewTitle').textContent=lesson.title;$('#videoPreview').classList.remove('hidden')}}catch(err){console.warn('Could not load preview lesson',err)}}
}
$('#playPreview').addEventListener('click',()=>{if(!previewLesson)return;$('#videoKicker').textContent='درس مجاني';$('#captionTitle').textContent=previewLesson.title;mountVideo($('#videoFrame'),previewLesson.video_url);$('#videoPreview').classList.add('hidden')});
function stopVideo(){const f=$('#videoFrame');if(f)f.replaceChildren()}
async function loadPlatformIntro(){
  if(!productionMode)return;
  try{const s=await api.getPublicSiteSettings();platformIntroUrl=s?.intro_video_url&&videoEmbedSource(s.intro_video_url)?s.intro_video_url:'';}catch(err){console.warn('Could not load site settings',err);platformIntroUrl=''}
  $('#platformVideoBtn').classList.toggle('hidden',!platformIntroUrl);
}
loadPlatformIntro();

// Views
function showDashboard(type){
  $('#siteView').classList.add('hidden');$('#studentView').classList.toggle('hidden',type!=='student');$('#adminView').classList.toggle('hidden',type!=='admin');window.scrollTo(0,0);
  if(type==='student')renderStudent(); else renderAdmin();
}
function showSite(){
  $('#siteView').classList.remove('hidden');$('#studentView').classList.add('hidden');$('#adminView').classList.add('hidden');window.scrollTo(0,0)
}
$$('[data-logout]').forEach(b=>b.addEventListener('click',async()=>{if(productionMode)await api.signOut().catch(()=>{});currentUser=null;showSite();showToast('تم تسجيل الخروج بأمان')}));
$('#viewSite').addEventListener('click',showSite);
$$('.dash-menu').forEach(b=>b.addEventListener('click',()=>$('.dash-sidebar',b.closest('.dashboard-view')).classList.toggle('open')));

function renderStudent(){
  const user=currentUser;if(!user)return; const first=(user.name||'').split(' ')[0]||'متدرب';
  $('#studentNameTop').textContent=user.name;$('#studentFirstName').textContent=first;$('#studentInitial').textContent=first[0];
  $('#studentGreeting').textContent=`${timeGreeting()} 👋`;
  const my=(user.enrollments||[]).map(e=>{const c=e.courses||{};const progress=Math.round(Number(e.progress||0));return{title:c.title||'دورة صرح',symbol:courseSymbol(c.slug||'',c.title||''),progress,lessons:`${c.lessons_count||0} درساً`,category:c.category||'مسار هندسي'}});
  $('#myCourses').innerHTML=my.map(c=>`<article class="my-course"><div class="my-course-art ${c.symbol==='P6'?'p6':''}">${escapeHTML(c.symbol)}</div><div class="my-course-body"><small>${escapeHTML(c.category)}</small><h3>${escapeHTML(c.title)}</h3><div class="tiny-progress"><i style="width:${c.progress}%"></i></div><div class="my-course-meta"><span>${c.lessons}</span><b>${c.progress}%</b></div></div></article>`).join('')||'<p class="courses-status">لا توجد دورات مسجلة في حسابك بعد.</p>';
}
function timeGreeting(){return new Date().getHours()<12?'صباح الخير':'مساء الخير'}
function whatsappUrl(text=''){const n=String(sarhConfig.WHATSAPP_NUMBER||'').replace(/\D/g,'');return n?`https://wa.me/${n}${text?`?text=${encodeURIComponent(text)}`:''}`:''}
function downloadCsv(rows,filename){
  const csv='﻿'+rows.map(r=>r.map(v=>`"${String(v??'').replaceAll('"','""')}"`).join(',')).join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}

// Admin
function formatArabicDate(value){try{return new Intl.DateTimeFormat('ar-JO',{day:'numeric',month:'long',year:'numeric'}).format(new Date(value))}catch{return value||'—'}}
function relativeActivityTime(value){
  const mins=Math.max(0,Math.floor((Date.now()-new Date(value).getTime())/60000));
  if(mins<1)return 'الآن';if(mins<60)return `منذ ${mins} دقيقة`;const hours=Math.floor(mins/60);if(hours<24)return `منذ ${hours} ساعة`;return formatArabicDate(value);
}
async function hydrateAdminData(){
  if(!productionMode)return;
  const [requests,students,audits]=await Promise.all([api.listRequests(),api.listStudents(),api.listAudit()]);
  data.requests=requests.map(r=>({dbId:r.id,id:r.reference_id,name:r.full_name,email:r.email,phone:r.phone,specialty:r.specialty,course:r.course_title,status:r.status,username:r.generated_username,rejectionReason:r.rejection_reason,date:formatArabicDate(r.created_at),applicantStatus:r.applicant_status||'',university:r.university||'',studyYear:r.study_year||''}));
  data.users=students.map(s=>({id:s.id,name:s.full_name,email:s.contact_email,username:s.username,status:s.status}));
  const actionNames={approve_enrollment_request:'تم اعتماد حساب متدرب جديد',reject_enrollment_request:'تم رفض طلب انضمام',retention_delete_rejected_requests:'حذف طلبات مرفوضة قديمة',retention_delete_suspended_accounts:'حذف حسابات موقوفة قديمة'};
  data.activities=audits.map(a=>({icon:a.action.startsWith('approve')?'✓':'×',text:actionNames[a.action]||a.action,time:relativeActivityTime(a.created_at)}));
}
function renderAdmin(){
  const counts={pending:data.requests.filter(r=>r.status==='pending').length,approved:data.requests.filter(r=>r.status==='approved').length,rejected:data.requests.filter(r=>r.status==='rejected').length};
  if(currentUser){const name=currentUser.name||'مدير المنصة',initial=name.trim().charAt(0)||'أ';$('#adminProfileName').textContent=name;$('#adminProfileEmail').textContent=currentUser.email||currentUser.username||'';$('#adminProfileInitial').textContent=initial;$('#adminChipName').textContent=name;$('#adminChipInitial').textContent=initial;$('#adminGreeting').textContent=`${timeGreeting()}، ${name.split(' ')[0]} 👋`}
  $('#pendingBadge').textContent=counts.pending;$('#pendingCount').textContent=counts.pending;$('#totalUsers').textContent=data.users.length;
  $('#allTabCount').textContent=data.requests.length;$('#pendingTabCount').textContent=counts.pending;$('#approvedTabCount').textContent=counts.approved;$('#rejectedTabCount').textContent=counts.rejected;
  let list=data.requests.filter(r=>(requestFilter==='all'||r.status===requestFilter)&&(r.name.includes(requestSearch)||r.id.toLowerCase().includes(requestSearch.toLowerCase())||r.course.includes(requestSearch)));
  $('#requestsTable').innerHTML=list.map(r=>requestRow(r)).join('');$('#emptyRequests').classList.toggle('hidden',list.length>0);$('#tableResultText').textContent=`عرض ${list.length} من أصل ${data.requests.length} طلبات`;
  bindRequestActions();
  $('#activityList').innerHTML=data.activities.slice(0,4).map(a=>`<div class="activity-item"><span>${a.icon}</span><div><strong>${escapeHTML(a.text)}</strong><small>${a.time}</small></div></div>`).join('')||'<div class="empty-state"><p>لا توجد نشاطات مسجلة بعد.</p></div>';
}
function requestRow(r){
  const names={pending:'بانتظار المراجعة',approved:'تم القبول',rejected:'مرفوض'};const initial=r.name.trim().charAt(0);
  let actions=r.status==='pending'?`<button class="approve-btn" data-approve="${r.id}">قبول وإنشاء حساب</button><button class="reject-btn" data-reject="${r.id}">رفض</button>`:r.status==='approved'?`<button class="credentials-btn" data-creds="${r.id}">بيانات الدخول</button>`:'<span style="color:#9aa5ac">—</span>';
  const profile=[APPLICANT_LABELS[r.applicantStatus]||'—',r.university,r.studyYear?studyYearLabel(r.studyYear):''].filter(Boolean).join(' · ');
  return `<tr><td>${escapeHTML(r.id)}</td><td><div class="applicant"><span class="applicant-avatar">${escapeHTML(initial)}</span><div><strong>${escapeHTML(r.name)}</strong><small>${escapeHTML(r.email)}</small></div></div></td><td>${escapeHTML(r.specialty)}</td><td>${escapeHTML(profile)}</td><td>${escapeHTML(r.course)}</td><td>${r.date}</td><td><span class="status ${r.status}">${names[r.status]}</span></td><td><div class="action-buttons">${actions}</div></td></tr>`;
}
function bindRequestActions(){
  $$('[data-approve]').forEach(b=>b.onclick=()=>openApproval(b.dataset.approve));
  $$('[data-reject]').forEach(b=>b.onclick=()=>rejectRequest(b.dataset.reject));
  $$('[data-creds]').forEach(b=>b.onclick=()=>showCredentials(b.dataset.creds));
}
function makePassword(){
  const chars='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';const bytes=new Uint32Array(8);
  if(window.crypto?.getRandomValues)window.crypto.getRandomValues(bytes);else bytes.forEach((_,i)=>bytes[i]=Math.floor(Math.random()*chars.length));
  return 'SRH@'+[...bytes].map(n=>chars[n%chars.length]).join('');
}
function openApproval(id){
  const r=data.requests.find(x=>x.id===id);if(!r)return;const f=$('#approvalForm');const suffix=id.split('-').slice(-1)[0];f.requestId.value=id;f.newUsername.value='sarh'+suffix;f.newPassword.value=makePassword();$('#approvalUserText').textContent=`سيتم تفعيل حساب ${r.name} وإصدار بيانات الدخول التالية.`;openModal('approvalModal')
}
$('#regeneratePass').addEventListener('click',()=>$('#approvalForm').newPassword.value=makePassword());
$('#approvalForm').addEventListener('submit',async e=>{
  e.preventDefault();const fd=new FormData(e.target),id=fd.get('requestId'),username=fd.get('newUsername').trim().toLowerCase(),password=fd.get('newPassword').trim();const submit=$('button[type="submit"]',e.target);
  if(data.users.some(u=>u.username===username)){showToast('اسم المستخدم مستخدم مسبقاً، اختر اسماً آخر','error');return}
  const r=data.requests.find(x=>x.id===id);if(!r)return;
  if(!productionMode){showToast(SERVER_ERROR,'error');return}
  submit.disabled=true;const original=submit.textContent;submit.textContent='جارٍ إنشاء الحساب...';
  try{
    await api.approveRequest({requestId:r.dbId,username,password});
    const credentials=`اسم المستخدم: ${username}\nكلمة المرور: ${password}`;
    if(navigator.clipboard)await navigator.clipboard.writeText(credentials).catch(()=>{});
    await hydrateAdminData();closeModals();renderAdmin();showToast(`تم اعتماد ${r.name} ونسخ بيانات الدخول`);
  }catch(err){showToast(err.message||'تعذر إنشاء الحساب','error')}
  finally{submit.disabled=false;submit.textContent=original}
});
async function rejectRequest(id){
  const r=data.requests.find(x=>x.id===id);if(!r||!confirm(`هل تريد رفض طلب ${r.name}؟`))return;
  if(!productionMode){showToast(SERVER_ERROR,'error');return}
  try{await api.rejectRequest({requestId:r.dbId,reason:'لم يستوفِ الطلب متطلبات القبول'});await hydrateAdminData();renderAdmin();showToast('تم رفض الطلب وتسجيل الإجراء','error')}
  catch(err){showToast(err.message||'تعذر رفض الطلب','error')}
}
function showCredentials(id){
  const r=data.requests.find(x=>x.id===id);if(!r)return;
  const text=`اسم المستخدم: ${r.username}`;if(navigator.clipboard)navigator.clipboard.writeText(text).catch(()=>{});
  showToast(`اسم المستخدم ${r.username} — كلمة المرور مشفرة ولا يمكن استرجاعها`);
}
$('#requestTabs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;requestFilter=b.dataset.status;$$('#requestTabs button').forEach(x=>x.classList.toggle('active',x===b));renderAdmin()});
$('#requestSearch').addEventListener('input',e=>{requestSearch=e.target.value.trim();renderAdmin();e.target.focus()});
$('[data-scroll-requests]').addEventListener('click',()=>$('.requests-section').scrollIntoView({behavior:'smooth'}));
function requestsCsvRows(list){
  const names={pending:'بانتظار المراجعة',approved:'تم القبول',rejected:'مرفوض'};
  return [['رقم الطلب','الاسم','البريد','الهاتف','التخصص','الصفة','الجامعة','السنة الدراسية','الدورة','تاريخ الطلب','الحالة','اسم المستخدم'],...list.map(r=>[r.id,r.name,r.email,r.phone,r.specialty,APPLICANT_LABELS[r.applicantStatus]||'',r.university,r.studyYear?studyYearLabel(r.studyYear):'',r.course,r.date,names[r.status]||r.status,r.username||''])];
}
const APPLICANT_LABELS={student:'طالب جامعي',graduate:'خريج',engineer:'مهندس'};
function studyYearLabel(y){return ['','السنة الأولى','السنة الثانية','السنة الثالثة','السنة الرابعة','السنة الخامسة','السنة السادسة','سنة الامتياز / أخرى'][Number(y)]||''}
$('#exportRequests').addEventListener('click',()=>{
  const list=data.requests.filter(r=>requestFilter==='all'||r.status===requestFilter);
  if(!list.length){showToast('لا توجد طلبات للتصدير','error');return}
  downloadCsv(requestsCsvRows(list),`sarh-requests-${new Date().toISOString().slice(0,10)}.csv`);
});

// Course management
$$('[data-open-course-modal]').forEach(button=>button.addEventListener('click',()=>{
  $('#courseForm').reset();$('#courseFormError').textContent='';openModal('courseModal');
}));
function normalizeSlug(value=''){
  return value.trim().toLowerCase().replace(/[^a-z0-9-]+/g,'-').replace(/^-+|-+$/g,'').replace(/-{2,}/g,'-');
}
$('#courseForm').addEventListener('submit',async e=>{
  e.preventDefault();const form=e.target,fd=new FormData(form),submit=$('button[type="submit"]',form),error=$('#courseFormError');error.textContent='';
  const title=fd.get('title').trim();const slug=normalizeSlug(fd.get('slug'))||`sarh-course-${Date.now().toString().slice(-7)}`;
  const payload={title,slug,category:fd.get('category').trim(),level:fd.get('level'),duration_hours:Number(fd.get('duration')||0),lessons_count:Number(fd.get('lessons')||0),description:fd.get('description').trim(),intro_video_url:fd.get('introVideo').trim()||null,published:fd.get('published')==='on'};
  const introDuration=(fd.get('introDuration')||'').trim();if(introDuration)payload.intro_video_duration=introDuration;
  if(payload.intro_video_url&&!videoEmbedSource(payload.intro_video_url)){error.textContent='رابط الفيديو التعريفي غير مدعوم. استخدم رابط YouTube أو Vimeo أو ملف Google Drive.';return}
  submit.disabled=true;const original=submit.textContent;submit.textContent='جارٍ حفظ الدورة...';
  try{
    if(!productionMode)throw new Error(SERVER_ERROR);
    await api.createCourse(payload);await syncPublishedCourses();
    closeModals();form.reset();showToast(payload.published?'تم حفظ الدورة ونشرها بنجاح':'تم حفظ الدورة كمسودة بنجاح');
  }catch(err){error.textContent=err.message?.includes('duplicate')?'الرابط المختصر مستخدم مسبقاً، اختر رابطاً آخر.':(err.message||'تعذر حفظ الدورة. تحقق من البيانات والصلاحيات.')}
  finally{submit.disabled=false;submit.textContent=original}
});

// Theme preference
function applyTheme(theme){
  document.documentElement.setAttribute('data-theme',theme);
  localStorage.setItem('sarhTheme',theme);
  $$('[data-theme-toggle]').forEach(btn=>{
    const dark=theme==='dark';
    btn.setAttribute('aria-label',dark?'تفعيل الوضع الفاتح':'تفعيل الوضع المظلم');
    btn.setAttribute('title',dark?'الوضع الفاتح':'الوضع المظلم');
  });
}
const storedTheme=localStorage.getItem('sarhTheme');
const preferredTheme=storedTheme||(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
applyTheme(preferredTheme);
$$('[data-theme-toggle]').forEach(btn=>btn.addEventListener('click',()=>{
  const next=document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark';
  applyTheme(next);
  showToast(next==='dark'?'تم تفعيل الوضع المظلم':'تم تفعيل الوضع الفاتح');
}));

// Initial conveniences
setLoginRole('student');
async function restoreProductionSession(){
  if(!productionMode||!api.getStoredSession())return;
  try{
    const {profile}=await api.restore();
    if(profile.status!=='active')throw new Error('inactive');
    await startSession(profile);
    showDashboard(profile.role);
  }catch{await api.signOut().catch(()=>{});currentUser=null}
}
restoreProductionSession();
