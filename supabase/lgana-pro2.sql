-- =====================================================================
--  عرب شات — تحديثات الإدارة والمايك والصوتيات
--   * مسح النص للجميع للمشرفين (أصحاب اللون) فقط
--   * اسم الغرفة للدعم الفني فقط (لوحة المالك) — اعدادات الغرفة بدون اسم
--   * عداد وقت المايك + تجديد الوقت + سحب من المايك
--   * رسائل "انضم X للغرفة" و "غادر X الغرفة"
--   * منع أي شخص من مراسلتك خاص
--  شغّله مرة واحدة بعد lgana-pro.sql (بدون حذف بيانات)
-- =====================================================================

-- ---------- 1. أعمدة وجداول ----------
alter table rooms         add column if not exists mic_seconds   int default 120;   -- 0 = بدون حد
alter table room_sessions add column if not exists left_notified boolean default false;

create table if not exists room_mic (
  room_id    uuid references rooms(id) on delete cascade primary key,
  holder     text not null,
  started_at timestamptz default now(),
  expires_at timestamptz
);
create table if not exists pm_blocks (
  room_id uuid references rooms(id) on delete cascade not null,
  blocker text not null,
  blocked text not null,
  primary key (room_id, blocker, blocked)
);
alter table room_mic  enable row level security;
alter table pm_blocks enable row level security;

create or replace function _is_owner(p_name text)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from owners o where lower(o.username) = lower(p_name));
$$;
revoke execute on function _is_owner(text) from public, anon, authenticated;

-- ---------- 2. رسائل الانضمام والمغادرة ----------
create or replace function _trg_session_join()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not _is_owner(new.username) then
    insert into room_messages(room_id, sender_name, sender_role, sender_avatar, content)
    values (new.room_id, new.username, 'system_join', '👋', 'انضم ' || new.username || ' للغرفة');
  end if;
  return new;
end $$;

create or replace function _trg_session_leave()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.last_seen > now() - interval '12 hours'
     and not coalesce(old.left_notified, false)
     and not _is_owner(old.username)
     and exists (select 1 from rooms r where r.id = old.room_id) then
    insert into room_messages(room_id, sender_name, sender_role, sender_avatar, content)
    values (old.room_id, old.username, 'system_leave', '🚪', 'غادر ' || old.username || ' الغرفة');
  end if;
  return old;
end $$;

drop trigger if exists trg_session_join on room_sessions;
create trigger trg_session_join after insert on room_sessions
  for each row execute function _trg_session_join();
drop trigger if exists trg_session_leave on room_sessions;
create trigger trg_session_leave after delete on room_sessions
  for each row execute function _trg_session_leave();

-- من أغلق التطبيق بدون "خروج": يُعلن غيابه بعد دقيقتين (ويرجع "انضم" لو عاد)
drop function if exists room_online(uuid);
create or replace function room_online(p_room uuid)
returns table(username text, role text, avatar text, status text)
language plpgsql security definer set search_path = public as $$
begin
  with u as (
    update room_sessions s set left_notified = true
     where s.room_id = p_room
       and s.last_seen < now() - interval '2 minutes'
       and s.last_seen > now() - interval '12 hours'
       and not coalesce(s.left_notified, false)
    returning s.room_id as rid, s.username as uname)
  insert into room_messages(room_id, sender_name, sender_role, sender_avatar, content)
  select u.rid, u.uname, 'system_leave', '🚪', 'غادر ' || u.uname || ' الغرفة'
    from u where not _is_owner(u.uname);

  return query
    select s.username, s.role, s.avatar, s.status
      from room_sessions s
     where s.room_id = p_room and s.last_seen > now() - interval '2 minutes'
     order by _role_rank(s.role), s.username;
end $$;

create or replace function heartbeat(p_token uuid)
returns boolean
language plpgsql security definer set search_path = public as $$
declare v room_sessions%rowtype;
begin
  select * into v from room_sessions where token = p_token and last_seen > now() - interval '12 hours';
  if not found then return false; end if;
  update room_sessions set last_seen = now(), left_notified = false where token = p_token;
  if coalesce(v.left_notified, false) and not _is_owner(v.username) then
    insert into room_messages(room_id, sender_name, sender_role, sender_avatar, content)
    values (v.room_id, v.username, 'system_join', '👋', 'انضم ' || v.username || ' للغرفة');
  end if;
  return true;
end $$;

