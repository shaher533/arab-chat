-- =====================================================================
--  «رسالة عامة» — إعلان من المشرف بيظهر لكل الموجودين في الغرفة
--  شغّل الملف ده في Supabase → SQL Editor → New query → Run (مرة واحدة)
-- =====================================================================

create or replace function public_message(p_token uuid, p_text text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_s room_sessions%rowtype;
  v_text text := trim(coalesce(p_text, ''));
begin
  select * into v_s
    from room_sessions
   where token = p_token and last_seen > now() - interval '12 hours';
  if not found then
    raise exception 'انتهت الجلسة، سجّل الدخول من جديد';
  end if;

  if not _perm(v_s.room_id, v_s.username, v_s.role, 'public_msg') then
    raise exception 'الرسالة العامة للمشرفين بس';
  end if;

  if v_text = '' then return; end if;
  if length(v_text) > 500 then
    raise exception 'الرسالة طويلة (أقصى 500 حرف)';
  end if;

  insert into room_messages(room_id, sender_name, sender_role, sender_avatar, content, text_color)
  values (v_s.room_id, v_s.username, 'system_public', coalesce(v_s.avatar, '👤'), v_text, '#000000');

  update room_sessions set last_seen = now() where token = p_token;
end $$;

grant execute on function public_message(uuid, text) to anon, authenticated;
