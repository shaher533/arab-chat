-- =====================================================================
--  عرب شات — الإدارة الكاملة على طريقة لقانا
--  حظر / ايقاف / طرد / تحذير / تصويت / رسالة عامة / محادثة خاصة
--  سجل الخروج / تقارير المشرفين / اعدادات الغرفة / حد الحسابات / قفل جهاز
--  شغّله مرة واحدة بعد rooms-admin.sql (بدون حذف بيانات)
-- =====================================================================

-- ---------- 1. أعمدة وجداول ----------
alter table room_sessions add column if not exists device    text;
alter table room_sessions add column if not exists ip        text;
alter table room_sessions add column if not exists joined_at timestamptz default now();

alter table room_accounts add column if not exists device_lock   boolean default false;
alter table room_accounts add column if not exists bound_device  text;

alter table rooms add column if not exists lim_member  int default 15;
alter table rooms add column if not exists lim_admin   int default 15;
alter table rooms add column if not exists lim_sadmin  int default 15;
alter table rooms add column if not exists lim_master  int default 25;

create table if not exists room_bans (
  id         uuid default gen_random_uuid() primary key,
  room_id    uuid references rooms(id) on delete cascade not null,
  username   text not null,
  device     text,
  ip         text,
  banned_by  text not null,
  created_at timestamptz default now()
);
create table if not exists room_mutes (
  room_id  uuid references rooms(id) on delete cascade not null,
  username text not null,
  until    timestamptz not null,
  primary key (room_id, username)
);
create table if not exists room_log (
  id         uuid default gen_random_uuid() primary key,
  room_id    uuid references rooms(id) on delete cascade not null,
  kind       text not null,            -- exit | kick | ban | unban | mute | unmute | warn | clear | public | vote | accounts
  actor      text,
  target     text,
  details    text,
  created_at timestamptz default now()
);
create index if not exists room_log_idx on room_log (room_id, created_at desc);
create table if not exists private_messages (
  id         uuid default gen_random_uuid() primary key,
  room_id    uuid references rooms(id) on delete cascade not null,
  from_name  text not null,
  to_name    text not null,
  content    text not null,
  is_read    boolean default false,
  created_at timestamptz default now()
);
create index if not exists pm_idx on private_messages (room_id, to_name, created_at desc);
create table if not exists room_votes (
  id         uuid default gen_random_uuid() primary key,
  room_id    uuid references rooms(id) on delete cascade not null,
  target     text not null,
  started_by text not null,
  ends_at    timestamptz not null,
  yes        text[] default '{}',
  no         text[] default '{}',
  done       boolean default false
);
alter table room_bans        enable row level security;
alter table room_mutes       enable row level security;
alter table room_log         enable row level security;
alter table private_messages enable row level security;
alter table room_votes       enable row level security;

-- ---------- 2. دوال داخلية ----------
create or replace function _sess(p_token uuid)
returns room_sessions
language plpgsql stable security definer set search_path = public as $$
declare v_s room_sessions%rowtype;
begin
  select * into v_s from room_sessions where token = p_token and last_seen > now() - interval '12 hours';
  if not found then raise exception 'انتهت الجلسة، سجّل الدخول من جديد'; end if;
  return v_s;
end $$;
revoke execute on function _sess(uuid) from public, anon, authenticated;

create or replace function _req_ip()
returns text
language plpgsql stable set search_path = public as $$
declare h text;
begin
  begin
    h := current_setting('request.headers', true)::json ->> 'x-forwarded-for';
  exception when others then h := null;
  end;
  return left(trim(split_part(coalesce(h, ''), ',', 1)), 64);
end $$;
revoke execute on function _req_ip() from public, anon, authenticated;

create or replace function _log(p_room uuid, p_kind text, p_actor text, p_target text, p_details text default null)
returns void
language sql security definer set search_path = public as $$
  insert into room_log(room_id, kind, actor, target, details) values (p_room, p_kind, p_actor, p_target, left(p_details, 300));
$$;
revoke execute on function _log(uuid, text, text, text, text) from public, anon, authenticated;

create or replace function _check_ban(p_room uuid, p_name text, p_device text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from room_bans b
              where b.room_id = p_room
                and (lower(b.username) = lower(p_name)
                     or (p_device is not null and length(p_device) > 5 and b.device = p_device))) then
    raise exception 'أنت محظور من هذه الغرفة';
  end if;
end $$;
revoke execute on function _check_ban(uuid, text, text) from public, anon, authenticated;

create or replace function _perm_keys()
returns text[]
language sql immutable set search_path = public as $$
  select array['ban','stop','kick','mic_control','clear_chat','public_msg','unban','exit_log',
               'manage_accounts','manage_member','manage_admin','manage_sadmin','manage_master',
               'room_settings','sup_reports'];
