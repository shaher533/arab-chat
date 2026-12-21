-- =====================================================================
--  ترقية الصوت — شغّله مرة واحدة فوق قاعدة البيانات الحالية (بدون حذف أي بيانات)
--  لو بتعمل تثبيت جديد من الصفر، schema.sql فيه ده كله بالفعل.
-- =====================================================================

-- عدد المايكات (الكراسي) في كل غرفة
alter table rooms add column if not exists mic_seats int default 4;

-- إعادة بناء العروض علشان تشمل العمود الجديد
drop view if exists category_stats;
drop view if exists rooms_with_counts;

create view rooms_with_counts as
select r.*, coalesce(c.n, 0)::int as online_users
from rooms r
left join (
  select room_id, count(*) as n
  from room_sessions
  where last_seen > now() - interval '2 minutes'
  group by room_id
) c on c.room_id = r.id;

create view category_stats as
select cat.id, cat.name, cat.icon_type, cat.flag, cat.sort_order,
       count(r.id)::int as rooms_count,
       coalesce(sum(r.online_users), 0)::int as users_count
from categories cat
left join rooms_with_counts r on r.category_id = cat.id
group by cat.id;

grant select on rooms_with_counts, category_stats to anon, authenticated;

-- بيانات الجلسة لسيرفر الصوت (يتأكد من هوية المستخدم قبل إعطائه توكن)
create or replace function session_info(p_token uuid)
returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'room_id', s.room_id, 'username', s.username, 'role', s.role, 'avatar', s.avatar,
    'allow_guest_mic', r.allow_guest_mic, 'mic_seats', coalesce(r.mic_seats, 1))
  from room_sessions s
  join rooms r on r.id = s.room_id
  where s.token = p_token and s.last_seen > now() - interval '12 hours';
$$;

-- افتراضياً الزوار ممنوعون من المايك. لو عايز تسمح لغرفة معينة:
-- update rooms set allow_guest_mic = true where id = '<room_id>';
