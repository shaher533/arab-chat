-- =====================================================================
--  IP المتصل + الدولة اللي فاتح منها
--  شغّل الملف ده في Supabase مرة واحدة
-- =====================================================================
alter table room_sessions add column if not exists ip text;
alter table room_sessions add column if not exists country text;
alter table room_sessions add column if not exists country_region text;
alter table room_sessions add column if not exists net_at timestamptz;

-- السيرفر بيسجّل الـIP والدولة على الجلسة
create or replace function set_session_net(p_token uuid, p_ip text, p_country text, p_region text)
returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update room_sessions
     set ip = coalesce(nullif(p_ip, ''), ip),
         country = coalesce(p_country, country),
         country_region = coalesce(p_region, country_region),
         net_at = now()
   where token = p_token;
  return found;
end $$;

-- قراءة آخر IP/دولة لعضو (لآخر جهاز دخل منه)
create or replace function user_net(p_token uuid, p_username text)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_s room_sessions%rowtype; v_out jsonb;
begin
  select * into v_s from room_sessions where token = p_token and last_seen > now() - interval '12 hours';
  if not found then raise exception 'انتهت الجلسة، سجّل الدخول من جديد'; end if;
  select jsonb_build_object('ip', s.ip, 'country', s.country, 'country_region', s.country_region, 'net_at', s.net_at)
    into v_out
    from room_sessions s
   where lower(s.username) = lower(p_username)
   order by s.last_seen desc nulls last
   limit 1;
  return coalesce(v_out, '{}'::jsonb);
end $$;

grant execute on function set_session_net(uuid, text, text, text) to anon, authenticated;
grant execute on function user_net(uuid, text) to anon, authenticated;
