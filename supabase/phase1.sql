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
