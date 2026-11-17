create or replace function public.book_appointment(_barber uuid, _service uuid, _starts timestamptz, _name text, _phone text, _email text, _payment text) returns uuid language plpgsql security definer set search_path=public as $$
declare s record; _id uuid; _end timestamptz;
begin
  select * into s from public.services where id=_service and active; if not found then raise exception 'Servicio no válido'; end if;
  if _starts < now() then raise exception 'La hora ya pasó'; end if;
  if length(coalesce(_name,''))<2 or length(coalesce(_phone,''))<7 then raise exception 'Datos incompletos'; end if;
  if _payment not in ('none','deposit','full') then raise exception 'Pago no válido'; end if;
  _end := _starts + make_interval(mins => s.duration_min);
  if exists(select 1 from public.appointments where barber_id=_barber and status<>'cancelado' and tstzrange(starts_at,ends_at) && tstzrange(_starts,_end)) then raise exception 'Ese horario ya está ocupado'; end if;
  insert into public.appointments(barber_id,service_id,customer_name,customer_phone,customer_email,starts_at,ends_at,price,payment_type) values (_barber,_service,_name,_phone,_email,_starts,_end,s.price,_payment) returning id into _id;
  return _id;
end $$;