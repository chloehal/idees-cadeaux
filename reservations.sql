create schema if not exists cadeau_prive;

create table if not exists cadeau_prive.reservations (
  cadeau text primary key check (cadeau ~ '^[a-z0-9-]{1,80}$'),
  jeton uuid not null
);

create or replace function public.cadeaux_reserves()
returns setof text
language sql stable security definer set search_path = ''
as $$
  select cadeau from cadeau_prive.reservations;
$$;

create or replace function public.reserver_cadeau(p_cadeau text, p_jeton uuid)
returns boolean
language sql security definer set search_path = ''
as $$
  with reservation as (
    insert into cadeau_prive.reservations (cadeau, jeton)
    values (p_cadeau, p_jeton)
    on conflict (cadeau) do update set jeton = excluded.jeton
    where reservations.jeton = excluded.jeton
    returning 1
  )
  select exists (select 1 from reservation);
$$;

create or replace function public.annuler_cadeau(p_cadeau text, p_jeton uuid)
returns boolean
language sql security definer set search_path = ''
as $$
  with annulation as (
    delete from cadeau_prive.reservations
    where cadeau = p_cadeau and jeton = p_jeton
    returning 1
  )
  select exists (select 1 from annulation);
$$;

revoke all on function public.cadeaux_reserves() from public;
revoke all on function public.reserver_cadeau(text, uuid) from public;
revoke all on function public.annuler_cadeau(text, uuid) from public;
grant execute on function public.cadeaux_reserves() to anon;
grant execute on function public.reserver_cadeau(text, uuid) to anon;
grant execute on function public.annuler_cadeau(text, uuid) to anon;
