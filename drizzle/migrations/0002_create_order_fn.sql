create or replace function public.create_order(_name text, _email text, _phone text, _address text, _city text, _items jsonb) returns uuid language plpgsql security definer set search_path=public as $$
declare _id uuid; it jsonb; p record; _total numeric := 0; q int;
begin
  if length(coalesce(_name,''))<2 or position('@' in coalesce(_email,''))=0 or length(coalesce(_address,''))<5 then raise exception 'Datos de envío incompletos'; end if;
  if jsonb_array_length(_items)=0 then raise exception 'Carrito vacío'; end if;
  insert into public.orders(customer_name,email,phone,address,city) values (_name,_email,_phone,_address,_city) returning id into _id;
  for it in select * from jsonb_array_elements(_items) loop
    q := (it->>'qty')::int;
    select * into p from public.products where id=(it->>'product_id')::uuid and active for update;
    if not found or q<1 then raise exception 'Producto no válido'; end if;
    if p.stock < q then raise exception 'Sin stock suficiente de %', p.name; end if;
    update public.products set stock=stock-q where id=p.id;
    insert into public.order_items(order_id,product_id,name,qty,unit_price) values (_id,p.id,p.name,q,p.price);
    _total := _total + p.price*q;
  end loop;
  update public.orders set total=_total where id=_id;
  return _id;
end $$;
grant execute on function public.create_order(text,text,text,text,text,jsonb) to anon, authenticated;