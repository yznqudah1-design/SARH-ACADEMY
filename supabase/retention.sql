-- أكاديمية صرح — دعم الاحتفاظ بالبيانات (حذف الطلبات المرفوضة والحسابات الموقوفة بعد 12 شهراً)
-- قابل للتشغيل أكثر من مرة. يُشغَّل في Supabase SQL Editor (طُبّق على مشروع صرح في 2026-11-30).

-- تاريخ آخر تغيير لحالة الحساب، لمعرفة منذ متى أُوقف الحساب بدقة
alter table public.profiles add column if not exists status_changed_at timestamptz;
update public.profiles set status_changed_at = coalesce(updated_at, created_at) where status_changed_at is null;
alter table public.profiles alter column status_changed_at set default now();

create or replace function public.touch_status_changed_at() returns trigger
language plpgsql as $$
begin
  if new.status is distinct from old.status then new.status_changed_at = now(); end if;
  return new;
end; $$;

drop trigger if exists profiles_status_changed_at on public.profiles;
create trigger profiles_status_changed_at before update on public.profiles
  for each row execute function public.touch_status_changed_at();
