create type public.app_role as enum ('admin','user');
create table public.user_roles (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade not null, role app_role not null, unique(user_id, role));
grant select on public.user_roles to authenticated; grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create or replace function public.has_role(_user_id uuid, _role app_role) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.user_roles where user_id=_user_id and role=_role) $$;
create policy "own roles" on public.user_roles for select to authenticated using (user_id = auth.uid());

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if not exists (select 1 from public.user_roles where role='admin') then
    insert into public.user_roles(user_id, role) values (new.id,'admin');
  else
    insert into public.user_roles(user_id, role) values (new.id,'user');
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.barbers (id uuid primary key default gen_random_uuid(), name text not null, bio text, photo_url text, commission_pct numeric not null default 50, active boolean not null default true, created_at timestamptz not null default now());
create table public.services (id uuid primary key default gen_random_uuid(), name text not null, description text, price numeric not null default 0, duration_min int not null default 30, active boolean not null default true, created_at timestamptz not null default now());
create table public.appointments (id uuid primary key default gen_random_uuid(), barber_id uuid not null references public.barbers(id) on delete cascade, service_id uuid not null references public.services(id), customer_name text not null, customer_phone text not null, customer_email text, starts_at timestamptz not null, ends_at timestamptz not null, price numeric not null default 0, payment_type text not null default 'none', amount_paid numeric not null default 0, status text not null default 'pendiente', created_at timestamptz not null default now());
create table public.products (id uuid primary key default gen_random_uuid(), name text not null, description text, price numeric not null default 0, stock int not null default 0, image_url text, active boolean not null default true, created_at timestamptz not null default now());
create table public.orders (id uuid primary key default gen_random_uuid(), customer_name text not null, email text not null, phone text, address text not null, city text, total numeric not null default 0, status text not null default 'pendiente', created_at timestamptz not null default now());
create table public.order_items (id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade, product_id uuid references public.products(id) on delete set null, name text not null, qty int not null, unit_price numeric not null);
create table public.transactions (id uuid primary key default gen_random_uuid(), type text not null check (type in ('ingreso','gasto')), category text not null default 'general', amount numeric not null, description text, occurred_on date not null default current_date, barber_id uuid references public.barbers(id) on delete set null, created_at timestamptz not null default now());
create table public.posts (id uuid primary key default gen_random_uuid(), kind text not null default 'articulo', title text not null, body text, media_url text, published boolean not null default true, created_at timestamptz not null default now());

grant select on public.barbers, public.services, public.products, public.posts to anon;
grant select, insert, update, delete on public.barbers, public.services, public.products, public.posts, public.appointments, public.orders, public.order_items, public.transactions to authenticated;
grant all on public.barbers, public.services, public.products, public.posts, public.appointments, public.orders, public.order_items, public.transactions to service_role;

alter table public.barbers enable row level security; alter table public.services enable row level security; alter table public.products enable row level security; alter table public.posts enable row level security; alter table public.appointments enable row level security; alter table public.orders enable row level security; alter table public.order_items enable row level security; alter table public.transactions enable row level security;

create policy "public read barbers" on public.barbers for select to anon, authenticated using (active or public.has_role(auth.uid(),'admin'));
create policy "public read services" on public.services for select to anon, authenticated using (active or public.has_role(auth.uid(),'admin'));
create policy "public read products" on public.products for select to anon, authenticated using (active or public.has_role(auth.uid(),'admin'));
create policy "public read posts" on public.posts for select to anon, authenticated using (published or public.has_role(auth.uid(),'admin'));
create policy "admin barbers" on public.barbers for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "admin services" on public.services for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "admin products" on public.products for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "admin posts" on public.posts for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "admin appointments" on public.appointments for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "admin orders" on public.orders for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "admin order_items" on public.order_items for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "admin transactions" on public.transactions for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create or replace function public.busy_slots(_barber uuid, _day date) returns table(starts_at timestamptz, ends_at timestamptz) language sql stable security definer set search_path=public as $$
  select starts_at, ends_at from public.appointments where barber_id=_barber and status <> 'cancelado' and (starts_at at time zone 'America/Bogota')::date = _day $$;
grant execute on function public.busy_slots(uuid, date) to anon, authenticated;

create or replace function public.book_appointment(_barber uuid, _service uuid, _starts timestamptz, _name text, _phone text, _email text, _payment text) returns uuid language plpgsql security definer set search_path=public as $$
declare s record; _id uuid; _end timestamptz;
begin
  select * into s from public.services where id=_service and active; if not found then raise exception 'Servicio no válido'; end if;
  if _starts < now() then raise exception 'La hora ya pasó'; end if;
  if length(coalesce(_name,''))<2 or length(coalesce(_phone,''))<7 then raise exception 'Datos incompletos'; end if;
  if _payment not in ('none','deposit','full') then raise exception 'Pago no válido'; end if;
  _end := _starts + make_interval(mins => s.duration_min);
  if exists(select 1 from public.appointments where barber_id=_barber and status<>'cancelado' and tstzrange(starts_at,ends_at) && tstzrange(_starts,_end)) then raise exception 'Ese horario ya está ocupado'; end if;
  insert into public.appointments(barber_id,service_id,customer_name,customer_phone,customer_email,starts_at,ends_at,price,payment_type) values (_barber,_service,_starts,_name,_phone,_email,_starts,_end,s.price,_payment) returning id into _id;
  return _id;
end $$;
grant execute on function public.book_appointment(uuid,uuid,timestamptz,text,text,text,text) to anon, authenticated;

insert into public.barbers(name,bio,commission_pct) values ('Andrés "El Maestro"','Especialista en fades y diseños',50),('Camilo Rojas','Barbas clásicas y toalla caliente',45),('Julián Vega','Cortes modernos y texturizados',45);
insert into public.services(name,description,price,duration_min) values ('Corte clásico','Corte a tijera y máquina con acabado',30000,45),('Fade + diseño','Degradado perfecto con línea o diseño',35000,60),('Arreglo de barba','Perfilado, toalla caliente y aceite',20000,30),('Corte + barba','El combo completo',45000,75);
insert into public.products(name,description,price,stock) values ('Cera mate premium','Fijación fuerte, acabado natural',45000,25),('Aceite para barba','Argán y sándalo, 30 ml',38000,18),('Máquina inalámbrica Pro','Motor de alto torque, batería 4h',320000,5),('Camiseta oficial','Algodón negro con logo dorado',60000,30);
insert into public.posts(kind,title,body) values ('articulo','Cómo cuidar tu barba en clima frío','Hidrata todos los días con aceite, cepilla en dirección del crecimiento y recorta cada dos semanas.'),('articulo','El fade perfecto: lo que debes pedir','Explícale a tu barbero la altura del degradado, el número de máquina arriba y si quieres línea marcada.');