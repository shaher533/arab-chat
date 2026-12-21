-- =====================================================================
--  لوحة المالك + الأعلام الحقيقية + الطرد
--  شغّله مرة واحدة فوق قاعدة البيانات الحالية (بدون حذف بيانات)
--  الترتيب: schema.sql ثم voice.sql ثم admin.sql
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- 1. جداول المالك (محمية بالكامل: لا توجد سياسات = لا قراءة من المتصفح)
-- ---------------------------------------------------------------------
create table if not exists owners (
  id            uuid default gen_random_uuid() primary key,
  username      text not null,
  password_hash text not null,
  created_at    timestamptz default now()
);
create unique index if not exists owners_username_key on owners (lower(username));

create table if not exists owner_sessions (
  token      uuid default gen_random_uuid() primary key,
  owner_id   uuid references owners(id) on delete cascade not null,
  created_at timestamptz default now()
);

create table if not exists owner_attempts (
  id         uuid default gen_random_uuid() primary key,
  created_at timestamptz default now()
);

alter table owners         enable row level security;
alter table owner_sessions enable row level security;
alter table owner_attempts enable row level security;

-- ---------------------------------------------------------------------
-- 2. حساب المالك  (الاسم: الدعم الفني)
--    كلمة المرور تُخزَّن مشفّرة. غيّرها من لوحة الإدارة بعد أول دخول.
--    بعد تشغيل الملف احذف سطر كلمة المرور من هذا الملف.
-- ---------------------------------------------------------------------
insert into owners (username, password_hash)
values ('الدعم الفني', crypt('shaher421996shaher421996', gen_salt('bf')))
on conflict do nothing;

-- ---------------------------------------------------------------------
-- 3. الأعلام: عمود رمز الدولة (ISO) لعرض صورة العلم الحقيقية
-- ---------------------------------------------------------------------
alter table categories add column if not exists flag_code text;

update categories c set flag_code = v.code
from (values
  ('العراق','iq'), ('مصر','eg'), ('الأردن','jo'), ('سوريا','sy'), ('السعودية','sa'),
  ('اليمن','ye'), ('سلطنة عمان','om'), ('الجزائر','dz'), ('لبنان','lb'), ('المغرب','ma'),
  ('فلسطين','ps'), ('الكويت','kw'), ('الإمارات','ae'), ('قطر','qa'), ('البحرين','bh'),
  ('ليبيا','ly'), ('تونس','tn'), ('السودان','sd')
) as v(name, code)
where c.name = v.name and c.flag_code is null;

insert into categories (name, icon_type, flag, flag_code, sort_order)
select v.name, 'flag', '🏳️', v.code, v.ord
from (values
  ('موريتانيا','mr',21), ('الصومال','so',22), ('جيبوتي','dj',23), ('جزر القمر','km',24)
) as v(name, code, ord)
where not exists (select 1 from categories c where c.name = v.name);

-- إعادة بناء عرض الأقسام ليشمل flag_code
drop view if exists category_stats;
create view category_stats as
select cat.id, cat.name, cat.icon_type, cat.flag, cat.flag_code, cat.sort_order,
       count(r.id)::int as rooms_count,
       coalesce(sum(r.online_users), 0)::int as users_count
from categories cat
left join rooms_with_counts r on r.category_id = cat.id
group by cat.id;
grant select on category_stats to anon, authenticated;

-- ---------------------------------------------------------------------
-- 4. منع الزوار والمسجلين من استخدام اسم المالك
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
  if exists (select 1 from room_accounts a where lower(a.username) = lower(v_name))
     or exists (select 1 from app_users u where lower(u.username) = lower(v_name))
     or exists (select 1 from owners o where lower(o.username) = lower(v_name)) then
    raise exception 'هذا الاسم محجوز، اختر اسماً آخر';
  end if;
  if exists (select 1 from room_sessions s
              where s.room_id = p_room and lower(s.username) = lower(v_name)
                and s.last_seen > now() - interval '2 minutes') then
    raise exception 'هذا الاسم مستخدم الآن في الغرفة';
  end if;
  delete from room_sessions s where s.room_id = p_room and lower(s.username) = lower(v_name);
  insert into room_sessions(room_id, username, role, avatar)
  values (p_room, v_name, 'guest', left(coalesce(p_avatar, '👤'), 8))
  returning * into v_s;
  return jsonb_build_object('token', v_s.token, 'username', v_s.username, 'role', v_s.role, 'avatar', v_s.avatar);
