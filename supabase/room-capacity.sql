-- =====================================================================
--  حدود السعة والرتب لكل نوع غرفة
--  شغّل الملف ده في Supabase → SQL Editor → New query → Run (مرة واحدة)
-- =====================================================================

-- 1) نوع الغرفة على جدول الغرف (بيتبني من is_vip الموجود، مفيش نظام موازي)
alter table rooms add column if not exists tier text;

do $$
begin
  if exists (select 1 from information_schema.columns
              where table_schema = 'public' and table_name = 'rooms' and column_name = 'is_vip') then
    execute 'update public.rooms set tier = ''featured'' where tier is null and coalesce(is_vip, false)';
  end if;
  execute 'update public.rooms set tier = ''plain'' where tier is null';
end $$;

alter table rooms alter column tier set default 'plain';
alter table rooms alter column tier set not null;

do $$
begin
  if not exists (select 1 from pg_constraint
                  where conrelid = 'public.rooms'::regclass and conname = 'rooms_tier_check') then
    alter table public.rooms
      add constraint rooms_tier_check check (tier in ('plain', 'silver', 'gold', 'featured'));
  end if;
end $$;

-- 2) حدود كل نوع غرفة
create table if not exists room_tier_limits (
  tier     text not null,
  role_key text not null,
  quota    int  not null check (quota >= 0),
  primary key (tier, role_key)
);

insert into room_tier_limits(tier, role_key, quota) values
  ('featured', 'master',   50),
  ('featured', 's_admin', 150),
  ('featured', 'admin',   100),
  ('featured', 'member',  200),
  ('gold',     'master',   30),
  ('gold',     's_admin',  40),
  ('gold',     'admin',    20),
  ('gold',     'member',   10),
  ('silver',   'master',   20),
  ('silver',   's_admin',  30),
  ('silver',   'admin',    10),
  ('silver',   'member',   10)
on conflict (tier, role_key) do update set quota = excluded.quota;

-- 3) دوال مساعدة
create or replace function _role_key(p_role text)
returns text
language sql immutable set search_path = public as $$
  select case when p_role in ('master', 'master_f') then 'master'
              when p_role = 's_admin' then 's_admin'
              when p_role = 'admin'   then 'admin'
              when p_role = 'member'  then 'member'
              else null end;
$$;

create or replace function _role_label(p_key text)
returns text
language sql immutable set search_path = public as $$
  select case p_key when 'master' then 'الماستر' when 's_admin' then 'سوبر الأدمن'
                    when 'admin' then 'الأدمن' when 'member' then 'الأعضاء' else p_key end;
$$;

create or replace function _tier_quota(p_tier text, p_key text)
returns int
language sql stable set search_path = public as $$
  select quota from room_tier_limits where tier = p_tier and role_key = p_key;
$$;

create or replace function _tier_capacity(p_tier text)
returns int
language sql stable set search_path = public as $$
  select sum(quota)::int from room_tier_limits where tier = p_tier;
$$;

-- 4) منع أي دخول يزيد عن السعة أو عن حد الرتبة
create or replace function _enforce_room_capacity()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_tier  text;
  v_cap   int;
  v_live  int;
  v_key   text;
  v_quota int;
  v_used  int;
begin
  select coalesce(tier, 'plain') into v_tier from rooms where id = new.room_id;
  if v_tier is null or v_tier = 'plain' then
    return new;
  end if;

  -- سعة الغرفة كلها
  v_cap := _tier_capacity(v_tier);
  if v_cap is not null then
    select count(*) into v_live
      from room_sessions
     where room_id = new.room_id
       and last_seen > now() - interval '2 minutes'
       and lower(username) <> lower(new.username);
    if v_live >= v_cap then
      raise exception 'الغرفة وصلت للحد الأقصى (%) — استنى حد يخرج وجرّب تاني', v_cap;
    end if;
  end if;

  -- حد الرتبة
  v_key := _role_key(new.role);
  if v_key is not null then
    v_quota := _tier_quota(v_tier, v_key);
    if v_quota is not null then
      select count(*) into v_used
        from room_sessions
       where room_id = new.room_id
         and last_seen > now() - interval '2 minutes'
         and _role_key(role) = v_key
         and lower(username) <> lower(new.username);
      if v_used >= v_quota then
        raise exception 'حد % في الغرفة دي % — مش ممكن دخول أكتر من كده',
          _role_label(v_key), v_quota;
      end if;
    end if;
  end if;

  return new;
end $$;

drop trigger if exists enforce_room_capacity on room_sessions;
create trigger enforce_room_capacity
  before insert on room_sessions
  for each row execute function _enforce_room_capacity();

-- 5) منع إنشاء حساب يزيد عن حد رتبته
create or replace function _enforce_account_quota()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_tier  text;
  v_key   text;
  v_quota int;
  v_used  int;
