begin;
alter function public.submit_daily_roll() set schema roll_private;
alter function public.daily_roll_status() set schema roll_private;
alter function public.daily_roll_results(date) set schema roll_private;
create or replace function roll_private.eligible_discord_id() returns text
language sql stable security definer set search_path='' as $$
select case when count(*)=1 then min(i.provider_id) end
from auth.identities i
where i.user_id=auth.uid() and i.provider='discord'
and exists(select 1 from auth.sessions s where s.user_id=auth.uid() and s.id::text=auth.jwt()->>'session_id')
$$;
revoke all on function roll_private.eligible_discord_id() from public,anon,authenticated,service_role;
create or replace function roll_private.submit_daily_roll()
returns table(game_date date,value integer,rolled_at timestamptz)
language plpgsql security definer set search_path='' as $$
declare v_uid text; v_date date; v_bytes bytea; v_number integer;
begin
 v_uid:=roll_private.eligible_discord_id();
 if v_uid is null then raise exception 'Authentication required or ambiguous identity'; end if;
 perform 1 from roll_private.players p where p.discord_id=v_uid and p.enabled for update;
 if not found then raise exception 'Player not eligible'; end if;
 v_date:=(clock_timestamp() at time zone 'America/Chicago')::date;
 if not exists(select 1 from roll_private.daily_rolls r where r.discord_id=v_uid and r.game_date=v_date) then
 loop
 v_bytes:=extensions.gen_random_bytes(2);
 v_number:=get_byte(v_bytes,0)*256+get_byte(v_bytes,1);
 exit when v_number<65520;
 end loop;
 insert into roll_private.daily_rolls(discord_id,game_date,value) values(v_uid,v_date,1+v_number%420);
 end if;
 return query select r.game_date,r.value,r.rolled_at from roll_private.daily_rolls r where r.discord_id=v_uid and r.game_date=v_date;
end $$;
create or replace function roll_private.daily_roll_status()
returns table(profile_key text,game_date date,value integer)
language sql stable security definer set search_path='' as $$
select p.profile_key,(statement_timestamp() at time zone 'America/Chicago')::date,r.value
from roll_private.players p left join roll_private.daily_rolls r on r.discord_id=p.discord_id and r.game_date=(statement_timestamp() at time zone 'America/Chicago')::date
where p.discord_id=roll_private.eligible_discord_id() and p.enabled
$$;
create function public.submit_daily_roll() returns table(game_date date,value integer,rolled_at timestamptz)
language sql security invoker set search_path='' as $$select * from roll_private.submit_daily_roll()$$;
create function public.daily_roll_status() returns table(profile_key text,game_date date,value integer)
language sql stable security invoker set search_path='' as $$select * from roll_private.daily_roll_status()$$;
create function public.daily_roll_results(p_date date) returns table(profile_key text,game_date date,value integer)
language sql stable security invoker set search_path='' as $$select * from roll_private.daily_roll_results(p_date)$$;
grant usage on schema roll_private to anon,authenticated;
revoke all on all tables in schema roll_private from public,anon,authenticated,service_role;
revoke all on function public.submit_daily_roll(),public.daily_roll_status(),public.daily_roll_results(date),roll_private.submit_daily_roll(),roll_private.daily_roll_status(),roll_private.daily_roll_results(date) from public,anon,authenticated,service_role;
grant execute on function public.submit_daily_roll(),public.daily_roll_status(),roll_private.submit_daily_roll(),roll_private.daily_roll_status() to authenticated;
grant execute on function public.daily_roll_results(date),roll_private.daily_roll_results(date) to anon,authenticated;
revoke execute on function public.rls_auto_enable() from public,anon,authenticated;
commit;