end $$;

create or replace function user_register(p_username text, p_password text)
returns void
language plpgsql security definer set search_path = public, extensions as $$
declare v_name text := trim(p_username);
begin
  if length(v_name) < 2 or length(v_name) > 24 then
    raise exception 'الاسم يجب أن يكون من 2 إلى 24 حرفاً';
  end if;
  if length(p_password) < 6 then
    raise exception 'كلمة المرور 6 أحرف على الأقل';
  end if;
  if exists (select 1 from room_accounts a where lower(a.username) = lower(v_name))
     or exists (select 1 from owners o where lower(o.username) = lower(v_name)) then
    raise exception 'هذا الاسم محجوز';
  end if;
  insert into app_users(username, password_hash) values (v_name, crypt(p_password, gen_salt('bf')));
exception when unique_violation then
  raise exception 'هذا الاسم مسجّل بالفعل';
end $$;

-- ---------------------------------------------------------------------
-- 5. دوال المالك
-- ---------------------------------------------------------------------

-- دالة داخلية: تتأكد أن توكن المالك صالح (7 أيام)
create or replace function _owner_check(p_token uuid)
returns uuid
language plpgsql security definer set search_path = public as $$
declare v_owner uuid;
begin
  select owner_id into v_owner from owner_sessions
   where token = p_token and created_at > now() - interval '7 days';
  if v_owner is null then raise exception 'انتهت جلسة الإدارة، سجّل الدخول من جديد'; end if;
  return v_owner;
end $$;
revoke execute on function _owner_check(uuid) from public, anon, authenticated;

-- تسجيل دخول المالك: يرجع التوكن، أو null لو البيانات غلط (مع حد للمحاولات)
create or replace function owner_login(p_username text, p_password text)
returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare v_o owners%rowtype; v_token uuid;
begin
  delete from owner_attempts where created_at < now() - interval '1 day';
  delete from owner_sessions where created_at < now() - interval '7 days';
  if (select count(*) from owner_attempts where created_at > now() - interval '10 minutes') >= 8 then
    raise exception 'محاولات كثيرة، حاول بعد 10 دقائق';
  end if;
  select * into v_o from owners where lower(username) = lower(trim(p_username));
  if not found or v_o.password_hash <> crypt(p_password, v_o.password_hash) then
    insert into owner_attempts default values;
    return null;
  end if;
  insert into owner_sessions(owner_id) values (v_o.id) returning token into v_token;
  return v_token;
end $$;

create or replace function owner_me(p_token uuid)
returns text
language plpgsql security definer set search_path = public as $$
declare v_owner uuid; v_name text;
begin
  v_owner := _owner_check(p_token);
  select username into v_name from owners where id = v_owner;
  return v_name;
end $$;

create or replace function owner_logout(p_token uuid)
returns void
language sql security definer set search_path = public as $$
  delete from owner_sessions where token = p_token;
$$;

create or replace function owner_change_password(p_token uuid, p_old text, p_new text)
returns void
language plpgsql security definer set search_path = public, extensions as $$
declare v_owner uuid; v_o owners%rowtype;
begin
  v_owner := _owner_check(p_token);
  select * into v_o from owners where id = v_owner;
  if v_o.password_hash <> crypt(p_old, v_o.password_hash) then
    raise exception 'كلمة المرور الحالية غير صحيحة';
  end if;
  if length(p_new) < 8 then raise exception 'كلمة المرور الجديدة 8 أحرف على الأقل'; end if;
  update owners set password_hash = crypt(p_new, gen_salt('bf')) where id = v_owner;
  -- إنهاء كل الجلسات الأخرى
  delete from owner_sessions where owner_id = v_owner and token <> p_token;