$$;
revoke execute on function _perm_keys() from public, anon, authenticated;

-- ---------- 3. الدخول (مع فحص الحظر وبصمة الجهاز) ----------
drop function if exists guest_join(uuid, text, text);
create or replace function guest_join(p_room uuid, p_name text, p_avatar text default '👤', p_device text default null)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_name text := trim(p_name); v_s room_sessions%rowtype;
begin
  if length(v_name) < 2 or length(v_name) > 24 then
    raise exception 'الاسم يجب أن يكون من 2 إلى 24 حرفاً';
  end if;
  perform _assert_room_open(p_room);
  perform _check_ban(p_room, v_name, p_device);
  if exists (select 1 from room_accounts a where lower(a.username) = lower(v_name))
     or exists (select 1 from app_users u where lower(u.username) = lower(v_name)) then
    raise exception 'هذا الاسم محجوز، اختر اسماً آخر';
  end if;
  if exists (select 1 from room_sessions s
              where s.room_id = p_room and lower(s.username) = lower(v_name)
                and s.last_seen > now() - interval '2 minutes') then
    raise exception 'هذا الاسم مستخدم الآن في الغرفة';
  end if;
  delete from room_sessions s where s.room_id = p_room and lower(s.username) = lower(v_name);
  insert into room_sessions(room_id, username, role, avatar, device, ip)
  values (p_room, v_name, 'guest', left(coalesce(p_avatar, '👤'), 8), left(p_device, 64), _req_ip())
  returning * into v_s;
  return jsonb_build_object('token', v_s.token, 'username', v_s.username, 'role', v_s.role, 'avatar', v_s.avatar);
end $$;

drop function if exists room_login(uuid, text, text, text);
create or replace function room_login(p_room uuid, p_username text, p_password text, p_avatar text default '👤', p_device text default null)
returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v_acc room_accounts%rowtype; v_s room_sessions%rowtype;
begin
  perform _assert_room_open(p_room);
  select * into v_acc from room_accounts a
   where a.room_id = p_room and lower(a.username) = lower(trim(p_username));
  if not found or v_acc.password_hash <> crypt(p_password, v_acc.password_hash) then
    raise exception 'اسم المستخدم أو كلمة المرور غير صحيحة';
  end if;
  if v_acc.is_locked then raise exception 'هذا الحساب مقفل'; end if;
  perform _check_ban(p_room, v_acc.username, p_device);
  if coalesce(v_acc.device_lock, false) then
    if p_device is null or length(p_device) < 6 then raise exception 'تعذر التعرف على الجهاز'; end if;
    if v_acc.bound_device is null then
      update room_accounts set bound_device = p_device where id = v_acc.id;
    elsif v_acc.bound_device <> p_device then
      raise exception 'هذا الحساب مقفل على جهاز آخر';
    end if;
  end if;
  delete from room_sessions s where s.room_id = p_room and lower(s.username) = lower(v_acc.username);
  insert into room_sessions(room_id, username, role, avatar, device, ip)
  values (p_room, v_acc.username, v_acc.role, left(coalesce(p_avatar, '👤'), 8), left(p_device, 64), _req_ip())
  returning * into v_s;
  return jsonb_build_object('token', v_s.token, 'username', v_s.username, 'role', v_s.role, 'avatar', v_s.avatar);
end $$;

drop function if exists user_login(uuid, text, text, text);
create or replace function user_login(p_room uuid, p_username text, p_password text, p_avatar text default '👤', p_device text default null)
returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v_u app_users%rowtype; v_s room_sessions%rowtype;
begin
  perform _assert_room_open(p_room);
  select * into v_u from app_users u where lower(u.username) = lower(trim(p_username));
  if not found or v_u.password_hash <> crypt(p_password, v_u.password_hash) then
    raise exception 'اسم المستخدم أو كلمة المرور غير صحيحة';
  end if;
  perform _check_ban(p_room, v_u.username, p_device);
  delete from room_sessions s where s.room_id = p_room and lower(s.username) = lower(v_u.username);
  insert into room_sessions(room_id, username, role, avatar, device, ip)
  values (p_room, v_u.username, 'registered', left(coalesce(p_avatar, '👤'), 8), left(p_device, 64), _req_ip())
  returning * into v_s;
  return jsonb_build_object('token', v_s.token, 'username', v_s.username, 'role', v_s.role, 'avatar', v_s.avatar);
end $$;

