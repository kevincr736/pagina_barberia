alter table public.appointments add column if not exists service_names text;
create or replace function public.book_appointment_multi(_barber uuid, _services uuid[], _starts timestamptz, _name text, _phone text, _email text, _payment text) returns uuid language plpgsql security definer set search_path=public as $$
declare _id uuid; _end timestamptz; _dur int; _price numeric; _names text; _cnt int;
begin
  select count(*), coalesce(sum(duration_min),0), coalesce(sum(price),0), string_agg(name, ' + ' order by name) into _cnt, _dur, _price, _names from public.services where id = any(_services) and active;
  if _cnt = 0 or _cnt <> coalesce(array_length(_services,1),0) then raise exception 'Servicio no válido'; end if;
  if not exists(select 1 from public.barbers where id=_barber and active) then raise exception 'Barbero no válido'; end if;
  if _starts < now() then raise exception 'La hora ya pasó'; end if;
  if length(coalesce(_name,''))<2 or length(coalesce(_phone,''))<7 then raise exception 'Datos incompletos'; end if;
  if _payment not in ('none','deposit','full') then raise exception 'Pago no válido'; end if;
  _end := _starts + make_interval(mins => _dur);
  if exists(select 1 from public.appointments where barber_id=_barber and status<>'cancelado' and tstzrange(starts_at,ends_at) && tstzrange(_starts,_end)) then raise exception 'Ese horario ya está ocupado'; end if;
  insert into public.appointments(barber_id,service_id,service_names,customer_name,customer_phone,customer_email,starts_at,ends_at,price,payment_type)
  values (_barber,_services[1],_names,_name,_phone,_email,_starts,_end,_price,_payment) returning id into _id;
  return _id;
end $$;
grant execute on function public.book_appointment_multi(uuid,uuid[],timestamptz,text,text,text,text) to anon, authenticated;