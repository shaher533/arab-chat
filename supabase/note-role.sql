-- =====================================================================
--  رتبة «نوت» — برتقالية، بصلاحيات الماستر جوه الغرفة
--  شغّل الملف ده في Supabase → SQL Editor → New query → Run (مرة واحدة)
-- =====================================================================

-- 1) السماح بالرتبة الجديدة في جدول الحسابات
do $$
declare c record;
begin
  for c in
    select conname
      from pg_constraint
     where conrelid = 'public.room_accounts'::regclass
       and contype = 'c'
       and pg_get_constraintdef(oid) ilike '%role%'
  loop
    execute format('alter table public.room_accounts drop constraint %I', c.conname);
  end loop;

  alter table public.room_accounts
    add constraint room_accounts_role_check
    check (role in ('master', 'master_f', 's_admin', 'admin', 'member', 'registered', 'note'));
end $$;

-- 2) ترتيب الرتبة: نوت زي الماستر
create or replace function _role_rank(p_role text)
returns int
language sql immutable set search_path = public as $$
  select case p_role when 'master' then 0 when 'master_f' then 0 when 'note' then 0
                     when 's_admin' then 1 when 'admin' then 2
                     when 'member' then 3 when 'registered' then 4 else 5 end;
$$;
revoke execute on function _role_rank(text) from public, anon, authenticated;

-- 3) مين يقدر يدير رتبة نوت: اللي عنده manage_master
create or replace function _manage_key(p_role text)
returns text
language sql immutable set search_path = public as $$
  select case p_role when 'member' then 'manage_member' when 'admin' then 'manage_admin'
                     when 's_admin' then 'manage_sadmin' when 'master' then 'manage_master'
                     when 'master_f' then 'manage_master' when 'note' then 'manage_master'
                     else 'manage_master' end;
$$;
revoke execute on function _manage_key(text) from public, anon, authenticated;

-- 4) فحص الصلاحية (داخلي): لازم manage_master في غرفتك
create or replace function _note_guard(p_token uuid)
returns room_sessions
language plpgsql stable security definer set search_path = public as $$
declare v_s room_sessions%rowtype;
begin
  select * into v_s
    from room_sessions
   where token = p_token and last_seen > now() - interval '12 hours';
  if not found then
    raise exception 'انتهت الجلسة، سجّل الدخول من جديد';
  end if;
  if not _perm(v_s.room_id, v_s.username, v_s.role, 'manage_master') then
    raise exception 'ادارة النوت للماستر بس';
  end if;
  return v_s;
end $$;
revoke execute on function _note_guard(uuid) from public, anon, authenticated;

-- 5) قايمة النوتات (كل الغرف)
create or replace function note_list(p_token uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_out jsonb;
begin
  perform _note_guard(p_token);

  select coalesce(jsonb_agg(jsonb_build_object(
           'id',        a.id,
           'username',  a.username,
           'room_id',   a.room_id,
           'room_name', coalesce(r.name, ''),
           'is_locked', coalesce(a.is_locked, false)
         ) order by r.name, a.username), '[]'::jsonb)
    into v_out
    from room_accounts a
    left join rooms r on r.id = a.room_id
   where a.role = 'note';

  return v_out;
end $$;
grant execute on function note_list(uuid) to anon, authenticated;

-- 6) إنشاء نوت جديد أو تعديله (نقل غرفة / تغيير كلمة المرور)
--    p_id فاضي = إنشاء جديد. كلمة المرور يكتبها الماستر بنفسه (مفيش توليد تلقائي).
create or replace function note_save(
  p_token    uuid,
  p_username text,
  p_password text default null,
  p_room     uuid default null,
  p_id       uuid default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_s    room_sessions%rowtype;
  v_name text;
  v_room uuid;
  v_old  uuid;
  v_perms jsonb := jsonb_build_object(
    'ban', true, 'stop', true, 'kick', true, 'mic_control', true, 'clear_chat', true,
    'public_msg', true, 'unban', true, 'exit_log', true, 'manage_accounts', true,
    'manage_member', true, 'manage_admin', true, 'manage_sadmin', true,
    'manage_master', true, 'room_settings', true, 'sup_reports', true);
begin
  v_s := _note_guard(p_token);

  v_name := trim(coalesce(p_username, ''));
  if length(v_name) < 2 or length(v_name) > 24 then
    raise exception 'اسم النوت لازم يكون من 2 لـ 24 حرف';
  end if;

  v_room := coalesce(p_room, v_s.room_id);
  if not exists (select 1 from rooms where id = v_room) then
    raise exception 'الغرفة مش موجودة';
  end if;

  if p_id is null then
    if coalesce(trim(p_password), '') = '' then
      raise exception 'اكتب كلمة المرور بنفسك';
    end if;
    if length(p_password) < 4 then
      raise exception 'كلمة المرور قصيرة (4 حروف على الأقل)';
    end if;

    begin
      insert into room_accounts(room_id, username, password_hash, role, permissions, is_locked)
      values (v_room, v_name, crypt(p_password, gen_salt('bf')), 'note', v_perms, false);
    exception when unique_violation then
      raise exception 'فيه حساب بنفس الاسم في الغرفة دي';
    end;
  else
    select room_id into v_old from room_accounts where id = p_id and role = 'note';
    if not found then
      raise exception 'الحساب مش موجود أو مش نوت';
    end if;

    begin
      update room_accounts set room_id = v_room, username = v_name where id = p_id;
    exception when unique_violation then
      raise exception 'فيه حساب بنفس الاسم في الغرفة دي';
    end;

    if coalesce(trim(p_password), '') <> '' then
      if length(p_password) < 4 then
        raise exception 'كلمة المرور قصيرة (4 حروف على الأقل)';
      end if;
      update room_accounts set password_hash = crypt(p_password, gen_salt('bf')) where id = p_id;
    end if;

    -- لو اتنقل لغرفة تانية: جلساته القديمة تتقفل
    if v_old is distinct from v_room then
      delete from room_sessions
       where room_id = v_old and lower(username) = lower(v_name);
    end if;
  end if;

  return note_list(p_token);
end $$;
grant execute on function note_save(uuid, text, text, uuid, uuid) to anon, authenticated;

-- 7) مسح النوت نهائي (ومعاه جلساته)
create or replace function note_delete(p_token uuid, p_id uuid)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_acc room_accounts%rowtype;
begin
  perform _note_guard(p_token);

  select * into v_acc from room_accounts where id = p_id and role = 'note';
  if not found then
    raise exception 'الحساب مش موجود أو مش نوت';
  end if;

  delete from room_sessions
   where room_id = v_acc.room_id and lower(username) = lower(v_acc.username);
  delete from room_accounts where id = p_id;

  return note_list(p_token);
end $$;
grant execute on function note_delete(uuid, uuid) to anon, authenticated;