-- ---------- 3. مسح النص للجميع: للمشرفين (أصحاب الألوان) فقط ----------
create or replace function clear_chat(p_token uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype;
begin
  v_s := _sess(p_token);
  if not (v_s.role in ('master', 'master_f', 's_admin', 'admin') or _is_owner(v_s.username))
     or not _perm(v_s.room_id, v_s.username, v_s.role, 'clear_chat') then
    raise exception 'مسح النص للجميع للمشرفين فقط';
  end if;
  delete from room_messages where room_id = v_s.room_id;
  insert into room_messages(room_id, sender_name, sender_role, sender_avatar, content)
  values (v_s.room_id, v_s.username, 'system_clear', '🧹', 'تم مسح الدردشة بواسطة ' || v_s.username);
  perform _log(v_s.room_id, 'clear', v_s.username, null);
end $$;

create or replace function my_permissions(p_token uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_res jsonb := '{}'::jsonb; v_main boolean; k text; v_ok boolean;
begin
  v_s := _sess(p_token);
  foreach k in array _perm_keys() loop
    v_ok := _perm(v_s.room_id, v_s.username, v_s.role, k);
    if k = 'clear_chat' and not (v_s.role in ('master', 'master_f', 's_admin', 'admin') or _is_owner(v_s.username)) then
      v_ok := false;
    end if;
    v_res := v_res || jsonb_build_object(k, v_ok);
  end loop;
  v_main := _is_owner(v_s.username)
         or exists (select 1 from room_accounts a
                     where a.room_id = v_s.room_id and lower(a.username) = lower(v_s.username) and a.is_main);
  return jsonb_build_object('role', v_s.role, 'is_main', v_main, 'perms', v_res);
end $$;

-- ---------- 4. اعدادات الغرفة (بدون الاسم) + معلوماتها ----------
drop function if exists room_settings_save(uuid, text, boolean, boolean);
create or replace function room_settings_save(p_token uuid, p_guest_chat boolean, p_guest_mic boolean, p_mic_seconds int)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype;
begin
  v_s := _sess(p_token);
  if not _perm(v_s.room_id, v_s.username, v_s.role, 'room_settings') then raise exception 'لا تملك صلاحية اعدادات الغرفة'; end if;
  if p_mic_seconds < 0 or p_mic_seconds > 3600 then raise exception 'وقت المايك من 0 إلى 3600 ثانية'; end if;
  update rooms set allow_guest_chat = coalesce(p_guest_chat, true), allow_guest_mic = coalesce(p_guest_mic, true),
                   mic_seconds = p_mic_seconds
   where id = v_s.room_id;
  perform _log(v_s.room_id, 'accounts', v_s.username, null, 'تعديل اعدادات الغرفة');
end $$;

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
    'mic_seconds', coalesce(v_r.mic_seconds, 120),
    'limits', jsonb_build_object('member', coalesce(v_r.lim_member, 15), 'admin', coalesce(v_r.lim_admin, 15),
                                 's_admin', coalesce(v_r.lim_sadmin, 15), 'master', coalesce(v_r.lim_master, 25)),
    'counts', jsonb_build_object(
      'member',  (select count(*) from room_accounts a where a.room_id = v_s.room_id and a.role = 'member'),
      'admin',   (select count(*) from room_accounts a where a.room_id = v_s.room_id and a.role = 'admin'),
      's_admin', (select count(*) from room_accounts a where a.room_id = v_s.room_id and a.role = 's_admin'),
      'master',  (select count(*) from room_accounts a where a.room_id = v_s.room_id and a.role in ('master', 'master_f'))));
end $$;

-- ---------- 5. وقت المايك ----------
-- تُنادى من سيرفر الصوت بعد نجاح الأخذ/التنزيل في LiveKit
create or replace function mic_taken(p_token uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_sec int;
begin
  v_s := _sess(p_token);
  select coalesce(r.mic_seconds, 120) into v_sec from rooms r where r.id = v_s.room_id;
  insert into room_mic(room_id, holder, started_at, expires_at)
  values (v_s.room_id, v_s.username, now(), case when v_sec > 0 then now() + make_interval(secs => v_sec) end)
  on conflict (room_id) do update
    set holder = excluded.holder, started_at = excluded.started_at, expires_at = excluded.expires_at;
end $$;

create or replace function mic_released(p_token uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype;
begin
  v_s := _sess(p_token);
  delete from room_mic where room_id = v_s.room_id and lower(holder) = lower(v_s.username);
end $$;

-- سحب من المايك (للمشرفين)
create or replace function mic_clear(p_token uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_h text;
begin
  v_s := _sess(p_token);
  if not _perm(v_s.room_id, v_s.username, v_s.role, 'mic_control') then raise exception 'لا تملك صلاحية التحكم بالمايك'; end if;
  delete from room_mic where room_id = v_s.room_id returning holder into v_h;
  if v_h is not null then perform _log(v_s.room_id, 'kick', v_s.username, v_h, 'سحب من المايك'); end if;
end $$;

-- تجديد وقت المايك (للمشرفين) لو كان مفتوحاً
create or replace function mic_renew(p_token uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_sec int; v_n int;
begin
  v_s := _sess(p_token);
  if not _perm(v_s.room_id, v_s.username, v_s.role, 'mic_control') then raise exception 'لا تملك صلاحية التحكم بالمايك'; end if;
  select coalesce(r.mic_seconds, 120) into v_sec from rooms r where r.id = v_s.room_id;
  if v_sec <= 0 then return; end if;
  update room_mic set expires_at = now() + make_interval(secs => v_sec) where room_id = v_s.room_id;
  get diagnostics v_n = row_count;
  if v_n = 0 then raise exception 'لا أحد على المايك'; end if;
end $$;

-- حالة المايك: من عليه وكم بقي من الوقت
create or replace function mic_state(p_token uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_s room_sessions%rowtype; m room_mic%rowtype; v_sec int;
begin
  v_s := _sess(p_token);
  select coalesce(r.mic_seconds, 120) into v_sec from rooms r where r.id = v_s.room_id;
  select * into m from room_mic where room_id = v_s.room_id;
  if not found
     or not exists (select 1 from room_sessions s where s.room_id = v_s.room_id and lower(s.username) = lower(m.holder)
                       and s.last_seen > now() - interval '2 minutes') then
    return jsonb_build_object('holder', null, 'left', null, 'total', v_sec);
  end if;
  return jsonb_build_object('holder', m.holder, 'total', v_sec,
    'left', case when m.expires_at is null then null else greatest(0, ceil(extract(epoch from (m.expires_at - now()))))::int end);
end $$;

-- أي عميل يلاحظ انتهاء الوقت ينادي هذه؛ ترجع اسم من يجب إنزاله (مرة واحدة) أو null
create or replace function mic_expired(p_token uuid)
returns text
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_h text;
begin
  v_s := _sess(p_token);
  delete from room_mic where room_id = v_s.room_id and expires_at is not null and expires_at <= now()
  returning holder into v_h;
  return v_h;
end $$;

-- ---------- 6. منع الرسائل الخاصة ----------
create or replace function pm_block(p_token uuid, p_username text, p_block boolean)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype;
begin
  v_s := _sess(p_token);
  if lower(p_username) = lower(v_s.username) then raise exception 'لا يمكنك منع نفسك'; end if;
  if p_block then
    insert into pm_blocks(room_id, blocker, blocked) values (v_s.room_id, lower(v_s.username), lower(p_username))
    on conflict do nothing;
  else
    delete from pm_blocks where room_id = v_s.room_id and blocker = lower(v_s.username) and blocked = lower(p_username);
  end if;
end $$;

create or replace function pm_blocks_list(p_token uuid)
returns table(username text)
language plpgsql stable security definer set search_path = public as $$
declare v_s room_sessions%rowtype;
begin
  v_s := _sess(p_token);
  return query select b.blocked from pm_blocks b where b.room_id = v_s.room_id and b.blocker = lower(v_s.username) order by 1;
end $$;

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
  if exists (select 1 from pm_blocks b where b.room_id = v_s.room_id
                and b.blocker = lower(p_to) and b.blocked = lower(v_s.username)) then
    raise exception 'هذا المستخدم لا يستقبل رسائل منك';
  end if;
  insert into private_messages(room_id, from_name, to_name, content) values (v_s.room_id, v_s.username, p_to, v_text);
end $$;

-- صندوق الوارد: يخفي من منعتهم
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
     where not exists (select 1 from pm_blocks b where b.room_id = v_s.room_id
                         and b.blocker = lower(v_s.username) and b.blocked = lower(p.peer))
     order by p.last_at desc limit 50;
end $$;

-- ---------- 7. صلاحيات التنفيذ ----------
revoke all on function room_settings_save(uuid, boolean, boolean, int), mic_taken(uuid), mic_released(uuid),
  mic_clear(uuid), mic_renew(uuid), mic_state(uuid), mic_expired(uuid), pm_block(uuid, text, boolean),
  pm_blocks_list(uuid) from public;
grant execute on function room_settings_save(uuid, boolean, boolean, int), mic_taken(uuid), mic_released(uuid),
  mic_clear(uuid), mic_renew(uuid), mic_state(uuid), mic_expired(uuid), pm_block(uuid, text, boolean),
  pm_blocks_list(uuid) to anon, authenticated;
