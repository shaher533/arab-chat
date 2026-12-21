-- =====================================================================
--  ترقية شكل لقانا: مايك واحد + الحالة + تغيير كلمة المرور + التبليغ
--  شغّله مرة واحدة فوق قاعدة البيانات الحالية (بدون حذف بيانات)
--  الترتيب: schema.sql ثم voice.sql ثم admin.sql ثم lgana-ui.sql
-- =====================================================================

-- 1. مايك واحد فقط في كل غرفة
alter table rooms alter column mic_seats set default 1;
update rooms set mic_seats = 1;

-- 2. الحالة (تظهر تحت الاسم في قائمة المتصلين)
alter table room_sessions add column if not exists status text;

drop function if exists room_online(uuid);
create or replace function room_online(p_room uuid)
returns table(username text, role text, avatar text, status text)
language sql stable security definer set search_path = public as $$
  select s.username, s.role, s.avatar, s.status
    from room_sessions s
   where s.room_id = p_room and s.last_seen > now() - interval '2 minutes'
   order by case s.role when 'master' then 0 when 's_admin' then 1 when 'admin' then 2
                        when 'member' then 3 when 'registered' then 4 else 5 end,
            s.username;
$$;

create or replace function set_status(p_token uuid, p_status text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  update room_sessions
     set status = nullif(left(trim(coalesce(p_status, '')), 60), ''), last_seen = now()
   where token = p_token and last_seen > now() - interval '12 hours';
  if not found then raise exception 'انتهت الجلسة، سجّل الدخول من جديد'; end if;
end $$;

-- 3. تغيير كلمة المرور (للأعضاء والمسجلين)
create or replace function change_password(p_token uuid, p_old text, p_new text)
returns void
language plpgsql security definer set search_path = public, extensions as $$
declare v_s room_sessions%rowtype; v_hash text;
begin
  select * into v_s from room_sessions where token = p_token and last_seen > now() - interval '12 hours';
  if not found then raise exception 'انتهت الجلسة، سجّل الدخول من جديد'; end if;
  if v_s.role = 'guest' then raise exception 'الزائر ليس له كلمة مرور'; end if;
  if exists (select 1 from owners o where lower(o.username) = lower(v_s.username)) then
    raise exception 'غيّر كلمة مرور المالك من لوحة الإدارة';
  end if;
  if length(coalesce(p_new, '')) < 6 then raise exception 'كلمة المرور الجديدة 6 أحرف على الأقل'; end if;

  if v_s.role = 'registered' then
    select password_hash into v_hash from app_users where lower(username) = lower(v_s.username);
    if v_hash is null or v_hash <> crypt(p_old, v_hash) then raise exception 'كلمة المرور الحالية غير صحيحة'; end if;
    update app_users set password_hash = crypt(p_new, gen_salt('bf')) where lower(username) = lower(v_s.username);
  else
    select password_hash into v_hash from room_accounts
     where room_id = v_s.room_id and lower(username) = lower(v_s.username);
    if v_hash is null or v_hash <> crypt(p_old, v_hash) then raise exception 'كلمة المرور الحالية غير صحيحة'; end if;
    update room_accounts set password_hash = crypt(p_new, gen_salt('bf'))
     where room_id = v_s.room_id and lower(username) = lower(v_s.username);
  end if;
end $$;

-- 4. التبليغ (يظهر في Supabase ← Table Editor ← room_reports)
create table if not exists room_reports (
  id         uuid default gen_random_uuid() primary key,
  room_id    uuid references rooms(id) on delete cascade,
  reporter   text not null,
  content    text not null,
  created_at timestamptz default now()
);
alter table room_reports enable row level security;

create or replace function report_room(p_token uuid, p_text text)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_text text := trim(coalesce(p_text, ''));
begin
  select * into v_s from room_sessions where token = p_token and last_seen > now() - interval '12 hours';
  if not found then raise exception 'انتهت الجلسة، سجّل الدخول من جديد'; end if;
  if length(v_text) < 3 then raise exception 'اكتب نص التبليغ'; end if;
  if exists (select 1 from room_reports r
              where r.reporter = v_s.username and r.created_at > now() - interval '30 seconds') then
    raise exception 'انتظر قليلاً قبل تبليغ آخر';
  end if;
  insert into room_reports(room_id, reporter, content) values (v_s.room_id, v_s.username, left(v_text, 500));
end $$;
