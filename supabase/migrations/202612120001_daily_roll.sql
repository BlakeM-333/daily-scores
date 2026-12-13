-- Development first. Apply only to a verified free Supabase project.
begin;
create schema if not exists roll_private;
create extension if not exists pgcrypto with schema extensions;
revoke all on schema roll_private from public, anon, authenticated;
create table roll_private.players (
  discord_id text primary key check (discord_id ~ '^[0-9]+$'),
  profile_key text not null unique check (profile_key ~ '^[0-9a-f]{24}$'),
  enabled boolean not null default true
);
create table roll_private.daily_rolls (
  discord_id text not null references roll_private.players(discord_id),
  game_date date not null,
  value integer not null check (value between 1 and 420),
  rolled_at timestamptz not null default clock_timestamp(),
  primary key (discord_id, game_date)
);
alter table roll_private.players enable row level security;
alter table roll_private.daily_rolls enable row level security;
revoke all on all tables in schema roll_private from public, anon, authenticated;

-- The caller supplies neither a player identifier nor a roll value.
-- Resolve the verified Discord provider identity from auth.identities.
create function public.submit_daily_roll()
returns table (game_date date, value integer, rolled_at timestamptz)
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid text;
  v_date date := (statement_timestamp() at time zone 'America/Chicago')::date;
  v_bytes bytea;
  v_number integer;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select i.provider_id into v_uid from auth.identities i
    join roll_private.players p on p.discord_id = i.provider_id and p.enabled
    where i.user_id = auth.uid() and i.provider = 'discord';
  if v_uid is null then raise exception 'Player not eligible'; end if;
  -- Serialize concurrent requests for the same player, including retries.
  perform 1 from roll_private.players p where p.discord_id = v_uid and p.enabled for update;
  if not found then raise exception 'Player not eligible'; end if;
  if not exists (select 1 from roll_private.daily_rolls r where r.discord_id = v_uid and r.game_date = v_date) then
    -- Rejection sampling: 65,520 is divisible by 420, so every outcome is equally likely.
    loop
      v_bytes := extensions.gen_random_bytes(2);
      v_number := get_byte(v_bytes,0)*256 + get_byte(v_bytes,1);
      exit when v_number < 65520;
    end loop;
    insert into roll_private.daily_rolls(discord_id,game_date,value)
    values(v_uid,v_date,1+(v_number % 420));
  end if;
  return query select r.game_date,r.value,r.rolled_at from roll_private.daily_rolls r
    where r.discord_id=v_uid and r.game_date=v_date;
end;
$$;
revoke all on function public.submit_daily_roll() from public, anon, authenticated;
grant execute on function public.submit_daily_roll() to authenticated;

-- Read-only public standings feed; never expose Discord IDs or auth records.
create function public.daily_roll_results(p_date date)
returns table (profile_key text, game_date date, value integer)
language sql stable security definer set search_path = ''
as $$
  select p.profile_key,r.game_date,r.value
  from roll_private.daily_rolls r join roll_private.players p using(discord_id)
  where r.game_date=p_date;
$$;
revoke all on function public.daily_roll_results(date) from public, anon, authenticated;
grant execute on function public.daily_roll_results(date) to anon, authenticated;
create function public.daily_roll_status()
returns table (profile_key text, game_date date, value integer)
language sql stable security definer set search_path = ''
as $$
 select p.profile_key, (statement_timestamp() at time zone 'America/Chicago')::date, r.value
 from auth.identities i join roll_private.players p on p.discord_id=i.provider_id and p.enabled
 left join roll_private.daily_rolls r on r.discord_id=p.discord_id and r.game_date=(statement_timestamp() at time zone 'America/Chicago')::date
 where i.user_id=auth.uid() and i.provider='discord';
$$;
revoke all on function public.daily_roll_status() from public, anon, authenticated;
grant execute on function public.daily_roll_status() to authenticated;
commit;
