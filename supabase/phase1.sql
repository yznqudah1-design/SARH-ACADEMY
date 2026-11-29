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