begin
  select coalesce(tier, 'plain') into v_tier from rooms where id = new.room_id;
  if v_tier is null or v_tier = 'plain' then
    return new;
  end if;

  v_key := _role_key(new.role);
  if v_key is null then
    return new;
  end if;

  v_quota := _tier_quota(v_tier, v_key);
  if v_quota is null then
    return new;
  end if;

  select count(*) into v_used
    from room_accounts
   where room_id = new.room_id
     and _role_key(role) = v_key
     and id <> new.id;

  if v_used >= v_quota then
    raise exception 'حد % في الغرفة دي % — مش ممكن إضافة حساب جديد',
      _role_label(v_key), v_quota;
  end if;

  return new;
end $$;

drop trigger if exists enforce_account_quota on room_accounts;
create trigger enforce_account_quota
  before insert or update of role, room_id on room_accounts
  for each row execute function _enforce_account_quota();

-- 6) قراءة الحدود والامتلاء (لوحة الإدارة)
create or replace function room_limits(p_token uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_s     room_sessions%rowtype;
  v_tier  text;
  v_ok    boolean;
  v_out   jsonb;
begin
  select * into v_s
    from room_sessions
   where token = p_token and last_seen > now() - interval '12 hours';
  if not found then return null; end if;

  v_ok := _perm(v_s.room_id, v_s.username, v_s.role, 'manage_accounts')
       or _perm(v_s.room_id, v_s.username, v_s.role, 'manage_master');
  if not v_ok then return null; end if;

  select coalesce(tier, 'plain') into v_tier from rooms where id = v_s.room_id;

  select jsonb_build_object(
    'tier',         v_tier,
    'capacity',     coalesce(_tier_capacity(v_tier), 0),
    'can_manage',   _perm(v_s.room_id, v_s.username, v_s.role, 'manage_master'),
    'total_online', (select count(*) from room_sessions
                      where room_id = v_s.room_id and last_seen > now() - interval '2 minutes'),
    'roles', coalesce((
      select jsonb_agg(jsonb_build_object(
               'role',     k.key,
               'label',    _role_label(k.key),
               'quota',    _tier_quota(v_tier, k.key),
               'accounts', (select count(*) from room_accounts a
                             where a.room_id = v_s.room_id and _role_key(a.role) = k.key),
               'online',   (select count(*) from room_sessions s
                             where s.room_id = v_s.room_id
                               and s.last_seen > now() - interval '2 minutes'
                               and _role_key(s.role) = k.key)
             ) order by k.ord)
        from (values ('master', 1), ('s_admin', 2), ('admin', 3), ('member', 4)) as k(key, ord)
    ), '[]'::jsonb)
  ) into v_out;

  return v_out;
end $$;
grant execute on function room_limits(uuid) to anon, authenticated;

-- 7) تغيير نوع الغرفة (للماستر) — مع فحص إن الأعداد الحالية مش أكبر من الحد الجديد
create or replace function room_set_tier(p_token uuid, p_tier text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_s    room_sessions%rowtype;
  v_key  text;
  v_q    int;
  v_used int;
begin
  select * into v_s
    from room_sessions
   where token = p_token and last_seen > now() - interval '12 hours';
  if not found then
    raise exception 'انتهت الجلسة، سجّل الدخول من جديد';
  end if;

  if not _perm(v_s.room_id, v_s.username, v_s.role, 'manage_master') then
    raise exception 'تغيير نوع الغرفة للماستر بس';
  end if;

  if p_tier not in ('plain', 'silver', 'gold', 'featured') then
    raise exception 'نوع غرفة غير معروف';
  end if;

  if p_tier <> 'plain' then
    foreach v_key in array array['master', 's_admin', 'admin', 'member'] loop
      v_q := _tier_quota(p_tier, v_key);
      if v_q is not null then
        select count(*) into v_used
          from room_accounts
         where room_id = v_s.room_id and _role_key(role) = v_key;
        if v_used > v_q then
          raise exception 'مش ممكن تحوّل الغرفة: عدد % الحالي (%) أكبر من الحد (%)',
            _role_label(v_key), v_used, v_q;
        end if;
      end if;
    end loop;
  end if;

  update rooms set tier = p_tier where id = v_s.room_id;
  return room_limits(p_token);
end $$;
grant execute on function room_set_tier(uuid, text) to anon, authenticated;

-- =====================================================================
--  تنبيه: الغرف العادية (plain) زي ما هي — من غير حدود رتب.
--  عمود rooms.max_users القديم (افتراضي 100) سايبه زي ما هو.
--  لتحديد نوع غرف معينة بسرعة:
--    update rooms set tier = 'featured' where name in ('اسم الغرفة', '...');
--    update rooms set tier = 'gold'     where name in ('...');
--    update rooms set tier = 'silver'   where name in ('...');
-- =====================================================================
