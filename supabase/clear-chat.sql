-- =====================================================================
--  مسح المحادثة للجميع — للمشرفين بس
--  شغّل الملف ده في Supabase → SQL Editor → New query → Run
--  (مرة واحدة بس، وينفع تشغّله تاني لو عدّلت عليه)
-- =====================================================================

create or replace function clear_chat_all(p_token uuid)
returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_s       room_sessions%rowtype;
  v_perms   jsonb;
  v_deleted integer;
begin
  -- الجلسة
  select * into v_s
    from room_sessions
   where token = p_token
     and last_seen > now() - interval '12 hours';
  if not found then
    raise exception 'انتهت الجلسة، سجّل الدخول من جديد';
  end if;

  -- الصلاحية: نفس منطق التطبيق في my_permissions
  begin
    select my_permissions(p_token) into v_perms;
  exception when others then
    v_perms := null;
  end;

  if v_perms is null then
    -- لو الدالة مش موجودة لأي سبب: الرتب الإدارية بس
    if v_s.role not in ('master', 'master_f', 's_admin', 'admin') then
      raise exception 'مسح المحادثة للمشرفين بس';
    end if;
  else
    if coalesce((v_perms->>'is_main')::boolean, false) = false
       and coalesce((v_perms->'perms'->>'clear_chat')::boolean, false) = false
       and coalesce(v_perms->>'role', '') not in ('master', 'master_f', 's_admin', 'admin') then
      raise exception 'مسح المحادثة للمشرفين بس';
    end if;
  end if;

  -- المسح الفعلي: الرسايل بتتشال من الداتابيز، مش بتتخفي عند العميل
  delete from room_messages where room_id = v_s.room_id;
  get diagnostics v_deleted = row_count;

  -- علامة المسح: بتروح لكل الموجودين في الوقت الحقيقي، وأي حد يدخل بعدها بيلاقي الغرفة فاضية
  insert into room_messages(room_id, sender_name, sender_role, sender_avatar, content, text_color)
  values (v_s.room_id, v_s.username, 'system_clear', coalesce(v_s.avatar, '👤'),
          'تم مسح المحادثة للجميع', '#000000');

  return v_deleted;
end $$;

-- ---------------------------------------------------------------------
--  اختياري: نظافة لمرة واحدة لسطور الدخول والخروج القديمة
--  التطبيق بقى بيخفيها من الشات، بس لو عايز تتمسح من الداتابيز كمان
--  شيل علامة -- من السطرين اللي تحت وشغّل تاني.
--  خد بالك: لو «سجل الخروج» في لوحة الإدارة بيقرأ السطور دي، هيتفرّغ.
-- ---------------------------------------------------------------------
-- delete from room_messages where sender_role in ('system_join', 'system_leave');

-- صلاحية التنفيذ للزوار والمسجلين (التأمين جوه الدالة نفسها)
grant execute on function clear_chat_all(uuid) to anon, authenticated;
