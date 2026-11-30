/* أكاديمية صرح — الصفحات الإنتاجية: الإدارة، الدروس، المشغل، التقارير والإعدادات */
(()=>{
  const state={adminCourses:[],lessons:[],enrollments:[],sessions:[],certificates:[],settings:null,progress:[],activeCourse:null,activeLesson:null,migrationReady:true};
  const adminMain=document.querySelector('.admin-main'),studentMain=document.querySelector('.student-main');
  if(!adminMain||!studentMain)return;
  [...adminMain.children].forEach(el=>el.classList.add('v2-admin-overview'));
  [...studentMain.children].forEach(el=>el.classList.add('v2-student-overview'));

  adminMain.insertAdjacentHTML('beforeend',`
    <section class="v2-panel hidden" id="adminStudentsPanel"><div class="v2-page-head"><div><span>إدارة الحسابات</span><h1>المتدربون</h1><p>إدارة حسابات المتدربين وحالات الوصول إلى المنصة.</p></div><button class="btn btn-primary" data-open-student-modal>＋ إضافة متدرب</button></div><div class="v2-card"><div class="v2-table-tools"><input id="studentSearchV2" placeholder="ابحث بالاسم أو اسم المستخدم..."/><span id="studentsCountV2">0 متدرب</span></div><div class="table-wrap"><table><thead><tr><th>المتدرب</th><th>اسم المستخدم</th><th>البريد</th><th>الحالة</th><th>الإجراء</th></tr></thead><tbody id="studentsRowsV2"></tbody></table></div></div></section>
    <section class="v2-panel hidden" id="adminCoursesPanel"><div class="v2-page-head"><div><span>المحتوى التدريبي</span><h1>إدارة الدورات</h1><p>أنشئ الدورات والدروس وحدد ما يظهر للمتدربين.</p></div><button class="btn btn-primary" data-open-course-modal>＋ إضافة دورة</button></div><div class="v2-course-admin-grid" id="adminCoursesGridV2"></div></section>
    <section class="v2-panel hidden" id="adminReportsPanel"><div class="v2-page-head"><div><span>بيانات حقيقية</span><h1>التقارير والتحليلات</h1><p>ملخص مباشر للطلبات والتسجيلات ونسب الإنجاز.</p></div><button class="btn btn-soft" id="exportReportV2">⇩ تصدير CSV</button></div><div id="reportsContentV2"></div></section>
    <section class="v2-panel hidden" id="adminSettingsPanel"><div class="v2-page-head"><div><span>إعدادات المنصة</span><h1>الإعدادات والجلسات</h1><p>حدّث بيانات الأكاديمية وأضف الجلسات المباشرة.</p></div></div><div class="v2-settings-grid"><form class="v2-card v2-form" id="academySettingsForm"><h3>بيانات الأكاديمية</h3><label>اسم الأكاديمية<input name="academyName" required/></label><label>بريد الدعم<input name="supportEmail" type="email"/></label><label>هاتف الدعم<input name="supportPhone"/></label><label>رابط فيديو «كيف تعمل المنصة»<input name="introVideoUrl" type="url" dir="ltr" placeholder="YouTube / Vimeo / Google Drive"/></label><label class="v2-check"><input name="allowRequests" type="checkbox"/><span>السماح باستقبال طلبات الانضمام</span></label><button class="btn btn-primary" type="submit">حفظ الإعدادات</button></form><div class="v2-card"><div class="v2-card-head"><h3>الجلسات المباشرة</h3><button class="btn btn-soft" id="toggleSessionFormV2">＋ جلسة جديدة</button></div><form class="v2-inline-form hidden" id="sessionFormV2"><input name="title" placeholder="عنوان الجلسة" required/><input name="instructor" placeholder="اسم المدرب" required/><select name="courseId"><option value="">جلسة عامة</option></select><input name="startsAt" type="datetime-local" required/><input name="duration" type="number" min="15" value="60" placeholder="المدة"/><input name="meetingUrl" type="url" placeholder="رابط الاجتماع"/><button class="btn btn-primary" type="submit">حفظ الجلسة</button></form><div id="adminSessionsListV2" class="v2-list"></div></div></div><div class="v2-card v2-retention" id="retentionCardV2"><div class="v2-card-head"><div><h3>الاحتفاظ بالبيانات</h3><small>وفق سياسة الخصوصية: تُحذف البيانات بعد 12 شهراً</small></div><button class="btn btn-soft" id="retentionRefreshV2" type="button">↻ تحديث</button></div><div id="retentionBodyV2"><p class="v2-muted">افتح هذه الصفحة لعرض ما يستحق الحذف.</p></div></div></section>`);

  studentMain.insertAdjacentHTML('beforeend',`
    <section class="v2-panel hidden" id="studentCoursesPanel"><div class="v2-page-head"><div><span>مساراتك التدريبية</span><h1>دوراتي</h1><p>افتح الدورة وتابع الدروس المحفوظة في حسابك.</p></div></div><div id="studentCourseCardsV2" class="v2-course-admin-grid"></div><div id="coursePlayerV2" class="hidden"></div></section>
    <section class="v2-panel hidden" id="studentCertificatesPanel"><div class="v2-page-head"><div><span>إنجازات موثقة</span><h1>شهاداتي</h1><p>تصدر الشهادة تلقائياً بعد إكمال جميع دروس الدورة.</p></div></div><div id="certificatesGridV2" class="v2-certificate-grid"></div></section>
    <section class="v2-panel hidden" id="studentSessionsPanel"><div class="v2-page-head"><div><span>التدريب المباشر</span><h1>جدول الجلسات</h1><p>الجلسات المباشرة القادمة لجميع دوراتك.</p></div></div><div id="studentSessionsListV2" class="v2-session-grid"></div></section>
    <section class="v2-panel hidden" id="studentSettingsPanel"><div class="v2-page-head"><div><span>حسابك</span><h1>الإعدادات</h1><p>حدّث بياناتك وكلمة المرور بأمان.</p></div></div><div class="v2-settings-grid"><form class="v2-card v2-form" id="profileFormV2"><h3>البيانات الشخصية</h3><label>الاسم الكامل<input name="fullName" required/></label><label>رقم الهاتف<input name="phone"/></label><label>اسم المستخدم<input name="username" disabled/></label><button class="btn btn-primary" type="submit">حفظ البيانات</button></form><form class="v2-card v2-form" id="passwordFormV2"><h3>تغيير كلمة المرور</h3><label>كلمة المرور الجديدة<input name="password" type="password" minlength="8" required/></label><label>تأكيد كلمة المرور<input name="confirmPassword" type="password" minlength="8" required/></label><button class="btn btn-primary" type="submit">تحديث كلمة المرور</button></form></div></section>`);

  document.body.insertAdjacentHTML('beforeend',`
    <div class="modal" id="studentCreateModal" aria-hidden="true"><div class="modal-backdrop" data-v2-close></div><div class="modal-panel v2-modal"><button class="modal-close" data-v2-close>×</button><div class="course-modal-heading"><span class="course-modal-icon">♙</span><div><h3>إضافة متدرب يدوياً</h3><p>سيتم إنشاء حساب دخول وتسجيله في الدورة المختارة.</p></div></div><form class="v2-form" id="studentCreateForm"><div class="course-form-grid"><label>الاسم الكامل<input name="fullName" required/></label><label>البريد للتواصل<input name="email" type="email"/></label><label>رقم الهاتف<input name="phone"/></label><label>الدورة<select name="courseId"><option value="">دون دورة</option></select></label><label>اسم المستخدم<input name="username" dir="ltr" pattern="[a-zA-Z0-9._-]{4,32}" required/></label><label>كلمة المرور<input name="password" dir="ltr" minlength="8" required/></label></div><p class="course-form-error"></p><div class="approval-actions"><button type="button" class="btn btn-soft" data-v2-close>إلغاء</button><button type="submit" class="btn btn-primary">إنشاء الحساب</button></div></form></div></div>
    <div class="modal" id="lessonManagerModal" aria-hidden="true"><div class="modal-backdrop" data-v2-close></div><div class="modal-panel v2-modal v2-lesson-modal"><button class="modal-close" data-v2-close>×</button><div class="v2-card-head"><div><small>إدارة المحتوى</small><h3 id="lessonCourseTitleV2">دروس الدورة</h3></div><button class="btn btn-soft" id="newLessonV2">＋ درس جديد</button></div><form class="v2-inline-form hidden" id="lessonFormV2"><input type="hidden" name="lessonId"/><input type="hidden" name="courseId"/><input name="title" placeholder="عنوان الدرس" required/><input name="position" type="number" min="1" placeholder="الترتيب" required/><input name="duration" type="number" min="0" placeholder="الدقائق"/><div class="v2-video-url-field"><input name="videoUrl" type="url" placeholder="رابط Google Drive أو YouTube أو Vimeo أو MP4"/><small>Google Drive: اجعل صلاحية الملف «أي شخص لديه الرابط»، ثم الصق رابط المشاركة فقط.</small></div><label class="v2-check"><input name="published" type="checkbox" checked/><span>منشور</span></label><label class="v2-check"><input name="preview" type="checkbox"/><span>معاينة مجانية</span></label><button class="btn btn-primary" type="submit">حفظ الدرس</button></form><div id="lessonListV2" class="v2-list"></div></div></div>`);

  function openV2Modal(id){const m=document.getElementById(id);m.classList.add('open');m.setAttribute('aria-hidden','false');document.body.classList.add('modal-open')}
  function closeV2Modals(){document.querySelectorAll('#studentCreateModal,#lessonManagerModal').forEach(m=>m.classList.remove('open'));document.body.classList.remove('modal-open')}
  document.querySelectorAll('[data-v2-close]').forEach(b=>b.addEventListener('click',closeV2Modals));
  document.querySelector('#adminCoursesPanel [data-open-course-modal]')?.addEventListener('click',()=>{document.getElementById('courseForm').reset();document.getElementById('courseFormError').textContent='';openModal('courseModal')});
  document.getElementById('courseForm')?.addEventListener('submit',()=>setTimeout(()=>loadAdminV2(),1200));
  document.addEventListener('click',e=>{if(e.target.closest('[data-open-student-modal]')){fillCourseOptions();document.getElementById('studentCreateForm').reset();openV2Modal('studentCreateModal')}});

  const originalShowDashboard=showDashboard;
  showDashboard=function(type){originalShowDashboard(type);if(type==='admin')setTimeout(()=>loadAdminV2(),0);else setTimeout(()=>loadStudentV2(),0)};
  const originalRenderAdmin=renderAdmin;
  renderAdmin=function(){originalRenderAdmin();updateOverviewStats()};

  function setAdminView(view){
    document.querySelectorAll('[data-admin-view]').forEach(b=>b.classList.toggle('active',b.dataset.adminView===view));
    document.querySelectorAll('.v2-panel',adminMain).forEach(p=>p.classList.add('hidden'));
    document.querySelectorAll('.v2-admin-overview').forEach(el=>el.classList.toggle('hidden',view!=='overview'&&!(view==='requests'&&el.classList.contains('requests-section'))));
    if(view==='students')document.getElementById('adminStudentsPanel').classList.remove('hidden');
    if(view==='courses')document.getElementById('adminCoursesPanel').classList.remove('hidden');
    if(view==='reports')document.getElementById('adminReportsPanel').classList.remove('hidden');
    if(view==='settings'){document.getElementById('adminSettingsPanel').classList.remove('hidden');loadRetention()}
    const names={overview:'نظرة عامة',requests:'طلبات الانضمام',students:'المتدربون',courses:'إدارة الدورات',reports:'التقارير',settings:'الإعدادات'};
    const crumb=document.querySelector('#adminView .breadcrumb');if(crumb)crumb.textContent=`الرئيسية / ${names[view]}`;
    document.querySelector('#adminView .dash-sidebar')?.classList.remove('open');
  }
  document.querySelectorAll('[data-admin-view]').forEach(b=>b.addEventListener('click',()=>setAdminView(b.dataset.adminView)));
  document.querySelector('[data-scroll-requests]')?.addEventListener('click',()=>setAdminView('requests'));

  function setStudentView(view){
    document.querySelectorAll('[data-student-view]').forEach(b=>b.classList.toggle('active',b.dataset.studentView===view));
    document.querySelectorAll('.v2-panel',studentMain).forEach(p=>p.classList.add('hidden'));
    document.querySelectorAll('.v2-student-overview').forEach(el=>el.classList.toggle('hidden',view!=='overview'));
    const map={courses:'studentCoursesPanel',certificates:'studentCertificatesPanel',sessions:'studentSessionsPanel',settings:'studentSettingsPanel'};
    if(map[view])document.getElementById(map[view]).classList.remove('hidden');
    document.querySelector('#studentView .dash-sidebar')?.classList.remove('open');
  }
  document.querySelectorAll('[data-student-view]').forEach(b=>b.addEventListener('click',()=>setStudentView(b.dataset.studentView)));
  document.getElementById('continueLearning')?.addEventListener('click',async()=>{const t=state.continueTarget;setStudentView('courses');if(t?.courseId)await openStudentCourse(t.courseId,t.lessonId)});
  document.getElementById('nsCalendar')?.addEventListener('click',()=>{if(state.nextSession)downloadIcs(state.nextSession)});

  async function loadAdminV2(){
    if(!productionMode)return;
    const calls=await Promise.allSettled([api.listAdminCourses(),api.listAllLessons(),api.listAdminEnrollments(),api.listSessions(),api.listCertificates(),api.getSettings()]);
    state.adminCourses=calls[0].status==='fulfilled'?calls[0].value:[];state.lessons=calls[1].status==='fulfilled'?calls[1].value:[];state.enrollments=calls[2].status==='fulfilled'?calls[2].value:[];state.sessions=calls[3].status==='fulfilled'?calls[3].value:[];state.certificates=calls[4].status==='fulfilled'?calls[4].value:[];state.settings=calls[5].status==='fulfilled'?calls[5].value:null;
    state.migrationReady=calls[3].status==='fulfilled';
    renderAdminV2();
  }
  function renderAdminV2(){renderStudents();renderAdminCourses();renderReports();renderSettings();updateOverviewStats();fillCourseOptions()}
  function updateOverviewStats(){
    const active=state.adminCourses.filter(c=>c.published).length,avg=state.enrollments.length?Math.round(state.enrollments.reduce((s,e)=>s+Number(e.progress||0),0)/state.enrollments.length):0;
    const ac=document.getElementById('activeCoursesCount'),cr=document.getElementById('completionRate'),lt=document.getElementById('lessonsStatText');if(ac)ac.textContent=active;if(cr)cr.textContent=avg+'%';if(lt)lt.textContent=`${state.lessons.filter(l=>l.published).length} درس منشور`;
    const date=document.getElementById('todayDate');if(date)date.textContent=new Intl.DateTimeFormat('ar-JO',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date());
  }
  function renderStudents(filter=''){
    const list=(data.users||[]).filter(s=>(s.name+' '+s.username+' '+(s.email||'')).toLowerCase().includes(filter.toLowerCase()));
    document.getElementById('studentsCountV2').textContent=`${list.length} متدرب`;
    document.getElementById('studentsRowsV2').innerHTML=list.map(s=>`<tr><td><div class="applicant"><span class="applicant-avatar">${escapeHTML(s.name?.[0]||'م')}</span><div><strong>${escapeHTML(s.name)}</strong><small>${escapeHTML(s.email||'—')}</small></div></div></td><td dir="ltr">${escapeHTML(s.username||'—')}</td><td>${escapeHTML(s.email||'—')}</td><td><span class="status ${s.status==='active'?'approved':'rejected'}">${s.status==='active'?'نشط':'موقوف'}</span></td><td><button class="v2-action" data-student-status="${s.id}" data-next-status="${s.status==='active'?'suspended':'active'}">${s.status==='active'?'إيقاف':'تفعيل'}</button></td></tr>`).join('')||'<tr><td colspan="5">لا يوجد متدربون.</td></tr>';
  }
  document.getElementById('studentSearchV2').addEventListener('input',e=>renderStudents(e.target.value));
  function renderAdminCourses(){
    document.getElementById('adminCoursesGridV2').innerHTML=state.adminCourses.map(c=>{const count=state.lessons.filter(l=>l.course_id===c.id).length;return`<article class="v2-admin-course"><div class="v2-course-top"><span>${courseSymbol(c.slug,c.title)}</span><i class="status ${c.published?'approved':'pending'}">${c.published?'منشورة':'مسودة'}</i></div><small>${escapeHTML(c.category||'دورة هندسية')}</small><h3>${escapeHTML(c.title)}</h3><p>${escapeHTML(c.description||'لا يوجد وصف.')}</p><div class="v2-course-meta"><span>${count} درس</span><span>${c.duration_hours||0} ساعة</span><span>${c.level||'—'}</span></div><div class="v2-actions"><button data-manage-lessons="${c.id}">إدارة الدروس</button><button data-edit-course="${c.id}">تعديل</button><button data-toggle-course="${c.id}">${c.published?'إخفاء':'نشر'}</button><button class="danger" data-delete-course="${c.id}">حذف</button></div></article>`}).join('')||emptyBlock('لا توجد دورات','استخدم زر إضافة دورة لإنشاء أول دورة.');
  }
  function renderReports(){
    const requests=data.requests||[],approved=requests.filter(r=>r.status==='approved').length,rate=requests.length?Math.round(approved/requests.length*100):0,avg=state.enrollments.length?Math.round(state.enrollments.reduce((s,e)=>s+Number(e.progress||0),0)/state.enrollments.length):0;
    const bars=state.adminCourses.map(c=>{const es=state.enrollments.filter(e=>e.course_id===c.id),p=es.length?Math.round(es.reduce((s,e)=>s+Number(e.progress||0),0)/es.length):0;return`<div class="v2-report-row"><div><strong>${escapeHTML(c.title)}</strong><small>${es.length} متدرب</small></div><div><i style="width:${p}%"></i></div><b>${p}%</b></div>`}).join();
    document.getElementById('reportsContentV2').innerHTML=`<div class="v2-report-stats"><div><span>طلبات الانضمام</span><strong>${requests.length}</strong></div><div><span>نسبة القبول</span><strong>${rate}%</strong></div><div><span>التسجيلات النشطة</span><strong>${state.enrollments.length}</strong></div><div><span>متوسط الإنجاز</span><strong>${avg}%</strong></div><div><span>الشهادات</span><strong>${state.certificates.length}</strong></div></div><div class="v2-card"><h3>التقدم حسب الدورة</h3>${bars||'<p>لا توجد تسجيلات بعد.</p>'}</div>`;
  }
  function renderSettings(){
    const v=state.settings?.value||{};const f=document.getElementById('academySettingsForm');f.academyName.value=v.academy_name||'أكاديمية صرح';f.supportEmail.value=v.support_email||(window.SARH_CONFIG?.SUPPORT_EMAIL||'');f.supportPhone.value=v.support_phone||'';f.introVideoUrl.value=v.intro_video_url||'';f.allowRequests.checked=v.allow_requests!==false;
    const sf=document.querySelector('#sessionFormV2 select[name="courseId"]');sf.innerHTML='<option value="">جلسة عامة</option>'+state.adminCourses.map(c=>`<option value="${c.id}">${escapeHTML(c.title)}</option>`).join('');
    document.getElementById('adminSessionsListV2').innerHTML=state.migrationReady?(state.sessions.map(s=>sessionRow(s,true)).join('')||'<p class="v2-muted">لا توجد جلسات مجدولة.</p>'):`<div class="v2-migration">شغّل ملف <b>supabase/production_v2.sql</b> لتفعيل الجلسات والإعدادات.</div>`;
  }
  function fillCourseOptions(){document.querySelectorAll('#studentCreateForm select[name="courseId"]').forEach(s=>s.innerHTML='<option value="">دون دورة</option>'+state.adminCourses.map(c=>`<option value="${c.id}">${escapeHTML(c.title)}</option>`).join(''))}
  function emptyBlock(title,text){return`<div class="v2-empty"><span>◇</span><h3>${title}</h3><p>${text}</p></div>`}
  function sessionRow(s,admin=false){const d=new Date(s.starts_at);return`<article class="v2-session"><div class="v2-session-date"><strong>${d.getDate()}</strong><span>${new Intl.DateTimeFormat('ar-JO',{month:'short'}).format(d)}</span></div><div><small>${s.courses?.title||'جلسة عامة'}</small><h3>${escapeHTML(s.title)}</h3><p>${escapeHTML(s.instructor)} · ${new Intl.DateTimeFormat('ar-JO',{hour:'numeric',minute:'2-digit'}).format(d)} · ${s.duration_minutes} دقيقة</p></div>${admin?`<button class="danger" data-delete-session="${s.id}">حذف</button>`:(s.meeting_url?`<a href="${escapeHTML(s.meeting_url)}" target="_blank" rel="noopener">انضمام</a>`:'')}</article>`}

  document.addEventListener('click',async e=>{
    const status=e.target.closest('[data-student-status]');if(status){try{await api.updateStudentStatus(status.dataset.studentStatus,status.dataset.nextStatus);await hydrateAdminData();renderStudents();showToast('تم تحديث حالة المتدرب')}catch(err){showToast(err.message,'error')}}
    const manage=e.target.closest('[data-manage-lessons]');if(manage)openLessonManager(manage.dataset.manageLessons);
    const edit=e.target.closest('[data-edit-course]');if(edit)editCourse(edit.dataset.editCourse);
    const toggle=e.target.closest('[data-toggle-course]');if(toggle){const c=state.adminCourses.find(x=>x.id===toggle.dataset.toggleCourse);try{await api.updateCourse(c.id,{published:!c.published});await loadAdminV2();await syncPublishedCourses();showToast('تم تحديث حالة النشر')}catch(err){showToast(err.message,'error')}}
    const del=e.target.closest('[data-delete-course]');if(del&&confirm('حذف الدورة ودروسها وتسجيلاتها نهائياً؟')){try{await api.deleteCourse(del.dataset.deleteCourse);await loadAdminV2();await syncPublishedCourses();showToast('تم حذف الدورة','error')}catch(err){showToast(err.message,'error')}}
    const lessonEdit=e.target.closest('[data-edit-lesson]');if(lessonEdit)fillLessonForm(lessonEdit.dataset.editLesson);
    const lessonDelete=e.target.closest('[data-delete-lesson]');if(lessonDelete&&confirm('حذف هذا الدرس؟')){try{await api.deleteLesson(lessonDelete.dataset.deleteLesson);await refreshLessons(state.activeCourse.id);showToast('تم حذف الدرس')}catch(err){showToast(err.message,'error')}}
    const sessionDelete=e.target.closest('[data-delete-session]');if(sessionDelete&&confirm('حذف الجلسة؟')){await api.deleteSession(sessionDelete.dataset.deleteSession);await loadAdminV2();showToast('تم حذف الجلسة')}
    const openCourse=e.target.closest('[data-open-student-course]');if(openCourse)openStudentCourse(openCourse.dataset.openStudentCourse);
    const chooseLesson=e.target.closest('[data-play-lesson]');if(chooseLesson)selectLesson(chooseLesson.dataset.playLesson);
  });

  async function editCourse(id){
    const c=state.adminCourses.find(x=>x.id===id);const title=prompt('اسم الدورة',c.title);if(!title)return;const description=prompt('وصف الدورة',c.description||'');if(description===null)return;
    try{await api.updateCourse(id,{title:title.trim(),description:description.trim()});await loadAdminV2();await syncPublishedCourses();showToast('تم تعديل الدورة')}catch(err){showToast(err.message,'error')}
  }
  async function openLessonManager(courseId){state.activeCourse=state.adminCourses.find(c=>c.id===courseId);document.getElementById('lessonCourseTitleV2').textContent=state.activeCourse.title;document.querySelector('#lessonFormV2 [name="courseId"]').value=courseId;document.getElementById('lessonFormV2').classList.add('hidden');openV2Modal('lessonManagerModal');await refreshLessons(courseId)}
  async function refreshLessons(courseId){state.lessons=await api.listAllLessons();renderAdminCourses();const list=state.lessons.filter(l=>l.course_id===courseId);document.getElementById('lessonListV2').innerHTML=list.map(l=>`<article class="v2-list-item"><span>${l.position}</span><div><strong>${escapeHTML(l.title)}</strong><small>${l.duration_minutes||0} دقيقة · ${l.published?'منشور':'مسودة'} · ${videoSource(l.video_url)}</small></div><button data-edit-lesson="${l.id}">تعديل</button><button class="danger" data-delete-lesson="${l.id}">حذف</button></article>`).join('')||'<p class="v2-muted">لم تُضف دروس بعد.</p>';updateOverviewStats()}
  document.getElementById('newLessonV2').addEventListener('click',()=>{const f=document.getElementById('lessonFormV2');f.reset();f.lessonId.value='';f.courseId.value=state.activeCourse.id;f.position.value=state.lessons.filter(l=>l.course_id===state.activeCourse.id).length+1;f.classList.remove('hidden')});
  function fillLessonForm(id){const l=state.lessons.find(x=>x.id===id),f=document.getElementById('lessonFormV2');f.lessonId.value=l.id;f.courseId.value=l.course_id;f.title.value=l.title;f.position.value=l.position;f.duration.value=l.duration_minutes||0;f.videoUrl.value=l.video_url||'';f.published.checked=l.published;f.preview.checked=l.is_preview;f.classList.remove('hidden')}
  function googleDriveFileId(url=''){
    if(!/drive\.google\.com|docs\.google\.com/i.test(url))return null;
    const patterns=[/\/file\/d\/([a-zA-Z0-9_-]+)/,/[/&?]id=([a-zA-Z0-9_-]+)/,/\/d\/([a-zA-Z0-9_-]+)/];
    for(const pattern of patterns){const match=url.match(pattern);if(match)return match[1]}
    return null;
  }
  function videoSource(url=''){if(!url)return'بدون فيديو';if(googleDriveFileId(url))return'Google Drive';if(/youtu\.be|youtube\.com/i.test(url))return'YouTube';if(/vimeo\.com/i.test(url))return'Vimeo';return'MP4 / رابط مباشر'}
  document.getElementById('lessonFormV2').addEventListener('submit',async e=>{
    e.preventDefault();const f=e.target,fd=new FormData(f),videoUrl=fd.get('videoUrl').trim();
    if(/drive\.google\.com|docs\.google\.com/i.test(videoUrl)&&!googleDriveFileId(videoUrl))return showToast('رابط Drive غير صالح. استخدم رابط ملف الفيديو وليس رابط مجلد.','error');
    const payload={course_id:fd.get('courseId'),title:fd.get('title').trim(),position:Number(fd.get('position')),duration_minutes:Number(fd.get('duration')||0),video_url:videoUrl||null,published:fd.get('published')==='on',is_preview:fd.get('preview')==='on'};
    try{fd.get('lessonId')?await api.updateLesson(fd.get('lessonId'),payload):await api.createLesson(payload);f.classList.add('hidden');await refreshLessons(payload.course_id);showToast(googleDriveFileId(videoUrl)?'تم حفظ الدرس وربط فيديو Google Drive':'تم حفظ الدرس')}catch(err){showToast(err.message,'error')}
  });

  document.getElementById('studentCreateForm').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,fd=new FormData(f),button=f.querySelector('[type="submit"]'),error=f.querySelector('.course-form-error');error.textContent='';button.disabled=true;try{const body={fullName:fd.get('fullName'),email:fd.get('email'),phone:fd.get('phone'),courseId:fd.get('courseId')||null,username:fd.get('username'),password:fd.get('password')};await api.createStudent(body);navigator.clipboard?.writeText(`اسم المستخدم: ${body.username}\nكلمة المرور: ${body.password}`).catch(()=>{});await hydrateAdminData();closeV2Modals();renderStudents();showToast('تم إنشاء الحساب ونسخ بيانات الدخول')}catch(err){error.textContent=err.message}finally{button.disabled=false}});
  document.getElementById('academySettingsForm').addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(e.target);const introVideoUrl=(fd.get('introVideoUrl')||'').trim();if(introVideoUrl&&!videoEmbedSource(introVideoUrl))return showToast('رابط الفيديو غير مدعوم. استخدم YouTube أو Vimeo أو Google Drive.','error');try{state.settings=await api.updateSettings({...(state.settings?.value||{}),academy_name:fd.get('academyName'),support_email:fd.get('supportEmail'),support_phone:fd.get('supportPhone'),intro_video_url:introVideoUrl,allow_requests:fd.get('allowRequests')==='on'});await loadPlatformIntro();showToast('تم حفظ إعدادات الأكاديمية')}catch(err){showToast(err.message,'error')}});
  // الاحتفاظ بالبيانات: معاينة ثم حذف بتأكيد صريح
  async function loadRetention(){
    const body=document.getElementById('retentionBodyV2');if(!body||!productionMode)return;
    body.innerHTML='<p class="v2-muted">جارٍ الفحص…</p>';
    try{
      const d=await api.getRetention();state.retention=d;
      const fmt=v=>v?formatArabicDate(v):'—';
      const reqList=d.requests.slice(0,5).map(r=>`<li>${escapeHTML(r.reference_id)} · ${escapeHTML(r.full_name)} · رُفض ${fmt(r.reviewed_at||r.created_at)}</li>`).join('');
      const accList=d.accounts.slice(0,5).map(a=>`<li dir="auto">${escapeHTML(a.full_name)} (${escapeHTML(a.username)}) · موقوف منذ ${fmt(a.status_changed_at)}</li>`).join('');
      body.innerHTML=`<p class="v2-muted">يشمل الحذف ما سبق ${fmt(d.cutoff)}. الحذف نهائي ولا يمكن التراجع عنه.</p>
        <div class="v2-retention-row"><div><strong>طلبات انضمام مرفوضة</strong><span>${d.requests.length} طلب</span>${reqList?`<ul>${reqList}${d.requests.length>5?'<li>…</li>':''}</ul>`:''}</div><button class="btn btn-soft danger" type="button" data-retention="requests" ${d.requests.length?'':'disabled'}>حذف ${d.requests.length||''}</button></div>
        <div class="v2-retention-row"><div><strong>حسابات متدربين موقوفة</strong><span>${d.accounts.length} حساب، مع تسجيلاتها وتقدمها وشهاداتها</span>${accList?`<ul>${accList}${d.accounts.length>5?'<li>…</li>':''}</ul>`:''}</div><button class="btn btn-soft danger" type="button" data-retention="accounts" ${d.accounts.length?'':'disabled'}>حذف ${d.accounts.length||''}</button></div>`;
    }catch(err){body.innerHTML=`<p class="v2-muted">${escapeHTML(err.message||'تعذر تحميل بيانات الاحتفاظ')}</p>`}
  }
  document.getElementById('retentionRefreshV2').addEventListener('click',loadRetention);
  document.getElementById('retentionBodyV2').addEventListener('click',async e=>{
    const b=e.target.closest('[data-retention]');if(!b||b.disabled)return;const target=b.dataset.retention;
    const n=target==='requests'?state.retention?.requests.length:state.retention?.accounts.length;
    const what=target==='requests'?`${n} طلب انضمام مرفوض`:`${n} حساب متدرب موقوف مع كل تسجيلاته وتقدمه وشهاداته`;
    if(!n||!confirm(`سيتم حذف ${what} نهائياً، ولا يمكن التراجع. هل تريد المتابعة؟`))return;
    b.disabled=true;
    try{const r=await api.runRetention(target);showToast(r.failed?.length?`حُذف ${r.deleted}، وتعذر حذف ${r.failed.length}`:`تم حذف ${r.deleted} نهائياً`,r.failed?.length?'error':'success');await hydrateAdminData();renderAdmin()}
    catch(err){showToast(err.message,'error')}
    finally{loadRetention()}
  });
  document.getElementById('toggleSessionFormV2').addEventListener('click',()=>document.getElementById('sessionFormV2').classList.toggle('hidden'));
  document.getElementById('sessionFormV2').addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(e.target);try{await api.createSession({title:fd.get('title'),instructor:fd.get('instructor'),course_id:fd.get('courseId')||null,starts_at:new Date(fd.get('startsAt')).toISOString(),duration_minutes:Number(fd.get('duration')||60),meeting_url:fd.get('meetingUrl')||null,published:true});e.target.reset();e.target.classList.add('hidden');await loadAdminV2();showToast('تمت إضافة الجلسة')}catch(err){showToast(err.message,'error')}});
  document.getElementById('exportReportV2').addEventListener('click',()=>{downloadCsv([['المتدرب','اسم المستخدم','الدورة','التقدم'],...state.enrollments.map(e=>[e.profiles?.full_name||'',e.profiles?.username||'',e.courses?.title||'',e.progress+'%'])],'sarh-report.csv')});

  async function loadStudentV2(){
    if(!productionMode||!currentUser)return;
    const firstCourseId=(currentUser.enrollments||[])[0]?.courses?.id;
    const calls=await Promise.allSettled([api.listCertificates(),api.listSessions(),api.getMyProgress(),firstCourseId?api.listCourseLessons(firstCourseId):Promise.resolve([])]);
    state.certificates=calls[0].status==='fulfilled'?calls[0].value:[];state.sessions=calls[1].status==='fulfilled'?calls[1].value:[];state.progress=calls[2].status==='fulfilled'?calls[2].value:[];state.continueLessons=calls[3].status==='fulfilled'?calls[3].value:[];
    renderStudentV2();
  }
  // بطاقة «تابع من حيث توقفت» تُبنى من أول تسجيل فعلي للطالب
  function renderContinueCard(){
    const card=document.getElementById('continueCard'),empty=document.getElementById('continueEmpty');if(!card||!empty)return;
    const e=(currentUser.enrollments||[])[0];
    if(!e?.courses){
      card.classList.add('hidden');empty.classList.remove('hidden');state.continueTarget=null;
      const wa=document.getElementById('continueWhatsapp'),url=whatsappUrl('مرحباً، أرغب في التسجيل في إحدى دورات أكاديمية صرح');wa.classList.toggle('hidden',!url);if(url)wa.href=url;return;
    }
    empty.classList.add('hidden');card.classList.remove('hidden');
    const c=e.courses,progress=Math.round(Number(e.progress||0));
    const lessons=(state.continueLessons||[]).filter(l=>l.published).sort((a,b)=>a.position-b.position);
    const doneIds=new Set((state.progress||[]).filter(p=>p.completed).map(p=>p.lesson_id));
    const done=lessons.filter(l=>doneIds.has(l.id)).length,next=lessons.find(l=>!doneIds.has(l.id));
    document.getElementById('continueSymbol').textContent=courseSymbol(c.slug||'',c.title||'');
    document.getElementById('continueTitle').textContent=c.title||'دورة صرح';
    document.getElementById('continueLesson').textContent=next?`الدرس ${next.position}: ${next.title}`:(lessons.length?'أكملت جميع دروس هذه الدورة 🎉':'لم تُنشر دروس هذه الدورة بعد');
    document.getElementById('continueBar').style.width=progress+'%';document.getElementById('continuePercent').textContent=progress+'%';
    document.getElementById('continueDone').textContent=done;document.getElementById('continueTotal').textContent=`من ${lessons.length} درساً`;
    document.getElementById('continueLearning').disabled=!lessons.length;
    state.continueTarget={courseId:c.id,lessonId:(next||lessons[0])?.id||null};
  }
  // «الجلسة القادمة»: أقرب جلسة لم تبدأ بعد، أو تُخفى
  function renderNextSession(){
    const box=document.getElementById('nextSession');if(!box)return;
    const enrolledIds=new Set((currentUser.enrollments||[]).map(e=>e.courses?.id).filter(Boolean)),now=Date.now();
    const s=(state.sessions||[]).filter(x=>x.published!==false&&new Date(x.starts_at).getTime()>now&&(!x.course_id||enrolledIds.has(x.course_id))).sort((a,b)=>new Date(a.starts_at)-new Date(b.starts_at))[0];
    state.nextSession=s||null;if(!s){box.classList.add('hidden');return}
    const d=new Date(s.starts_at);
    document.getElementById('nsDay').textContent=d.getDate();
    document.getElementById('nsMonth').textContent=new Intl.DateTimeFormat('ar-JO',{month:'long'}).format(d);
    document.getElementById('nsTitle').textContent=s.title;
    document.getElementById('nsInstructor').textContent=s.instructor?`مع ${s.instructor}`:'';
    document.getElementById('nsTime').textContent=`◷ ${new Intl.DateTimeFormat('ar-JO',{weekday:'long',hour:'numeric',minute:'2-digit'}).format(d)} · ${s.duration_minutes} دقيقة`;
    box.classList.remove('hidden');
  }
  function downloadIcs(s){
    const start=new Date(s.starts_at),end=new Date(start.getTime()+Number(s.duration_minutes||60)*60000);
    const fmt=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
    const esc=v=>String(v||'').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
    const desc=[s.instructor?`المدرب: ${s.instructor}`:'',s.courses?.title?`الدورة: ${s.courses.title}`:'',s.meeting_url?`رابط الجلسة: ${s.meeting_url}`:''].filter(Boolean).join('\n');
    const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Sarh Academy//Live Sessions//AR','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT',`UID:${s.id}@sarh-academy`,`DTSTAMP:${fmt(new Date())}`,`DTSTART:${fmt(start)}`,`DTEND:${fmt(end)}`,`SUMMARY:${esc(s.title)}`,desc?`DESCRIPTION:${esc(desc)}`:'',s.meeting_url?`URL:${esc(s.meeting_url)}`:'',s.meeting_url?`LOCATION:${esc(s.meeting_url)}`:'','END:VEVENT','END:VCALENDAR'].filter(Boolean);
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/calendar;charset=utf-8'}));a.download='sarh-session.ics';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }
  function renderStudentV2(){
    renderContinueCard();renderNextSession();
    const es=currentUser.enrollments||[];document.getElementById('studentCourseCardsV2').innerHTML=es.map(e=>{const c=e.courses||{};return`<article class="v2-admin-course"><div class="v2-course-top"><span>${courseSymbol(c.slug,c.title)}</span><b>${Math.round(Number(e.progress||0))}%</b></div><small>${escapeHTML(c.category||'مسار هندسي')}</small><h3>${escapeHTML(c.title||'دورة صرح')}</h3><div class="v2-progress"><i style="width:${e.progress||0}%"></i></div><div class="v2-course-meta"><span>${c.lessons_count||0} درس</span><span>${c.duration_hours||0} ساعة</span></div><button class="btn btn-primary" data-open-student-course="${c.id}">فتح الدورة</button></article>`}).join('')||emptyBlock('لا توجد دورات مسجلة','تواصل مع الإدارة لإضافة دورة إلى حسابك.');
    document.getElementById('certificatesGridV2').innerHTML=state.certificates.map(c=>`<article class="v2-certificate"><span>◆</span><div><small>شهادة إتمام</small><h3>${escapeHTML(c.courses?.title||'دورة صرح')}</h3><p>رقم الشهادة: ${escapeHTML(c.certificate_no)}</p><time>${formatArabicDate(c.issued_at)}</time></div>${c.file_url?`<a href="${escapeHTML(c.file_url)}" target="_blank">تحميل</a>`:''}</article>`).join('')||emptyBlock('لا توجد شهادات بعد','أكمل جميع دروس إحدى دوراتك لتصدر شهادتك تلقائياً.');
    document.getElementById('studentSessionsListV2').innerHTML=state.sessions.filter(s=>new Date(s.starts_at)>new Date(Date.now()-86400000)).map(s=>sessionRow(s,false)).join('')||emptyBlock('لا توجد جلسات قادمة','ستظهر هنا الجلسات الجديدة التي تضيفها الإدارة.');
    const pf=document.getElementById('profileFormV2');pf.fullName.value=currentUser.name||'';pf.phone.value=currentUser.phone||'';pf.username.value=currentUser.username||'';
  }
  async function openStudentCourse(courseId,lessonId=null){
    const enrollment=(currentUser.enrollments||[]).find(e=>e.courses?.id===courseId);state.activeCourse=enrollment?.courses;state.lessons=await api.listCourseLessons(courseId);state.progress=await api.getMyProgress();const panel=document.getElementById('coursePlayerV2');panel.classList.remove('hidden');panel.innerHTML=`<div class="v2-player-layout"><aside><button id="closePlayerV2">← العودة لدوراتي</button><small>محتوى الدورة</small><h3>${escapeHTML(state.activeCourse?.title||'الدورة')}</h3><div class="v2-progress"><i style="width:${enrollment?.progress||0}%"></i></div><div id="studentLessonListV2"></div></aside><main id="lessonViewerV2"></main></div>`;document.getElementById('closePlayerV2').onclick=()=>panel.classList.add('hidden');renderStudentLessonList();if(state.lessons[0])selectLesson(lessonId&&state.lessons.some(l=>l.id===lessonId)?lessonId:state.lessons[0].id);panel.scrollIntoView({behavior:'smooth'});
  }
  function renderStudentLessonList(){document.getElementById('studentLessonListV2').innerHTML=state.lessons.map(l=>{const done=state.progress.some(p=>p.lesson_id===l.id&&p.completed);return`<button data-play-lesson="${l.id}" class="${done?'done':''}"><span>${done?'✓':l.position}</span><div><strong>${escapeHTML(l.title)}</strong><small>${l.duration_minutes||0} دقيقة</small></div></button>`}).join('')||'<p>لم تنشر دروس هذه الدورة بعد.</p>'}
  function videoEmbed(url){
    if(!url)return'<div class="v2-no-video"><span>▷</span><h3>لم يُضف فيديو لهذا الدرس بعد</h3></div>';
    const driveId=googleDriveFileId(url);if(driveId)return`<iframe src="https://drive.google.com/file/d/${encodeURIComponent(driveId)}/preview" allow="autoplay; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    const safe=escapeHTML(url);let m=url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/))([^?&/]+)/);if(m)return`<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(m[1])}" allow="autoplay; fullscreen" allowfullscreen></iframe>`;
    m=url.match(/vimeo\.com\/(?:video\/)?(\d+)/);if(m)return`<iframe src="https://player.vimeo.com/video/${m[1]}" allow="autoplay; fullscreen" allowfullscreen></iframe>`;
    return`<video controls preload="metadata" src="${safe}"></video>`
  }
  function selectLesson(id){const l=state.lessons.find(x=>x.id===id);if(!l)return;state.activeLesson=l;const done=state.progress.some(p=>p.lesson_id===l.id&&p.completed);document.getElementById('lessonViewerV2').innerHTML=`<div class="v2-video">${videoEmbed(l.video_url)}</div><div class="v2-lesson-info"><div><small>الدرس ${l.position}</small><h2>${escapeHTML(l.title)}</h2><p>${escapeHTML(l.description||'تابع الفيديو ثم اضغط إكمال الدرس لحفظ تقدمك.')}</p></div><button class="btn ${done?'btn-soft':'btn-primary'}" id="completeLessonV2">${done?'✓ مكتمل':'إكمال الدرس'}</button></div>`;document.getElementById('completeLessonV2').onclick=()=>completeLesson(l.id,!done)}
  async function completeLesson(id,completed){try{await api.markLesson(id,completed);state.progress=await api.getMyProgress();currentUser.enrollments=await api.getMyEnrollments();renderStudentLessonList();selectLesson(id);renderStudentV2();showToast(completed?'تم حفظ تقدمك':'تم إلغاء إكمال الدرس')}catch(err){showToast(err.message,'error')}}
  document.getElementById('profileFormV2').addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(e.target);try{await api.updateMyProfile(fd.get('fullName'),fd.get('phone'));currentUser.name=fd.get('fullName');currentUser.phone=fd.get('phone');renderStudent();showToast('تم تحديث بياناتك')}catch(err){showToast(err.message,'error')}});
  document.getElementById('passwordFormV2').addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(e.target);if(fd.get('password')!==fd.get('confirmPassword'))return showToast('كلمتا المرور غير متطابقتين','error');try{await api.updatePassword(fd.get('password'));e.target.reset();showToast('تم تحديث كلمة المرور بنجاح')}catch(err){showToast(err.message,'error')}});
})();