end $$;

-- الدخول لأي غرفة كماستر (باسم المالك)
create or replace function owner_enter_room(p_token uuid, p_room uuid)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_owner uuid; v_name text; v_s room_sessions%rowtype;
begin
  v_owner := _owner_check(p_token);
  select username into v_name from owners where id = v_owner;
  if not exists (select 1 from rooms where id = p_room) then raise exception 'الغرفة غير موجودة'; end if;
  delete from room_sessions s where s.room_id = p_room and lower(s.username) = lower(v_name);
  insert into room_sessions(room_id, username, role, avatar)
  values (p_room, v_name, 'master', '👑')
  returning * into v_s;
  return jsonb_build_object('token', v_s.token, 'username', v_s.username, 'role', v_s.role, 'avatar', v_s.avatar);
end $$;

-- ---- الأقسام / الدول ----
create or replace function admin_save_category(
  p_token uuid, p_id uuid, p_name text, p_icon_type text, p_flag_code text, p_sort int)
returns uuid
language plpgsql security definer set search_path = public as $$
declare v_code text := nullif(lower(trim(coalesce(p_flag_code, ''))), ''); v_id uuid;
begin
  perform _owner_check(p_token);
  if length(trim(coalesce(p_name, ''))) < 2 then raise exception 'اسم القسم مطلوب'; end if;
  if p_icon_type not in ('flag', 'star', 'book') then raise exception 'نوع الأيقونة غير صحيح'; end if;
  if v_code is not null and v_code !~ '^[a-z]{2}(-[a-z]{2,3})?$' then
    raise exception 'رمز الدولة غير صحيح (مثال: eg أو sa)';
  end if;
  if p_id is null then
    insert into categories(name, icon_type, flag, flag_code, sort_order)
    values (trim(p_name), p_icon_type, '🏳️', v_code, coalesce(p_sort, 0))
    returning id into v_id;
  else
    update categories
       set name = trim(p_name), icon_type = p_icon_type, flag_code = v_code, sort_order = coalesce(p_sort, 0)
     where id = p_id returning id into v_id;
    if v_id is null then raise exception 'القسم غير موجود'; end if;
  end if;
  return v_id;
end $$;

