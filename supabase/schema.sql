-- =====================================================================
--  عرب شات — قاعدة البيانات الكاملة
--  شغّل الملف كله مرة واحدة في Supabase → SQL Editor
--  تحذير: السطر التالي يحذف الجداول القديمة ويعيد إنشاءها من الصفر
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

drop view  if exists category_stats cascade;
drop view  if exists rooms_with_counts cascade;
drop table if exists room_messages cascade;
drop table if exists room_sessions cascade;
drop table if exists room_accounts cascade;
drop table if exists app_users cascade;
drop table if exists rooms cascade;
drop table if exists categories cascade;

-- 1. الأقسام والدول
create table categories (
  id         uuid default gen_random_uuid() primary key,
  name       text not null,
  icon_type  text not null default 'flag',   -- flag | star | book
  flag       text default '🏳️',
  sort_order int  default 0
);

-- 2. الغرف
create table rooms (
  id               uuid default gen_random_uuid() primary key,
  category_id      uuid references categories(id) on delete cascade,
  name             text not null,
  is_vip           boolean default false,
  max_users        int default 100,
  allow_guest_mic  boolean default false,
  allow_guest_chat boolean default true,
  mic_seats        int default 1,
  created_at       timestamptz default now()
);

-- 3. حسابات وصلاحيات كل غرفة (كلمة المرور مشفّرة bcrypt — لا تُخزَّن نصاً صريحاً)
create table room_accounts (
  id            uuid default gen_random_uuid() primary key,
  room_id       uuid references rooms(id) on delete cascade,
  username      text not null,
  password_hash text not null,
  role          text check (role in ('master','s_admin','admin','member')) not null,
  is_locked     boolean default false,
  permissions   jsonb default '{"kick": true, "ban": true, "mute": true, "mic_control": true, "clear_chat": true, "manage_accounts": false}'::jsonb,
  unique (room_id, username)
);

-- 4. المسجلون (حسابات عامة تدخل أي غرفة)
create table app_users (
  id            uuid default gen_random_uuid() primary key,
  username      text not null,
  password_hash text not null,
  created_at    timestamptz default now()
);
create unique index app_users_username_key on app_users (lower(username));

-- 5. جلسات الدخول (من هو متصل الآن في كل غرفة)
create table room_sessions (
  token     uuid default gen_random_uuid() primary key,
  room_id   uuid references rooms(id) on delete cascade not null,
  username  text not null,
  role      text not null,
  avatar    text default '👤',
  last_seen timestamptz default now()
);
create index room_sessions_room_idx on room_sessions (room_id, last_seen);

-- 6. الرسائل
create table room_messages (
  id            uuid default gen_random_uuid() primary key,
  room_id       uuid references rooms(id) on delete cascade,
  sender_name   text not null,
  sender_role   text default 'guest',
  sender_avatar text default '👤',
  content       text not null,
  text_color    text default '#000000',
  created_at    timestamptz default now()
);
create index room_messages_room_idx on room_messages (room_id, created_at desc);

-- =====================================================================
--  الأمان (RLS): الزائر يقرأ الأقسام والغرف والرسائل فقط.
--  كل الكتابة وقراءة الحسابات تتم عبر دوال داخلية بالأسفل.
-- =====================================================================
alter table categories    enable row level security;
alter table rooms         enable row level security;
alter table room_accounts enable row level security;
alter table app_users     enable row level security;
alter table room_sessions enable row level security;
alter table room_messages enable row level security;

create policy "read categories" on categories    for select to anon, authenticated using (true);
create policy "read rooms"      on rooms         for select to anon, authenticated using (true);
create policy "read messages"   on room_messages for select to anon, authenticated using (true);
-- room_accounts / app_users / room_sessions: لا توجد سياسات = ممنوعة تماماً من العميل

-- =====================================================================
--  عروض العدّادات
-- =====================================================================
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

-- =====================================================================
--  الدوال (security definer = تعمل بصلاحيات المالك، والعميل ينادي عليها فقط)
-- =====================================================================

