-- ============================================================
-- عرب شات — ترتيب الأقسام والغرف من لوحة الأونر
-- شغّل الملف كله مرة واحدة في Supabase → SQL Editor
-- ============================================================

-- 1) عمود الترتيب (لو مش موجود)
alter table public.categories add column if not exists sort_order integer not null default 0;
alter table public.rooms      add column if not exists sort_order integer not null default 9999;
alter table public.rooms      alter column sort_order set default 9999;

-- 2) ترقيم الغرف الحالية داخل كل قسم بالحروف (مرة واحدة بس)
with x as (
  select id, row_number() over (partition by category_id order by name) * 10 as rn
  from public.rooms
)
update public.rooms r
   set sort_order = x.rn
  from x
 where x.id = r.id
   and r.sort_order = 9999;

-- 3) فيو صغير للقراءة: عشان التطبيق (والزوار) يقدروا يقرأوا الترتيب
--    من غير ما يحتاجوا صلاحية على جدول rooms نفسه
create or replace view public.rooms_order as
  select id, sort_order from public.rooms;

grant select on public.rooms_order to anon, authenticated;

-- 4) دالة الحفظ: توكن المالك + نوع العنصر (room / category) + المعرّفات بالترتيب الجديد
--    بتحفظ sort_order = 10, 20, 30 ... وبترجع عدد الصفوف
create or replace function public.owner_reorder(p_token text, p_kind text, p_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = public
as $fn$
declare
  i integer := 0;
  v uuid;
  v_ok boolean := false;
begin
  -- تحقق من جلسة المالك بنفس دالة اللوحة (owner_me) وبنفس الشكلين المحتملين
  begin
    execute 'select public.owner_me($1) is not null' into v_ok using p_token;
  exception when others then
    begin
      execute 'select count(*) > 0 from public.owner_me($1)' into v_ok using p_token;
    exception when others then
      raise exception 'تحقق جلسة المالك فشل: %', sqlerrm;
    end;
  end;

  if not coalesce(v_ok, false) then
    raise exception 'انتهت جلسة الدخول';
  end if;

  foreach v in array coalesce(p_ids, '{}'::uuid[]) loop
    i := i + 1;
    if p_kind = 'room' then
      update public.rooms set sort_order = i * 10 where id = v;
    elsif p_kind = 'category' then
      update public.categories set sort_order = i * 10 where id = v;
    else
      raise exception 'نوع غير معروف: %', p_kind;
    end if;
  end loop;

  return i;
end;
$fn$;

grant execute on function public.owner_reorder(text, text, uuid[]) to anon, authenticated;

-- ملاحظة: ترتيب الدول كمان بيستخدم owner_reorder، ولو الدالة مش موجودة بيرجع لـ admin_save_category.
