-- =====================================================================
--  إدارة حسابات الغرفة بواسطة الماستر الأساسي
--  - رتبة جديدة: ماستر (بنت)  master_f
--  - الماستر الأساسي (is_main) يضيف أعضاء ويرقّيهم أدمن / سوبر أدمن / ماستر
--  - صلاحيات تفصيلية لكل حساب، تُفرض من السيرفر
--  شغّله مرة واحدة بعد lgana-ui.sql (بدون حذف بيانات)
-- =====================================================================

-- 1. الرتب + الماستر الأساسي
alter table room_accounts drop constraint if exists room_accounts_role_check;
alter table room_accounts
  add constraint room_accounts_role_check
  check (role in ('master', 'master_f', 's_admin', 'admin', 'member'));

alter table room_accounts add column if not exists is_main boolean default false;
-- أي ماستر موجود حالياً يصبح أساسياً (حتى لا تفقد الغرف مديرها)
update room_accounts set is_main = true where role in ('master', 'master_f') and is_main is not true;

-- 2. ترتيب الرتب
create or replace function _role_rank(p_role text)
returns int
language sql immutable set search_path = public as $$
  select case p_role when 'master' then 0 when 'master_f' then 0 when 's_admin' then 1 when 'admin' then 2
                     when 'member' then 3 when 'registered' then 4 else 5 end;
$$;
revoke execute on function _role_rank(text) from public, anon, authenticated;

-- 3. فحص الصلاحية (داخلي): المالك والماستر الأساسي = كل الصلاحيات، والباقي من permissions
create or replace function _perm(p_room uuid, p_username text, p_role text, p_key text)
returns boolean
language plpgsql stable security definer set search_path = public as $$
declare v_acc room_accounts%rowtype;
begin
  if exists (select 1 from owners o where lower(o.username) = lower(p_username)) then return true; end if;
  if p_role in ('guest', 'registered') then return false; end if;
  select * into v_acc from room_accounts a
   where a.room_id = p_room and lower(a.username) = lower(p_username);
  if not found or v_acc.is_locked then return false; end if;
  if v_acc.is_main then return true; end if;
  return coalesce((v_acc.permissions ->> p_key)::boolean, false);
end $$;
revoke execute on function _perm(uuid, text, text, text) from public, anon, authenticated;

-- الصلاحية المطلوبة لإدارة كل رتبة
create or replace function _manage_key(p_role text)
returns text
language sql immutable set search_path = public as $$
  select case p_role when 'member' then 'manage_member' when 'admin' then 'manage_admin'
                     when 's_admin' then 'manage_sadmin' when 'master' then 'manage_master'
                     when 'master_f' then 'manage_master' else 'manage_master' end;
$$;
revoke execute on function _manage_key(text) from public, anon, authenticated;

