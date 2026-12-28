-- =====================================================================
--  فيديو الغرف: الكاميرا + طلبات المشاهدة
--  شغّل الملف ده في Supabase بعد schema.sql
-- =====================================================================

-- مين فاتح كاميرا في الغرفة
create table if not exists video_live (
  room_id    uuid not null references rooms(id) on delete cascade,
  owner      text not null,
  live       boolean not null default true,
  updated_at timestamptz default now(),
  primary key (room_id, owner)
);
alter table video_live enable row level security;

-- طلبات المشاهدة: الواحد يطلب، صاحب الكاميرا يقبل أو يرفض
create table if not exists video_requests (
  id         uuid default gen_random_uuid() primary key,
  room_id    uuid not null references rooms(id) on delete cascade,
  owner      text not null,
  viewer     text not null,
  status     text not null default 'pending',  -- pending | accepted | rejected
  updated_at timestamptz default now(),
  unique (room_id, owner, viewer)
);
create index if not exists video_requests_owner_idx on video_requests (room_id, owner);
alter table video_requests enable row level security;

-- ---------------------------------------------------------------------
--  الكاميرات الشغالة في غرفتي
-- ---------------------------------------------------------------------
create or replace function video_live_list(p_token uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_out jsonb;
begin
  select * into v_s from room_sessions where token = p_token and last_seen > now() - interval '12 hours';
  if not found then raise exception 'انتهت الجلسة، سجّل الدخول من جديد'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('owner', l.owner, 'live', l.live)), '[]'::jsonb)
    into v_out
  from video_live l
  where l.room_id = v_s.room_id and l.live and l.updated_at > now() - interval '2 minutes';
  return v_out;
end $$;

-- ---------------------------------------------------------------------
--  تشغيل / إطفاء الكاميرا بتاعتي
-- ---------------------------------------------------------------------
create or replace function video_go_live(p_token uuid, p_live boolean)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype;
begin
  select * into v_s from room_sessions where token = p_token and last_seen > now() - interval '12 hours';
  if not found then raise exception 'انتهت الجلسة، سجّل الدخول من جديد'; end if;

  if p_live then
    insert into video_live(room_id, owner, live, updated_at)
    values (v_s.room_id, v_s.username, true, now())
    on conflict (room_id, owner) do update set live = true, updated_at = now();
  else
    update video_live set live = false, updated_at = now()
     where room_id = v_s.room_id and owner = v_s.username;
    -- لما يقفل، كل اللي كانوا بيشوفوا يرجعوا يطلبوا من جديد
    delete from video_requests where room_id = v_s.room_id and owner = v_s.username;
  end if;
  update room_sessions set last_seen = now() where token = p_token;
end $$;

-- ---------------------------------------------------------------------
--  المشاهد يطلب مشاهدة صاحب الكاميرا
-- ---------------------------------------------------------------------
create or replace function video_ask(p_token uuid, p_owner text)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype;
begin
  select * into v_s from room_sessions where token = p_token and last_seen > now() - interval '12 hours';
  if not found then raise exception 'انتهت الجلسة، سجّل الدخول من جديد'; end if;
  if lower(v_s.username) = lower(p_owner) then return; end if;

  insert into video_requests(room_id, owner, viewer, status, updated_at)
  values (v_s.room_id, p_owner, v_s.username, 'pending', now())
  on conflict (room_id, owner, viewer) do update
    set status = case when video_requests.status = 'accepted' then 'accepted' else 'pending' end,
        updated_at = now();
end $$;

-- ---------------------------------------------------------------------
--  صاحب الكاميرا يرد على الطلب (قبول / رفض)
-- ---------------------------------------------------------------------
create or replace function video_respond(p_token uuid, p_viewer text, p_accept boolean)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype;
begin
  select * into v_s from room_sessions where token = p_token and last_seen > now() - interval '12 hours';
  if not found then raise exception 'انتهت الجلسة، سجّل الدخول من جديد'; end if;

  update video_requests
     set status = case when p_accept then 'accepted' else 'rejected' end, updated_at = now()
   where room_id = v_s.room_id and owner = v_s.username and viewer = p_viewer;
end $$;

-- ---------------------------------------------------------------------
--  المشاهد يقفل المشاهدة
-- ---------------------------------------------------------------------
create or replace function video_stop_watch(p_token uuid, p_owner text)
returns void
language plpgsql security definer set search_path = public as $$
declare v_s room_sessions%rowtype;
begin
  select * into v_s from room_sessions where token = p_token and last_seen > now() - interval '12 hours';
  if not found then raise exception 'انتهت الجلسة، سجّل الدخول من جديد'; end if;
  delete from video_requests
   where room_id = v_s.room_id and owner = p_owner and viewer = v_s.username;
end $$;

-- ---------------------------------------------------------------------
--  صندوقي: طلبات جاية ليّا + حالة طلباتي أنا
-- ---------------------------------------------------------------------
create or replace function video_inbox(p_token uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_s room_sessions%rowtype;
begin
  select * into v_s from room_sessions where token = p_token and last_seen > now() - interval '12 hours';
  if not found then raise exception 'انتهت الجلسة، سجّل الدخول من جديد'; end if;
  return jsonb_build_object(
    'incoming', coalesce((
      select jsonb_agg(jsonb_build_object('viewer', r.viewer, 'status', r.status) order by r.updated_at)
      from video_requests r
      where r.room_id = v_s.room_id and r.owner = v_s.username and r.status = 'pending'
    ), '[]'::jsonb),
    'mine', coalesce((
      select jsonb_agg(jsonb_build_object('owner', r.owner, 'status', r.status))
      from video_requests r
      where r.room_id = v_s.room_id and r.viewer = v_s.username
    ), '[]'::jsonb)
  );
end $$;

-- ---------------------------------------------------------------------
--  هل يحق لي أشوف كاميرا صاحب معيّن؟ (بيستخدمها سيرفر التوكن)
-- ---------------------------------------------------------------------
create or replace function video_can_watch(p_token uuid, p_owner text)
returns boolean
language plpgsql stable security definer set search_path = public as $$
declare v_s room_sessions%rowtype;
begin
  select * into v_s from room_sessions where token = p_token and last_seen > now() - interval '12 hours';
  if not found then return false; end if;
  if lower(v_s.username) = lower(p_owner) then return true; end if;
  return exists (
    select 1 from video_requests r
    where r.room_id = v_s.room_id and r.owner = p_owner
      and r.viewer = v_s.username and r.status = 'accepted'
  );
end $$;

grant execute on function video_live_list(uuid) to anon, authenticated;
grant execute on function video_go_live(uuid, boolean) to anon, authenticated;
grant execute on function video_ask(uuid, text) to anon, authenticated;
grant execute on function video_respond(uuid, text, boolean) to anon, authenticated;
grant execute on function video_stop_watch(uuid, text) to anon, authenticated;
grant execute on function video_inbox(uuid) to anon, authenticated;
grant execute on function video_can_watch(uuid, text) to anon, authenticated;