-- دالة داخلية: تتأكد أن الغرفة موجودة وغير ممتلئة وتنظف الجلسات القديمة
create or replace function _assert_room_open(p_room uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare v_room rooms%rowtype; v_count int;
begin
  delete from room_sessions where last_seen < now() - interval '12 hours';
  select * into v_room from rooms where id = p_room;
  if not found then raise exception 'الغرفة غير موجودة'; end if;
  select count(*) into v_count from room_sessions s
   where s.room_id = p_room and s.last_seen > now() - interval '2 minutes';
  if v_count >= v_room.max_users then raise exception 'الغرفة ممتلئة'; end if;
end $$;
revoke execute on function _assert_room_open(uuid) from public, anon, authenticated;

-- دخول زائر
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
     or exists (select 1 from app_users u where lower(u.username) = lower(v_name)) then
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

-- دخول عضو (حساب خاص بالغرفة)
create or replace function room_login(p_room uuid, p_username text, p_password text, p_avatar text default '👤')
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
  delete from room_sessions s where s.room_id = p_room and lower(s.username) = lower(v_acc.username);
  insert into room_sessions(room_id, username, role, avatar)
  values (p_room, v_acc.username, v_acc.role, left(coalesce(p_avatar, '👤'), 8))
  returning * into v_s;
  return jsonb_build_object('token', v_s.token, 'username', v_s.username, 'role', v_s.role, 'avatar', v_s.avatar);
end $$;

-- تسجيل حساب عام جديد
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
  if exists (select 1 from room_accounts a where lower(a.username) = lower(v_name)) then
    raise exception 'هذا الاسم محجوز';
  end if;
  insert into app_users(username, password_hash) values (v_name, crypt(p_password, gen_salt('bf')));
exception when unique_violation then
  raise exception 'هذا الاسم مسجّل بالفعل';
end $$;

-- دخول مسجل
create or replace function user_login(p_room uuid, p_username text, p_password text, p_avatar text default '👤')
returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v_u app_users%rowtype; v_s room_sessions%rowtype;
begin
  perform _assert_room_open(p_room);
  select * into v_u from app_users u where lower(u.username) = lower(trim(p_username));
  if not found or v_u.password_hash <> crypt(p_password, v_u.password_hash) then
    raise exception 'اسم المستخدم أو كلمة المرور غير صحيحة';
  end if;
  delete from room_sessions s where s.room_id = p_room and lower(s.username) = lower(v_u.username);
  insert into room_sessions(room_id, username, role, avatar)
  values (p_room, v_u.username, 'registered', left(coalesce(p_avatar, '👤'), 8))
  returning * into v_s;
  return jsonb_build_object('token', v_s.token, 'username', v_s.username, 'role', v_s.role, 'avatar', v_s.avatar);
end $$;

-- إرسال رسالة (الاسم والرتبة تؤخذ من الجلسة، لا يمكن انتحالها)
create or replace function send_message(p_token uuid, p_content text, p_color text default '#000000')
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_room rooms%rowtype;
        v_content text := trim(p_content); v_color text;
begin
  select * into v_s from room_sessions where token = p_token and last_seen > now() - interval '12 hours';
  if not found then raise exception 'انتهت الجلسة، سجّل الدخول من جديد'; end if;
  select * into v_room from rooms where id = v_s.room_id;
  if v_s.role = 'guest' and not v_room.allow_guest_chat then
    raise exception 'الدردشة مغلقة للزوار';
  end if;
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

-- نبضة اتصال (تُبقي المستخدم ظاهراً في قائمة المتصلين)
create or replace function heartbeat(p_token uuid)
returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update room_sessions set last_seen = now()
   where token = p_token and last_seen > now() - interval '12 hours';
  return found;
end $$;

-- خروج
create or replace function leave_room(p_token uuid)
returns void
language sql security definer set search_path = public as $$
  delete from room_sessions where token = p_token;
$$;

-- قائمة المتصلين في غرفة
create or replace function room_online(p_room uuid)
returns table(username text, role text, avatar text)
language sql stable security definer set search_path = public as $$
  select s.username, s.role, s.avatar
    from room_sessions s
   where s.room_id = p_room and s.last_seen > now() - interval '2 minutes'
   order by case s.role when 'master' then 0 when 's_admin' then 1 when 'admin' then 2
                        when 'member' then 3 when 'registered' then 4 else 5 end,
            s.username;
$$;

-- مسح الدردشة (للإدارة فقط)
create or replace function clear_chat(p_token uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_ok boolean := false;
begin
  select * into v_s from room_sessions where token = p_token and last_seen > now() - interval '12 hours';
  if not found then raise exception 'انتهت الجلسة، سجّل الدخول من جديد'; end if;
  if v_s.role in ('master', 's_admin') then
    v_ok := true;
  elsif v_s.role = 'admin' then
    select coalesce((a.permissions->>'clear_chat')::boolean, false) into v_ok
      from room_accounts a
     where a.room_id = v_s.room_id and lower(a.username) = lower(v_s.username);
  end if;
  if not coalesce(v_ok, false) then raise exception 'لا تملك صلاحية مسح الدردشة'; end if;
  delete from room_messages where room_id = v_s.room_id;
  insert into room_messages(room_id, sender_name, sender_role, sender_avatar, content)
  values (v_s.room_id, v_s.username, 'system_clear', '🧹', 'تم مسح الدردشة بواسطة ' || v_s.username);
end $$;

-- بيانات الجلسة لسيرفر الصوت (LiveKit)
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

-- الرسائل الفورية (Realtime)
alter publication supabase_realtime add table room_messages;

-- =====================================================================
--  بيانات أولية: الأقسام كما في الصور
-- =====================================================================
insert into categories (name, icon_type, flag, sort_order) values
  ('الغرف المميزة',            'star', '⭐', 1),
  ('العراق',                   'flag', '🇮🇶', 2),
  ('مصر',                      'flag', '🇪🇬', 3),
  ('الأردن',                   'flag', '🇯🇴', 4),
  ('سوريا',                    'flag', '🇸🇾', 5),
  ('السعودية',                 'flag', '🇸🇦', 6),
  ('اليمن',                    'flag', '🇾🇪', 7),
  ('سلطنة عمان',               'flag', '🇴🇲', 8),
  ('الغرف الدينية والتعليمية', 'book', '📚', 9),
  ('الجزائر',                  'flag', '🇩🇿', 10),
  ('لبنان',                    'flag', '🇱🇧', 11),
  ('المغرب',                   'flag', '🇲🇦', 12),
  ('فلسطين',                   'flag', '🇵🇸', 13),
  ('الكويت',                   'flag', '🇰🇼', 14),
  ('الإمارات',                 'flag', '🇦🇪', 15),
  ('قطر',                      'flag', '🇶🇦', 16),
  ('البحرين',                  'flag', '🇧🇭', 17),
  ('ليبيا',                    'flag', '🇱🇾', 18),
  ('تونس',                     'flag', '🇹🇳', 19),
  ('السودان',                  'flag', '🇸🇩', 20);

-- 3 غرف تجريبية في كل قسم (عدّل الأسماء أو احذفها كما تريد)
insert into rooms (category_id, name, is_vip)
select c.id, n.name || ' ' || c.name, (c.icon_type = 'star')
from categories c
cross join (values ('دردشة'), ('ملتقى'), ('سهرة')) as n(name);

-- حساب ماستر تجريبي لأول غرفة — غيّر كلمة المرور فوراً!
insert into room_accounts (room_id, username, password_hash, role)
select id, 'admin', crypt('ChangeMe123', gen_salt('bf')), 'master'
from rooms order by created_at, name limit 1;

-- لإضافة حساب جديد لأي غرفة لاحقاً:
-- insert into room_accounts (room_id, username, password_hash, role)
-- values ('<room_id>', 'اسم_المستخدم', crypt('كلمة_المرور', gen_salt('bf')), 'admin');