create or replace function leave_room(p_token uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype;
begin
  select * into v_s from room_sessions where token = p_token;
  if found then
    perform _log(v_s.room_id, 'exit', v_s.username, null, v_s.role);
    delete from room_sessions where token = p_token;
  end if;
end $$;

-- ---------- 4. الصلاحيات ----------
create or replace function my_permissions(p_token uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_res jsonb := '{}'::jsonb; v_main boolean; k text;
begin
  v_s := _sess(p_token);
  foreach k in array _perm_keys() loop
    v_res := v_res || jsonb_build_object(k, _perm(v_s.room_id, v_s.username, v_s.role, k));
  end loop;
  v_main := exists (select 1 from owners o where lower(o.username) = lower(v_s.username))
         or exists (select 1 from room_accounts a
                     where a.room_id = v_s.room_id and lower(a.username) = lower(v_s.username) and a.is_main);
  return jsonb_build_object('role', v_s.role, 'is_main', v_main, 'perms', v_res);
end $$;

-- ---------- 5. الحسابات ----------
drop function if exists room_accounts_list(uuid);
create or replace function room_accounts_list(p_token uuid)
returns table(id uuid, username text, role text, is_locked boolean, is_main boolean, permissions jsonb, device_lock boolean)
language plpgsql stable security definer set search_path = public as $$
declare v_s room_sessions%rowtype;
begin
  v_s := _sess(p_token);
  if not _perm(v_s.room_id, v_s.username, v_s.role, 'manage_accounts') then
    raise exception 'لا تملك صلاحية ادارة الحسابات';
  end if;
  return query
    select a.id, a.username, a.role, a.is_locked, coalesce(a.is_main, false), a.permissions, coalesce(a.device_lock, false)
      from room_accounts a where a.room_id = v_s.room_id
     order by _role_rank(a.role), a.username;
end $$;

drop function if exists room_account_save(uuid, text, text, text, boolean, jsonb);
create or replace function room_account_save(
  p_token uuid, p_username text, p_password text, p_role text, p_locked boolean, p_permissions jsonb,
  p_device_lock boolean default false)
returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_s room_sessions%rowtype; v_name text := trim(coalesce(p_username, ''));
  v_exist room_accounts%rowtype; v_perms jsonb := '{}'::jsonb; k text; v_room rooms%rowtype;
  v_limit int; v_count int; v_found boolean;
begin
  v_s := _sess(p_token);
  if not _perm(v_s.room_id, v_s.username, v_s.role, 'manage_accounts') then
    raise exception 'لا تملك صلاحية ادارة الحسابات';
  end if;
  if p_role not in ('member', 'admin', 's_admin', 'master', 'master_f') then raise exception 'رتبة غير صحيحة'; end if;
  if not _perm(v_s.room_id, v_s.username, v_s.role, _manage_key(p_role)) then
    raise exception 'لا تملك صلاحية إدارة هذه الرتبة';
  end if;
  if length(v_name) < 2 or length(v_name) > 24 then raise exception 'الاسم من 2 إلى 24 حرفاً'; end if;
  if exists (select 1 from owners o where lower(o.username) = lower(v_name))
     or exists (select 1 from app_users u where lower(u.username) = lower(v_name)) then
    raise exception 'هذا الاسم محجوز';
  end if;

  select * into v_exist from room_accounts a
   where a.room_id = v_s.room_id and lower(a.username) = lower(v_name);
  v_found := found;
  if v_found then
    if coalesce(v_exist.is_main, false) then raise exception 'لا يمكن تعديل الماستر الأساسي'; end if;
    if lower(v_exist.username) = lower(v_s.username) then raise exception 'لا يمكنك تعديل حسابك'; end if;
    if not _perm(v_s.room_id, v_s.username, v_s.role, _manage_key(v_exist.role)) then
      raise exception 'لا تملك صلاحية تعديل هذا الحساب';
    end if;
  end if;

  -- لا يمكن منح صلاحية لا تملكها أنت
  foreach k in array _perm_keys() loop
    v_perms := v_perms || jsonb_build_object(k,
      coalesce((p_permissions ->> k)::boolean, false) and _perm(v_s.room_id, v_s.username, v_s.role, k));
  end loop;

  if v_found then
    update room_accounts
       set role = p_role, is_locked = coalesce(p_locked, false), permissions = v_perms,
           device_lock = coalesce(p_device_lock, false),
           bound_device = case when coalesce(p_device_lock, false) then bound_device else null end,
           password_hash = case when length(coalesce(p_password, '')) > 0
                                then crypt(p_password, gen_salt('bf')) else password_hash end
     where id = v_exist.id;
    perform _log(v_s.room_id, 'accounts', v_s.username, v_name, 'تعديل حساب → ' || p_role);
  else
    if length(coalesce(p_password, '')) < 6 then raise exception 'كلمة المرور 6 أحرف على الأقل'; end if;
    -- حد الحسابات لكل رتبة
    select * into v_room from rooms where id = v_s.room_id;
    v_limit := case p_role when 'member' then coalesce(v_room.lim_member, 15)
                           when 'admin' then coalesce(v_room.lim_admin, 15)
                           when 's_admin' then coalesce(v_room.lim_sadmin, 15)
                           else coalesce(v_room.lim_master, 25) end;
    select count(*) into v_count from room_accounts a
     where a.room_id = v_s.room_id
       and case when p_role in ('master', 'master_f') then a.role in ('master', 'master_f') else a.role = p_role end;
    if v_count >= v_limit then raise exception 'وصلت للحد الأقصى لهذه الرتبة (%)', v_limit; end if;
    insert into room_accounts(room_id, username, password_hash, role, is_locked, permissions, is_main, device_lock)
    values (v_s.room_id, v_name, crypt(p_password, gen_salt('bf')), p_role, coalesce(p_locked, false), v_perms, false,
            coalesce(p_device_lock, false));
    perform _log(v_s.room_id, 'accounts', v_s.username, v_name, 'إضافة حساب ' || p_role);
  end if;
end $$;

-- قفل / فتح الحساب بسرعة (أيقونة القفل في القائمة)
create or replace function room_account_toggle_lock(p_token uuid, p_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_t room_accounts%rowtype;
begin
  v_s := _sess(p_token);
  if not _perm(v_s.room_id, v_s.username, v_s.role, 'manage_accounts') then
    raise exception 'لا تملك صلاحية ادارة الحسابات';
  end if;
  select * into v_t from room_accounts where id = p_id and room_id = v_s.room_id;
  if not found then raise exception 'الحساب غير موجود'; end if;
  if coalesce(v_t.is_main, false) or lower(v_t.username) = lower(v_s.username) then
    raise exception 'لا يمكن تعديل هذا الحساب';
  end if;
  if not _perm(v_s.room_id, v_s.username, v_s.role, _manage_key(v_t.role)) then
    raise exception 'لا تملك صلاحية تعديل هذا الحساب';
  end if;
  update room_accounts set is_locked = not coalesce(is_locked, false) where id = p_id;
  if not v_t.is_locked then delete from room_sessions where room_id = v_s.room_id and lower(username) = lower(v_t.username); end if;
end $$;

-- ---------- 6. الطرد / الحظر / الايقاف / التحذير ----------
create or replace function _mod_target(p_s room_sessions, p_username text, p_key text)
returns room_sessions
language plpgsql security definer set search_path = public as $$
declare v_t room_sessions%rowtype;
begin
  if not _perm(p_s.room_id, p_s.username, p_s.role, p_key) then raise exception 'لا تملك هذه الصلاحية'; end if;
  select * into v_t from room_sessions
   where room_id = p_s.room_id and lower(username) = lower(p_username) and last_seen > now() - interval '12 hours';
  if not found then raise exception 'المستخدم غير متصل'; end if;
  if lower(v_t.username) = lower(p_s.username) then raise exception 'لا يمكنك تنفيذ ذلك على نفسك'; end if;
  if _role_rank(v_t.role) <= _role_rank(p_s.role)
     and not exists (select 1 from owners o where lower(o.username) = lower(p_s.username)) then
    raise exception 'لا يمكنك تنفيذ ذلك على هذا المستخدم';
  end if;
  return v_t;
end $$;
revoke execute on function _mod_target(room_sessions, text, text) from public, anon, authenticated;

create or replace function kick_user(p_token uuid, p_username text)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_t room_sessions%rowtype;
begin
  v_s := _sess(p_token);
  v_t := _mod_target(v_s, p_username, 'kick');
  delete from room_sessions where token = v_t.token;
  perform _log(v_s.room_id, 'kick', v_s.username, v_t.username);
end $$;

create or replace function ban_user(p_token uuid, p_username text)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_t room_sessions%rowtype;
begin
  v_s := _sess(p_token);
  v_t := _mod_target(v_s, p_username, 'ban');
  insert into room_bans(room_id, username, device, ip, banned_by)
  values (v_s.room_id, v_t.username, v_t.device, v_t.ip, v_s.username);
  delete from room_sessions where room_id = v_s.room_id and (token = v_t.token or lower(username) = lower(v_t.username));
  perform _log(v_s.room_id, 'ban', v_s.username, v_t.username);
end $$;

create or replace function room_bans_list(p_token uuid)
returns table(id uuid, username text, ip text, banned_by text, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
declare v_s room_sessions%rowtype;
begin
  v_s := _sess(p_token);
  if not (_perm(v_s.room_id, v_s.username, v_s.role, 'unban') or _perm(v_s.room_id, v_s.username, v_s.role, 'ban')) then
    raise exception 'لا تملك هذه الصلاحية';
  end if;
  return query select b.id, b.username, b.ip, b.banned_by, b.created_at
                 from room_bans b where b.room_id = v_s.room_id order by b.created_at desc limit 200;
end $$;

create or replace function room_unban(p_token uuid, p_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_b room_bans%rowtype;
begin
  v_s := _sess(p_token);
  if not _perm(v_s.room_id, v_s.username, v_s.role, 'unban') then raise exception 'لا تملك صلاحية الغاء الحظر'; end if;
  select * into v_b from room_bans where id = p_id and room_id = v_s.room_id;
  if not found then return; end if;
  delete from room_bans where id = p_id;
  perform _log(v_s.room_id, 'unban', v_s.username, v_b.username);
end $$;

-- ايقاف (كتم الكتابة والمايك) لعدد دقائق؛ 0 = الغاء الايقاف
create or replace function mute_user(p_token uuid, p_username text, p_minutes int)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_t room_sessions%rowtype;
begin
  v_s := _sess(p_token);
  v_t := _mod_target(v_s, p_username, 'stop');
  if coalesce(p_minutes, 0) <= 0 then
    delete from room_mutes where room_id = v_s.room_id and lower(username) = lower(v_t.username);
    perform _log(v_s.room_id, 'unmute', v_s.username, v_t.username);
  else
    insert into room_mutes(room_id, username, until)
    values (v_s.room_id, v_t.username, now() + make_interval(mins => least(p_minutes, 525600)))
    on conflict (room_id, username) do update set until = excluded.until;
    perform _log(v_s.room_id, 'mute', v_s.username, v_t.username, p_minutes || ' دقيقة');
  end if;
end $$;

create or replace function warn_user(p_token uuid, p_username text, p_text text)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_t room_sessions%rowtype; v_text text := left(trim(coalesce(p_text, '')), 200);
begin
  v_s := _sess(p_token);
  v_t := _mod_target(v_s, p_username, 'kick');
  if v_text = '' then v_text := 'يرجى الالتزام بقوانين الغرفة'; end if;
  insert into room_messages(room_id, sender_name, sender_role, sender_avatar, content)
  values (v_s.room_id, v_s.username, 'system_warn', '⚠️', '⚠️ تحذير إلى ' || v_t.username || ': ' || v_text);
  perform _log(v_s.room_id, 'warn', v_s.username, v_t.username, v_text);
end $$;

create or replace function public_message(p_token uuid, p_text text)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_text text := left(trim(coalesce(p_text, '')), 300);
begin
  v_s := _sess(p_token);
  if not _perm(v_s.room_id, v_s.username, v_s.role, 'public_msg') then raise exception 'لا تملك صلاحية الرسالة العامة'; end if;
  if v_text = '' then return; end if;
  insert into room_messages(room_id, sender_name, sender_role, sender_avatar, content)
  values (v_s.room_id, v_s.username, 'system_public', '📢', '📢 ' || v_text);
  perform _log(v_s.room_id, 'public', v_s.username, null, v_text);
end $$;

-- مسح الدردشة (مع تسجيله)
create or replace function clear_chat(p_token uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype;
begin
  v_s := _sess(p_token);
  if not _perm(v_s.room_id, v_s.username, v_s.role, 'clear_chat') then
    raise exception 'لا تملك صلاحية مسح الدردشة';
  end if;
  delete from room_messages where room_id = v_s.room_id;
  insert into room_messages(room_id, sender_name, sender_role, sender_avatar, content)
  values (v_s.room_id, v_s.username, 'system_clear', '🧹', 'تم مسح الدردشة بواسطة ' || v_s.username);
  perform _log(v_s.room_id, 'clear', v_s.username, null);
end $$;

-- الرسائل: يمنع المُوقَف
create or replace function send_message(p_token uuid, p_content text, p_color text default '#000000')
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_room rooms%rowtype;
        v_content text := trim(p_content); v_color text; v_until timestamptz;
begin
  v_s := _sess(p_token);
  select * into v_room from rooms where id = v_s.room_id;
  if v_s.role = 'guest' and not v_room.allow_guest_chat then
    raise exception 'الدردشة مغلقة للزوار';
  end if;
  select m.until into v_until from room_mutes m
   where m.room_id = v_s.room_id and lower(m.username) = lower(v_s.username) and m.until > now();
  if v_until is not null then raise exception 'أنت موقوف عن الكتابة حتى %', to_char(v_until at time zone 'Africa/Cairo', 'YYYY-MM-DD HH24:MI'); end if;
  if v_content is null or length(v_content) = 0 then return; end if;
  if length(v_content) > 500 then raise exception 'الرسالة طويلة جداً'; end if;
  if exists (select 1 from room_messages m
              where m.room_id = v_s.room_id and m.sender_name = v_s.username
                and m.created_at > now() - interval '1 second') then
    raise exception 'أرسل ببطء قليلاً';
  end if;
  v_color := case when p_color ~ '^#[0-9a-fA-F]{6}$' then p_color else '#000000' end;
  insert into room_messages(room_id, sender_name, sender_role, sender_avatar, content, text_color)
  values (v_s.room_id, v_s.username, v_s.role, v_s.avatar, v_content, v_color);
  update room_sessions set last_seen = now() where token = p_token;
end $$;

-- الايقاف يمنع المايك أيضاً (يقرأها سيرفر الصوت)
create or replace function session_info(p_token uuid)
returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'room_id', s.room_id, 'username', s.username, 'role', s.role, 'avatar', s.avatar,
    'allow_guest_mic', r.allow_guest_mic, 'mic_seats', coalesce(r.mic_seats, 1),
    'can_drop', _perm(s.room_id, s.username, s.role, 'mic_control'),
    'muted', exists (select 1 from room_mutes m
                      where m.room_id = s.room_id and lower(m.username) = lower(s.username) and m.until > now()))
  from room_sessions s
  join rooms r on r.id = s.room_id
  where s.token = p_token and s.last_seen > now() - interval '12 hours';
$$;

-- ---------- 7. معلومات المستخدم / تبليغ ----------
create or replace function user_info(p_token uuid, p_username text)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_t room_sessions%rowtype; v_mute timestamptz;
begin
  v_s := _sess(p_token);
  select * into v_t from room_sessions
   where room_id = v_s.room_id and lower(username) = lower(p_username);
  if not found then raise exception 'المستخدم غير متصل'; end if;
  select m.until into v_mute from room_mutes m
   where m.room_id = v_s.room_id and lower(m.username) = lower(v_t.username) and m.until > now();
  return jsonb_build_object(
    'username', v_t.username, 'role', v_t.role, 'status', v_t.status, 'joined_at', v_t.joined_at,
    'muted_until', v_mute,
    'ip', case when _perm(v_s.room_id, v_s.username, v_s.role, 'ban') then v_t.ip else null end);
end $$;

create or replace function report_user(p_token uuid, p_username text, p_text text)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_text text := trim(coalesce(p_text, ''));
begin
  v_s := _sess(p_token);
  if length(v_text) < 3 then raise exception 'اكتب سبب التبليغ'; end if;
  if exists (select 1 from room_reports r
              where r.reporter = v_s.username and r.created_at > now() - interval '30 seconds') then
    raise exception 'انتظر قليلاً قبل تبليغ آخر';
  end if;
  insert into room_reports(room_id, reporter, content)
  values (v_s.room_id, v_s.username, left('[عن ' || p_username || '] ' || v_text, 500));
end $$;

-- ---------- 8. معلومات واعدادات الغرفة والسجلات ----------
create or replace function room_info(p_token uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_r rooms%rowtype; v_owner text;
begin
  v_s := _sess(p_token);
  select * into v_r from rooms where id = v_s.room_id;
  select a.username into v_owner from room_accounts a
   where a.room_id = v_s.room_id and a.is_main order by a.username limit 1;
  return jsonb_build_object(
    'name', v_r.name, 'owner', coalesce(v_owner, '—'), 'max_users', v_r.max_users,
    'allow_guest_chat', v_r.allow_guest_chat, 'allow_guest_mic', v_r.allow_guest_mic,
    'limits', jsonb_build_object('member', coalesce(v_r.lim_member, 15), 'admin', coalesce(v_r.lim_admin, 15),
                                 's_admin', coalesce(v_r.lim_sadmin, 15), 'master', coalesce(v_r.lim_master, 25)),
    'counts', jsonb_build_object(
      'member',  (select count(*) from room_accounts a where a.room_id = v_s.room_id and a.role = 'member'),
      'admin',   (select count(*) from room_accounts a where a.room_id = v_s.room_id and a.role = 'admin'),
      's_admin', (select count(*) from room_accounts a where a.room_id = v_s.room_id and a.role = 's_admin'),
      'master',  (select count(*) from room_accounts a where a.room_id = v_s.room_id and a.role in ('master', 'master_f'))));
end $$;

create or replace function room_settings_save(p_token uuid, p_name text, p_guest_chat boolean, p_guest_mic boolean)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_name text := trim(coalesce(p_name, ''));
begin
  v_s := _sess(p_token);
  if not _perm(v_s.room_id, v_s.username, v_s.role, 'room_settings') then raise exception 'لا تملك صلاحية اعدادات الغرفة'; end if;
  if length(v_name) < 2 or length(v_name) > 60 then raise exception 'اسم الغرفة من 2 إلى 60 حرفاً'; end if;
  update rooms set name = v_name, allow_guest_chat = coalesce(p_guest_chat, true), allow_guest_mic = coalesce(p_guest_mic, true)
   where id = v_s.room_id;
  perform _log(v_s.room_id, 'accounts', v_s.username, null, 'تعديل اعدادات الغرفة');
end $$;

-- p_kind: 'exit' (سجل الخروج) أو 'actions' (تقارير المشرفين)
create or replace function room_log_list(p_token uuid, p_kind text)
returns table(kind text, actor text, target text, details text, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
declare v_s room_sessions%rowtype;
begin
  v_s := _sess(p_token);
  if p_kind = 'exit' then
    if not _perm(v_s.room_id, v_s.username, v_s.role, 'exit_log') then raise exception 'لا تملك صلاحية سجل الخروج'; end if;
    return query select l.kind, l.actor, l.target, l.details, l.created_at from room_log l
                  where l.room_id = v_s.room_id and l.kind = 'exit' order by l.created_at desc limit 100;
  else
    if not _perm(v_s.room_id, v_s.username, v_s.role, 'sup_reports') then raise exception 'لا تملك صلاحية تقارير المشرفين'; end if;
    return query select l.kind, l.actor, l.target, l.details, l.created_at from room_log l
                  where l.room_id = v_s.room_id and l.kind <> 'exit' order by l.created_at desc limit 100;
  end if;
end $$;

-- ---------- 9. المحادثة الخاصة ----------
create or replace function pm_send(p_token uuid, p_to text, p_text text)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_text text := left(trim(coalesce(p_text, '')), 500);
begin
  v_s := _sess(p_token);
  if v_text = '' then return; end if;
  if lower(p_to) = lower(v_s.username) then raise exception 'لا يمكنك مراسلة نفسك'; end if;
  if not exists (select 1 from room_sessions t where t.room_id = v_s.room_id and lower(t.username) = lower(p_to)
                    and t.last_seen > now() - interval '12 hours') then
    raise exception 'المستخدم غير متصل';
  end if;
  insert into private_messages(room_id, from_name, to_name, content) values (v_s.room_id, v_s.username, p_to, v_text);
end $$;

create or replace function pm_list(p_token uuid, p_with text)
returns table(id uuid, from_name text, content text, created_at timestamptz)
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype;
begin
  v_s := _sess(p_token);
  update private_messages pm set is_read = true
   where pm.room_id = v_s.room_id and lower(pm.to_name) = lower(v_s.username)
     and lower(pm.from_name) = lower(p_with) and not pm.is_read;
  return query
    select * from (
      select m.id, m.from_name, m.content, m.created_at from private_messages m
       where m.room_id = v_s.room_id
         and ((lower(m.from_name) = lower(v_s.username) and lower(m.to_name) = lower(p_with))
           or (lower(m.to_name) = lower(v_s.username) and lower(m.from_name) = lower(p_with)))
       order by m.created_at desc limit 100) x
    order by x.created_at;
end $$;

create or replace function pm_inbox(p_token uuid)
returns table(peer text, last_content text, last_at timestamptz, unread int)
language plpgsql stable security definer set search_path = public as $$
declare v_s room_sessions%rowtype;
begin
  v_s := _sess(p_token);
  return query
    select p.peer,
           (select m2.content from private_messages m2
             where m2.room_id = v_s.room_id
               and ((lower(m2.from_name) = lower(v_s.username) and lower(m2.to_name) = lower(p.peer))
                 or (lower(m2.to_name) = lower(v_s.username) and lower(m2.from_name) = lower(p.peer)))
             order by m2.created_at desc limit 1),
           p.last_at,
           (select count(*)::int from private_messages m3
             where m3.room_id = v_s.room_id and lower(m3.to_name) = lower(v_s.username)
               and lower(m3.from_name) = lower(p.peer) and not m3.is_read)
      from (select case when lower(m.from_name) = lower(v_s.username) then m.to_name else m.from_name end as peer,
                   max(m.created_at) as last_at
              from private_messages m
             where m.room_id = v_s.room_id
               and (lower(m.from_name) = lower(v_s.username) or lower(m.to_name) = lower(v_s.username))
             group by 1) p
     order by p.last_at desc limit 50;
end $$;

-- ---------- 10. التصويت على الطرد ----------
create or replace function vote_start(p_token uuid, p_username text)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_t room_sessions%rowtype;
begin
  v_s := _sess(p_token);
  v_t := _mod_target(v_s, p_username, 'kick');
  if exists (select 1 from room_votes v where v.room_id = v_s.room_id and not v.done and v.ends_at > now()) then
    raise exception 'يوجد تصويت جارٍ الآن';
  end if;
  insert into room_votes(room_id, target, started_by, ends_at) values (v_s.room_id, v_t.username, v_s.username, now() + interval '60 seconds');
  insert into room_messages(room_id, sender_name, sender_role, sender_avatar, content)
  values (v_s.room_id, v_s.username, 'system_vote', '🗳️', '🗳️ بدأ تصويت لطرد ' || v_t.username);
  perform _log(v_s.room_id, 'vote', v_s.username, v_t.username);
end $$;

create or replace function vote_status(p_token uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v room_votes%rowtype;
begin
  v_s := _sess(p_token);
  select * into v from room_votes x where x.room_id = v_s.room_id and not x.done and x.ends_at > now()
   order by x.ends_at desc limit 1;
  if not found then return null; end if;
  return jsonb_build_object('id', v.id, 'target', v.target, 'started_by', v.started_by, 'ends_at', v.ends_at,
    'yes', coalesce(array_length(v.yes, 1), 0), 'no', coalesce(array_length(v.no, 1), 0),
    'mine', case when lower(v_s.username) = any (select lower(u) from unnest(v.yes) u) then 'yes'
                 when lower(v_s.username) = any (select lower(u) from unnest(v.no) u) then 'no' else null end);
end $$;

create or replace function vote_cast(p_token uuid, p_id uuid, p_yes boolean)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v room_votes%rowtype; v_n int;
begin
  v_s := _sess(p_token);
  select * into v from room_votes where id = p_id and room_id = v_s.room_id and not done and ends_at > now() for update;
  if not found then raise exception 'انتهى التصويت'; end if;
  if lower(v_s.username) = lower(v.target) then raise exception 'لا يمكنك التصويت على نفسك'; end if;
  if p_yes then
    update room_votes set yes = array_append(array_remove(yes, v_s.username), v_s.username), no = array_remove(no, v_s.username) where id = v.id;
  else
    update room_votes set no = array_append(array_remove(no, v_s.username), v_s.username), yes = array_remove(yes, v_s.username) where id = v.id;
  end if;
  select * into v from room_votes where id = p_id;
  select count(*) into v_n from room_sessions s
   where s.room_id = v_s.room_id and s.last_seen > now() - interval '2 minutes' and lower(s.username) <> lower(v.target);
  if coalesce(array_length(v.yes, 1), 0) >= 2 and coalesce(array_length(v.yes, 1), 0) * 2 > v_n then
    update room_votes set done = true where id = v.id;
    delete from room_sessions where room_id = v_s.room_id and lower(username) = lower(v.target);
    insert into room_messages(room_id, sender_name, sender_role, sender_avatar, content)
    values (v_s.room_id, 'system', 'system_vote', '🗳️', '🗳️ نجح التصويت وتم طرد ' || v.target);
    perform _log(v_s.room_id, 'kick', 'تصويت', v.target);
  elsif coalesce(array_length(v.no, 1), 0) * 2 >= v_n and coalesce(array_length(v.no, 1), 0) > 0 then
    update room_votes set done = true where id = v.id;
  end if;
end $$;

-- ---------- 11. صلاحيات التنفيذ (العميل ينادي هذه فقط) ----------
revoke all on function ban_user(uuid, text), room_bans_list(uuid), room_unban(uuid, uuid), mute_user(uuid, text, int),
  warn_user(uuid, text, text), public_message(uuid, text), user_info(uuid, text), report_user(uuid, text, text),
  room_info(uuid), room_settings_save(uuid, text, boolean, boolean), room_log_list(uuid, text),
  pm_send(uuid, text, text), pm_list(uuid, text), pm_inbox(uuid), vote_start(uuid, text), vote_status(uuid),
  vote_cast(uuid, uuid, boolean), room_account_toggle_lock(uuid, uuid) from public;
grant execute on function ban_user(uuid, text), room_bans_list(uuid), room_unban(uuid, uuid), mute_user(uuid, text, int),
  warn_user(uuid, text, text), public_message(uuid, text), user_info(uuid, text), report_user(uuid, text, text),
  room_info(uuid), room_settings_save(uuid, text, boolean, boolean), room_log_list(uuid, text),
  pm_send(uuid, text, text), pm_list(uuid, text), pm_inbox(uuid), vote_start(uuid, text), vote_status(uuid),
  vote_cast(uuid, uuid, boolean), room_account_toggle_lock(uuid, uuid) to anon, authenticated;
