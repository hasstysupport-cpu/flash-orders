-- Two order states were falling through the notification title mapping to the
-- raw English status, so a customer's notification list showed «preparing» and
-- «delivered» among Arabic titles. The mapping is the only place the label is
-- chosen; the app prints what it is given.
create or replace function public.flash_order_notify()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  seller uuid;
  courier_user uuid;
  label text;
  detail text;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  label := case new.status
    when 'placed' then 'طلب جديد'
    when 'accepted' then 'المحل قبل طلبك'
    when 'preparing' then 'المحل بيجهّز طلبك'
    when 'rejected' then 'المحل رفض الطلب'
    when 'on_the_way' then 'الطلب في الطريق'
    when 'picked_up' then 'الطيار استلم طلبك'
    when 'delivered' then 'الطلب اتسلّم'
    when 'awaiting_confirmation' then 'استلمت الطلب؟'
    when 'confirmed' then 'الطلب اتأكد'
    when 'disputed' then 'الطلب في مراجعة'
    when 'cancelled' then 'الطلب اتلغى'
    else new.status
  end;

  detail := 'طلب رقم ' || left(new.id::text, 8);
  if new.status = 'rejected' and new.reject_reason is not null then
    detail := detail || ' — ' || new.reject_reason;
  end if;
  if new.status = 'cancelled' and new.cancel_reason is not null then
    detail := detail || ' — ' || new.cancel_reason;
  end if;

  select owner_id into seller from public.providers where id = new.provider_id;

  insert into public.notifications (user_id, order_id, kind, title, body)
  values (new.customer_id, new.id, new.status, label, detail);

  if seller is not null and new.status in ('placed', 'cancelled') then
    insert into public.notifications (user_id, order_id, kind, title, body)
    values (seller, new.id, new.status, label, detail);
  end if;

  if new.courier_id is not null and new.status in ('confirmed', 'disputed', 'cancelled') then
    select owner_id into courier_user from public.providers where id = new.courier_id;
    if courier_user is not null then
      insert into public.notifications (user_id, order_id, kind, title, body)
      values (courier_user, new.id, new.status, label, detail);
    end if;
  end if;

  return new;
end;
$$;