-- 4. صلاحياتي في الغرفة (تعرفها الواجهة لإظهار الأزرار)
create or replace function my_permissions(p_token uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_res jsonb := '{}'::jsonb; v_main boolean; k text;
  v_keys text[] := array['kick','clear_chat','mic_control','manage_accounts','manage_member','manage_admin','manage_sadmin','manage_master'];
begin
  select * into v_s from room_sessions where token = p_token and last_seen > now() - interval '12 hours';
  if not found then raise exception 'انتهت الجلسة، سجّل الدخول من جديد'; end if;
  foreach k in array v_keys loop
    v_res := v_res || jsonb_build_object(k, _perm(v_s.room_id, v_s.username, v_s.role, k));
  end loop;
  v_main := exists (select 1 from owners o where lower(o.username) = lower(v_s.username))
         or exists (select 1 from room_accounts a
                     where a.room_id = v_s.room_id and lower(a.username) = lower(v_s.username) and a.is_main);
  return jsonb_build_object('role', v_s.role, 'is_main', v_main, 'perms', v_res);
end $$;

-- 5. قائمة حسابات الغرفة
create or replace function room_accounts_list(p_token uuid)
returns table(id uuid, username text, role text, is_locked boolean, is_main boolean, permissions jsonb)
language plpgsql stable security definer set search_path = public as $$
declare v_s room_sessions%rowtype;
begin
  select * into v_s from room_sessions where token = p_token and last_seen > now() - interval '12 hours';
  if not found then raise exception 'انتهت الجلسة، سجّل الدخول من جديد'; end if;
  if not _perm(v_s.room_id, v_s.username, v_s.role, 'manage_accounts') then
    raise exception 'لا تملك صلاحية ادارة الحسابات';
  end if;
  return query
    select a.id, a.username, a.role, a.is_locked, coalesce(a.is_main, false), a.permissions
      from room_accounts a where a.room_id = v_s.room_id
     order by _role_rank(a.role), a.username;
end $$;

-- 6. إضافة / تعديل حساب
create or replace function room_account_save(
  p_token uuid, p_username text, p_password text, p_role text, p_locked boolean, p_permissions jsonb)
returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_s room_sessions%rowtype; v_name text := trim(coalesce(p_username, ''));
  v_exist room_accounts%rowtype; v_perms jsonb := '{}'::jsonb; k text;
  v_keys text[] := array['kick','clear_chat','mic_control','manage_accounts','manage_member','manage_admin','manage_sadmin','manage_master'];
begin
  select * into v_s from room_sessions where token = p_token and last_seen > now() - interval '12 hours';
  if not found then raise exception 'انتهت الجلسة، سجّل الدخول من جديد'; end if;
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
  if found then
    if coalesce(v_exist.is_main, false) then raise exception 'لا يمكن تعديل الماستر الأساسي'; end if;
    if lower(v_exist.username) = lower(v_s.username) then raise exception 'لا يمكنك تعديل حسابك'; end if;
    if not _perm(v_s.room_id, v_s.username, v_s.role, _manage_key(v_exist.role)) then
      raise exception 'لا تملك صلاحية تعديل هذا الحساب';
    end if;
  end if;

  -- لا يمكن منح صلاحية لا تملكها أنت
  foreach k in array v_keys loop
    v_perms := v_perms || jsonb_build_object(k,
      coalesce((p_permissions ->> k)::boolean, false) and _perm(v_s.room_id, v_s.username, v_s.role, k));
  end loop;

  if found then
    update room_accounts
       set role = p_role, is_locked = coalesce(p_locked, false), permissions = v_perms,
           password_hash = case when length(coalesce(p_password, '')) > 0
                                then crypt(p_password, gen_salt('bf')) else password_hash end
     where id = v_exist.id;
  else
    if length(coalesce(p_password, '')) < 6 then raise exception 'كلمة المرور 6 أحرف على الأقل'; end if;
    insert into room_accounts(room_id, username, password_hash, role, is_locked, permissions, is_main)
    values (v_s.room_id, v_name, crypt(p_password, gen_salt('bf')), p_role, coalesce(p_locked, false), v_perms, false);
  end if;
end $$;

-- 7. حذف حساب
create or replace function room_account_delete(p_token uuid, p_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_t room_accounts%rowtype;
begin
  select * into v_s from room_sessions where token = p_token and last_seen > now() - interval '12 hours';
  if not found then raise exception 'انتهت الجلسة، سجّل الدخول من جديد'; end if;
  if not _perm(v_s.room_id, v_s.username, v_s.role, 'manage_accounts') then
    raise exception 'لا تملك صلاحية ادارة الحسابات';
  end if;
  select * into v_t from room_accounts where id = p_id and room_id = v_s.room_id;
  if not found then raise exception 'الحساب غير موجود'; end if;
  if coalesce(v_t.is_main, false) then raise exception 'لا يمكن حذف الماستر الأساسي'; end if;
  if lower(v_t.username) = lower(v_s.username) then raise exception 'لا يمكنك حذف حسابك'; end if;
  if not _perm(v_s.room_id, v_s.username, v_s.role, _manage_key(v_t.role)) then
    raise exception 'لا تملك صلاحية حذف هذا الحساب';
  end if;
  delete from room_sessions where room_id = v_s.room_id and lower(username) = lower(v_t.username);
  delete from room_accounts where id = v_t.id;
end $$;

-- 8. الطرد ومسح الدردشة صارت بالصلاحيات
create or replace function kick_user(p_token uuid, p_username text)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_t room_sessions%rowtype;
begin
  select * into v_s from room_sessions where token = p_token and last_seen > now() - interval '12 hours';
  if not found then raise exception 'انتهت الجلسة، سجّل الدخول من جديد'; end if;
  if not _perm(v_s.room_id, v_s.username, v_s.role, 'kick') then raise exception 'لا تملك صلاحية الطرد'; end if;
  select * into v_t from room_sessions
   where room_id = v_s.room_id and lower(username) = lower(p_username);
  if not found then return; end if;
  if _role_rank(v_t.role) <= _role_rank(v_s.role) then raise exception 'لا يمكنك طرد هذا المستخدم'; end if;
  delete from room_sessions where token = v_t.token;
end $$;

create or replace function clear_chat(p_token uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype;
begin
  select * into v_s from room_sessions where token = p_token and last_seen > now() - interval '12 hours';
  if not found then raise exception 'انتهت الجلسة، سجّل الدخول من جديد'; end if;
  if not _perm(v_s.room_id, v_s.username, v_s.role, 'clear_chat') then
    raise exception 'لا تملك صلاحية مسح الدردشة';
  end if;
  delete from room_messages where room_id = v_s.room_id;
  insert into room_messages(room_id, sender_name, sender_role, sender_avatar, content)
  values (v_s.room_id, v_s.username, 'system_clear', '🧹', 'تم مسح الدردشة بواسطة ' || v_s.username);
end $$;

-- 9. إنزال شخص من المايك يعتمد على صلاحية mic_control
create or replace function session_info(p_token uuid)
returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'room_id', s.room_id, 'username', s.username, 'role', s.role, 'avatar', s.avatar,
    'allow_guest_mic', r.allow_guest_mic, 'mic_seats', coalesce(r.mic_seats, 1),
    'can_drop', _perm(s.room_id, s.username, s.role, 'mic_control'))
  from room_sessions s
  join rooms r on r.id = s.room_id
  where s.token = p_token and s.last_seen > now() - interval '12 hours';
$$;

-- 10. لوحة المالك: تدعم ماستر (بنت) وتحديد الماستر الأساسي
drop function if exists admin_save_account(uuid, uuid, text, text, text, boolean);
create or replace function admin_save_account(
  p_token uuid, p_room uuid, p_username text, p_password text, p_role text, p_locked boolean,
  p_main boolean default false)
returns void
language plpgsql security definer set search_path = public, extensions as $$
declare v_name text := trim(p_username);
begin
  perform _owner_check(p_token);
  if length(v_name) < 2 or length(v_name) > 24 then raise exception 'الاسم من 2 إلى 24 حرفاً'; end if;
  if p_role not in ('master', 'master_f', 's_admin', 'admin', 'member') then raise exception 'رتبة غير صحيحة'; end if;
  if exists (select 1 from owners o where lower(o.username) = lower(v_name)) then
    raise exception 'هذا الاسم محجوز للمالك';
  end if;
  if exists (select 1 from room_accounts a where a.room_id = p_room and lower(a.username) = lower(v_name)) then
    update room_accounts
       set role = p_role, is_locked = coalesce(p_locked, false), is_main = coalesce(p_main, false),
           password_hash = case when length(coalesce(p_password, '')) > 0
                                then crypt(p_password, gen_salt('bf')) else password_hash end
     where room_id = p_room and lower(username) = lower(v_name);
  else
    if length(coalesce(p_password, '')) < 6 then raise exception 'كلمة المرور 6 أحرف على الأقل'; end if;
    insert into room_accounts(room_id, username, password_hash, role, is_locked, is_main)
    values (p_room, v_name, crypt(p_password, gen_salt('bf')), p_role, coalesce(p_locked, false), coalesce(p_main, false));
  end if;
end $$;
