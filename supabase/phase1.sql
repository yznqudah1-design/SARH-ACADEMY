-- ═══════════════════════════════════════════════════════════════════════
-- أكاديمية صرح — المرحلة الأولى «موقع صادق وموثوق»
-- يُشغَّل يدوياً في Supabase SQL Editor بعد schema.sql و production_v2.sql.
-- الملف قابل للتشغيل أكثر من مرة دون أخطاء.
--
-- ⚠️ ترتيب التشغيل مهم:
--   • القسم (أ) «شغّله الآن»: آمن ويمكن تشغيله فوراً قبل نشر الواجهة الجديدة.
--   • القسم (ب) في آخر الملف «شغّله بعد نشر الواجهة وإضافة سر Turnstile»:
--     يسحب صلاحية submit_enrollment_request من anon/authenticated.
--     لا تشغّله إلا بعد نشر الواجهة الجديدة على Cloudflare وإضافة
--     TURNSTILE_SECRET_KEY كـ Secret، وإلا سيتوقف استقبال طلبات الانضمام.
-- ═══════════════════════════════════════════════════════════════════════


-- ═══════════════════════════════════════════════════════════════════════
-- (أ) شغّله الآن
-- ═══════════════════════════════════════════════════════════════════════

-- ── المهمة 2: إحصاءات عامة حقيقية ──────────────────────────────────────
create or replace function public.public_stats()
returns table(active_students bigint, published_courses bigint)
language sql stable security definer set search_path=public as $$
  select
    (select count(*) from public.profiles where role='student' and status='active'),
    (select count(*) from public.courses where published=true);
$$;
revoke all on function public.public_stats() from public;
grant execute on function public.public_stats() to anon, authenticated;

-- ── المهمة 4: فيديوهات تعريفية حقيقية ───────────────────────────────────
-- مدة اختيارية للفيديو التعريفي تظهر على البطاقة (مثل 02:30)
alter table public.courses add column if not exists intro_video_duration text;

-- إعدادات عامة آمنة للزوار: تعيد رابط فيديو «كيف تعمل المنصة» فقط،
-- بدلاً من فتح جدول platform_settings كاملاً للقراءة العامة.
create or replace function public.public_site_settings()
returns jsonb
language sql stable security definer set search_path=public as $$
  select coalesce(
    (select jsonb_build_object('intro_video_url', nullif(value->>'intro_video_url',''))
       from public.platform_settings where key='general'),
    jsonb_build_object('intro_video_url', null)
  );
$$;
revoke all on function public.public_site_settings() from public;
grant execute on function public.public_site_settings() to anon, authenticated;

-- «درس مجاني»: الزائر غير المسجل يقرأ دروس المعاينة المنشورة في الدورات المنشورة فقط
grant select on public.lessons to anon;
drop policy if exists "lessons_public_preview" on public.lessons;
create policy "lessons_public_preview" on public.lessons for select to anon
  using (published and is_preview and exists(select 1 from public.courses c where c.id=lessons.course_id and c.published));

-- ── المهمة 6: صلاحية service_role على دالة الطلب (آمن الآن) ─────────────
-- الدالة تُستدعى من /api/apply بالمفتاح السري بعد التحقق من Turnstile.
grant execute on function public.submit_enrollment_request(text,text,text,text,text) to service_role;

-- ── المهمة 7: ربط الطلب بمعرّف الدورة + حقول طلاب الجامعات ─────────────
alter table public.enrollment_requests add column if not exists applicant_status text;
alter table public.enrollment_requests add column if not exists university text;
alter table public.enrollment_requests add column if not exists study_year smallint;

DO $$ BEGIN
  alter table public.enrollment_requests add constraint enrollment_requests_applicant_status_chk
    check (applicant_status is null or applicant_status in ('student','graduate','engineer'));
EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN
  alter table public.enrollment_requests add constraint enrollment_requests_study_year_chk
    check (study_year is null or study_year between 1 and 7);