create or replace function admin_delete_category(p_token uuid, p_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  perform _owner_check(p_token);
  delete from categories where id = p_id;
end $$;

-- ---- الغرف ----
create or replace function admin_save_room(
  p_token uuid, p_id uuid, p_category uuid, p_name text, p_is_vip boolean,
  p_max_users int, p_allow_guest_mic boolean, p_allow_guest_chat boolean, p_mic_seats int)
returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  perform _owner_check(p_token);
  if length(trim(coalesce(p_name, ''))) < 2 then raise exception 'اسم الغرفة مطلوب'; end if;
  if not exists (select 1 from categories where id = p_category) then raise exception 'اختر القسم'; end if;
  if p_id is null then
    insert into rooms(category_id, name, is_vip, max_users, allow_guest_mic, allow_guest_chat, mic_seats)
    values (p_category, trim(p_name), coalesce(p_is_vip, false), greatest(coalesce(p_max_users, 100), 1),
            coalesce(p_allow_guest_mic, false), coalesce(p_allow_guest_chat, true),
            least(greatest(coalesce(p_mic_seats, 4), 1), 12))
    returning id into v_id;
  else
    update rooms set category_id = p_category, name = trim(p_name), is_vip = coalesce(p_is_vip, false),
           max_users = greatest(coalesce(p_max_users, 100), 1),
           allow_guest_mic = coalesce(p_allow_guest_mic, false),
           allow_guest_chat = coalesce(p_allow_guest_chat, true),
           mic_seats = least(greatest(coalesce(p_mic_seats, 4), 1), 12)
     where id = p_id returning id into v_id;
    if v_id is null then raise exception 'الغرفة غير موجودة'; end if;
  end if;
  return v_id;
end $$;

create or replace function admin_delete_room(p_token uuid, p_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  perform _owner_check(p_token);
  delete from rooms where id = p_id;
end $$;

create or replace function admin_clear_room_chat(p_token uuid, p_room uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  perform _owner_check(p_token);
  delete from room_messages where room_id = p_room;
  insert into room_messages(room_id, sender_name, sender_role, sender_avatar, content)
  values (p_room, 'الإدارة', 'system_clear', '🧹', 'تم مسح الدردشة بواسطة الإدارة');
end $$;

-- ---- حسابات الغرف ----
create or replace function admin_list_accounts(p_token uuid, p_room uuid)
returns table(id uuid, username text, role text, is_locked boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  perform _owner_check(p_token);
  return query
    select a.id, a.username, a.role, a.is_locked
      from room_accounts a where a.room_id = p_room order by a.role, a.username;
end $$;

create or replace function admin_save_account(
  p_token uuid, p_room uuid, p_username text, p_password text, p_role text, p_locked boolean)
returns void
language plpgsql security definer set search_path = public, extensions as $$
declare v_name text := trim(p_username);
begin
  perform _owner_check(p_token);
  if length(v_name) < 2 or length(v_name) > 24 then raise exception 'الاسم من 2 إلى 24 حرفاً'; end if;
  if exists (select 1 from owners o where lower(o.username) = lower(v_name)) then
    raise exception 'هذا الاسم محجوز للمالك';
  end if;
  if exists (select 1 from room_accounts a where a.room_id = p_room and lower(a.username) = lower(v_name)) then
    update room_accounts
       set role = p_role, is_locked = coalesce(p_locked, false),
           password_hash = case when length(coalesce(p_password, '')) > 0
                                then crypt(p_password, gen_salt('bf')) else password_hash end
     where room_id = p_room and lower(username) = lower(v_name);
  else
    if length(coalesce(p_password, '')) < 6 then raise exception 'كلمة المرور 6 أحرف على الأقل'; end if;
    insert into room_accounts(room_id, username, password_hash, role, is_locked)
    values (p_room, v_name, crypt(p_password, gen_salt('bf')), p_role, coalesce(p_locked, false));
  end if;
end $$;

create or replace function admin_delete_account(p_token uuid, p_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  perform _owner_check(p_token);
  delete from room_accounts where id = p_id;
end $$;

-- ---------------------------------------------------------------------
-- 6. طرد مستخدم من الغرفة (لإدارة الغرفة: ماستر / سوبر أدمن / أدمن بصلاحية kick)
--    الطرد يقدر يطبّق فقط على رتبة أقل من رتبة الطارد.
-- ---------------------------------------------------------------------
create or replace function _role_rank(p_role text)
returns int
language sql immutable set search_path = public as $$
  select case p_role when 'master' then 0 when 's_admin' then 1 when 'admin' then 2
                     when 'member' then 3 when 'registered' then 4 else 5 end;
$$;

create or replace function kick_user(p_token uuid, p_username text)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_t room_sessions%rowtype; v_ok boolean := false;
begin
  select * into v_s from room_sessions where token = p_token and last_seen > now() - interval '12 hours';
  if not found then raise exception 'انتهت الجلسة، سجّل الدخول من جديد'; end if;
  if v_s.role in ('master', 's_admin') then
    v_ok := true;
  elsif v_s.role = 'admin' then
    select coalesce((a.permissions->>'kick')::boolean, false) into v_ok
      from room_accounts a where a.room_id = v_s.room_id and lower(a.username) = lower(v_s.username);
  end if;
  if not coalesce(v_ok, false) then raise exception 'لا تملك صلاحية الطرد'; end if;
  select * into v_t from room_sessions
   where room_id = v_s.room_id and lower(username) = lower(p_username);
  if not found then return; end if;
  if _role_rank(v_t.role) <= _role_rank(v_s.role) then
    raise exception 'لا يمكنك طرد هذا المستخدم';
  end if;
  delete from room_sessions where token = v_t.token;
end $$;

-- ---------------------------------------------------------------------
-- 7. تأمين: كل الدوال الداخلية ممنوعة من المتصفح
-- ---------------------------------------------------------------------
revoke execute on function _role_rank(text) from public, anon, authenticated;
