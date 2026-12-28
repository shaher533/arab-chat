-- =====================================================================
--  migration: قواعد الأسماء داخل الغرفة + ثيم الغرفة (الماستر)
--  شغّله في Supabase بعد schema.sql
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) حجز الأسماء: داخل الغرفة فقط (مش على مستوى الموقع)
--    قبل كده أي اسم موجود في room_accounts في أي غرفة كان بيتمنع عالميًا.
-- ---------------------------------------------------------------------
create or replace function guest_join(p_room uuid, p_name text, p_avatar text default '👤')
returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_name text := trim(p_name); v_s room_sessions%rowtype;
begin
  if length(v_name) < 2 or length(v_name) > 24 then
    raise exception 'الاسم يجب أن يكون من 2 إلى 24 حرفاً';
  end if;
  perform _assert_room_open(p_room);

  -- محجوز فقط لو الاسم لحساب مسجّل في نفس الغرفة دي
  if exists (select 1 from room_accounts a
              where a.room_id = p_room and lower(a.username) = lower(v_name)) then
    raise exception 'هذا الاسم مستخدم في الغرفة، اختر اسماً آخر';
  end if;

  -- أو مستخدم الآن في نفس الغرفة
  if exists (select 1 from room_sessions s
              where s.room_id = p_room and lower(s.username) = lower(v_name)
                and s.last_seen > now() - interval '2 minutes') then
    raise exception 'هذا الاسم مستخدم في الغرفة';
  end if;

  delete from room_sessions s where s.room_id = p_room and lower(s.username) = lower(v_name);
  insert into room_sessions(room_id, username, role, avatar)
  values (p_room, v_name, 'guest', left(coalesce(p_avatar, '👤'), 8))
  returning * into v_s;
  return jsonb_build_object('token', v_s.token, 'username', v_s.username, 'role', v_s.role, 'avatar', v_s.avatar);
end $$;

-- ---------------------------------------------------------------------
-- 2) ثيم الغرفة: ألوان + نسج/خلفية + رسالة الترحيب المثبتة
--    الماستر (أو الإدارة) بس اللي بيغيّرها.
-- ---------------------------------------------------------------------
alter table rooms add column if not exists theme jsonb not null default '{}'::jsonb;
alter table rooms add column if not exists welcome text;

-- قراءة الثيم (أي حد في الغرفة)
create or replace function room_theme_get(p_room uuid)
returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'theme', coalesce(r.theme, '{}'::jsonb),
    'welcome', r.welcome
  )
  from rooms r where r.id = p_room;
$$;

-- تعديل الثيم — للماستر/سوبر أدمن/أدمن الغرفة فقط
create or replace function room_theme_set(p_token uuid, p_theme jsonb, p_welcome text default null)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype;
begin
  select * into v_s from room_sessions where token = p_token and last_seen > now() - interval '12 hours';
  if not found then raise exception 'انتهت الجلسة، سجّل الدخول من جديد'; end if;
  if v_s.role not in ('master', 'master_f', 's_admin', 'admin') then
    raise exception 'التعديل ده للماستر فقط';
  end if;

  -- تنظيف بسيط: بس القيم النصية والبوليان المسموح بيها
  update rooms
     set theme = coalesce(p_theme, '{}'::jsonb),
         welcome = coalesce(p_welcome, welcome)
   where id = v_s.room_id;

  update room_sessions set last_seen = now() where token = p_token;
end $$;

grant execute on function room_theme_get(uuid) to anon, authenticated;
grant execute on function room_theme_set(uuid, jsonb, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 3) إنشاء غرفة + حساب الماستر من لوحة الدعم
--    (بتتنادى من لوحة المالك، اللي بيتحقق من التوكن بتاعها)
-- ---------------------------------------------------------------------
create or replace function owner_create_room(
  p_token uuid,
  p_category uuid,
  p_name text,
  p_master_password text,
  p_master_name text default 'master'
)
returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare v_room uuid;
begin
  perform _owner_check(p_token);
  if length(coalesce(p_master_password, '')) < 6 then
    raise exception 'كلمة سر الماستر 6 أحرف على الأقل';
  end if;

  insert into rooms(category_id, name) values (p_category, trim(p_name)) returning id into v_room;
  insert into room_accounts(room_id, username, password_hash, role)
  values (v_room, lower(trim(p_master_name)), crypt(p_master_password, gen_salt('bf')), 'master');
  return v_room;
end $$;

-- تغيير كلمة سر الماستر من لوحة الدعم
create or replace function owner_set_master_password(
  p_token uuid,
  p_room uuid,
  p_password text,
  p_master_name text default 'master'
)
returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform _owner_check(p_token);
  if length(coalesce(p_password, '')) < 6 then
    raise exception 'كلمة السر 6 أحرف على الأقل';
  end if;
  update room_accounts
     set password_hash = crypt(p_password, gen_salt('bf'))
   where room_id = p_room and lower(username) = lower(p_master_name);
end $$;

-- قايمة الغرف + الماستر بتاع كل غرفة (لوحة الدعم)
create or replace function owner_rooms_list(p_token uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform _owner_check(p_token);
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', r.id,
      'name', r.name,
      'category', c.name,
      'master', (select a.username from room_accounts a
                  where a.room_id = r.id and a.role in ('master','master_f')
                  order by a.username limit 1),
      'has_theme', (r.theme <> '{}'::jsonb)
    ) order by r.name)
    from rooms r left join categories c on c.id = r.category_id
  ), '[]'::jsonb);
end $$;

grant execute on function owner_create_room(uuid, uuid, text, text, text) to anon, authenticated;
grant execute on function owner_set_master_password(uuid, uuid, text, text) to anon, authenticated;
grant execute on function owner_rooms_list(uuid) to anon, authenticated;