EXCEPTION WHEN duplicate_object THEN null; END $$;

create or replace function public.submit_enrollment_request_v2(
  p_full_name text, p_email text, p_phone text, p_specialty text, p_course_id uuid,
  p_applicant_status text, p_university text default null, p_study_year smallint default null
) returns table(reference_id text)
language plpgsql security definer set search_path=public as $$
declare v_reference text; v_course_title text; v_status text; v_university text; v_year smallint;
begin
  if char_length(trim(coalesce(p_full_name,'')))<3 then raise exception 'الاسم الكامل غير صالح'; end if;
  if position('@' in coalesce(p_email,''))<2 then raise exception 'البريد الإلكتروني غير صالح'; end if;
  if char_length(trim(coalesce(p_phone,'')))<7 then raise exception 'رقم الهاتف غير صالح'; end if;
  if p_course_id is null then raise exception 'يرجى اختيار الدورة'; end if;

  v_status=lower(trim(coalesce(p_applicant_status,'')));
  if v_status not in ('student','graduate','engineer') then raise exception 'يرجى تحديد صفتك: طالب جامعي أو خريج أو مهندس'; end if;
  if v_status='student' then
    v_university=nullif(trim(coalesce(p_university,'')),'');
    v_year=p_study_year;
    if v_university is null or char_length(v_university)<2 then raise exception 'يرجى إدخال اسم الجامعة'; end if;
    if v_year is null or v_year not between 1 and 7 then raise exception 'يرجى اختيار السنة الدراسية'; end if;
  else
    v_university=null; v_year=null;
  end if;

  select c.title into v_course_title from public.courses c where c.id=p_course_id and c.published=true;
  if v_course_title is null then raise exception 'الدورة المختارة غير متاحة حالياً'; end if;

  if exists(select 1 from public.enrollment_requests r where lower(r.email)=lower(trim(p_email)) and r.status='pending' and r.created_at>now()-interval '24 hours') then
    raise exception 'يوجد طلب قيد المراجعة بهذا البريد الإلكتروني';
  end if;

  insert into public.enrollment_requests(full_name,email,phone,specialty,course_id,course_title,applicant_status,university,study_year)
  values(trim(p_full_name),lower(trim(p_email)),trim(p_phone),trim(p_specialty),p_course_id,v_course_title,v_status,v_university,v_year)
  returning enrollment_requests.reference_id into v_reference;
  return query select v_reference;
end; $$;

-- الدالة الجديدة لا تُستدعى إلا من /api/apply بالمفتاح السري
revoke all on function public.submit_enrollment_request_v2(text,text,text,text,uuid,text,text,smallint) from public, anon, authenticated;
grant execute on function public.submit_enrollment_request_v2(text,text,text,text,uuid,text,text,smallint) to service_role;


-- ═══════════════════════════════════════════════════════════════════════
-- (ب) شغّله بعد نشر الواجهة وإضافة سر Turnstile
-- ═══════════════════════════════════════════════════════════════════════
-- ⚠️ لا تشغّل هذا القسم إلا بعد التأكد من كل ما يلي:
--   1. نُشرت الواجهة الجديدة على Cloudflare Pages (التي ترسل الطلب إلى /api/apply).
--   2. أُضيف TURNSTILE_SECRET_KEY كـ Secret في Cloudflare، وضُبط TURNSTILE_SITE_KEY في config.js.
--   3. أرسلت طلب انضمام تجريبياً من الموقع المنشور ونجح وظهر في لوحة الإدارة.
-- بعد تشغيله لن يستطيع أحد استدعاء دالة الطلب مباشرة بمفتاح anon من المتصفح،
-- وإذا شُغّل قبل الخطوات أعلاه سيتوقف استقبال طلبات الانضمام.

revoke execute on function public.submit_enrollment_request(text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.submit_enrollment_request(text,text,text,text,text) to service_role;