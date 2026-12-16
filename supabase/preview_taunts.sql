create extension if not exists http with schema extensions;
create extension if not exists pg_cron;
create table roll_private.taunts(
 day date not null, actor text not null, target text not null, speech text, gesture boolean not null,
 cost smallint not null check(cost in (1,2)), sent timestamptz not null default clock_timestamp(),
 primary key(day,actor,sent));
alter table roll_private.taunts enable row level security;
create unique index one_speech on roll_private.taunts(day,actor) where speech is not null;
create unique index one_gesture on roll_private.taunts(day,actor) where gesture;
select cron.schedule('expire-taunt-text','0 5,6 * * *',$$update roll_private.taunts set speech='' where day<(now() at time zone 'America/Chicago')::date and speech<>''$$);
create function public.taunt_log() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('day',day,'actor',actor,'target',target,'gesture',gesture,'cost',cost,'sent',sent,
 'speech',case when day=(now() at time zone 'America/Chicago')::date then speech end) order by sent desc),'[]'::jsonb)
 from roll_private.taunts
$$;
revoke all on function public.taunt_log() from public;
grant execute on function public.taunt_log() to anon,authenticated;
create function public.buy_taunt(p_day date,p_target text,p_speech text,p_gesture boolean,p_points int) returns jsonb
language plpgsql security definer set search_path='' as $$
declare me text; board jsonb; price int; allowed boolean;
begin
 select profile_key into me from roll_private.players where discord_id=roll_private.eligible_discord_id() and enabled;
 if me is null or p_day is distinct from (now() at time zone 'America/Chicago')::date
 or p_target is null or p_target=me or (p_target<>'all' and not exists(select from roll_private.players where profile_key=p_target and enabled))
 or p_gesture is null or (p_gesture and me<>'74950f186eaeb0c5110b82d3')
 or (p_speech is not null and (length(p_speech)>40 or p_speech!~'[^[:space:]]' or p_speech~'[[:cntrl:]]'))
 or (not p_gesture and p_speech is null) then raise exception 'Invalid taunt'; end if;
 price:=p_gesture::int+(p_speech is not null)::int;
 perform pg_advisory_xact_lock(492017);
 if exists(select from roll_private.taunts where day=p_day and actor=me and ((gesture and p_gesture) or (speech is not null and p_speech is not null))) then raise exception 'Already purchased'; end if;
 select content::jsonb into board from extensions.http_get('https://blakem-333.github.io/daily-scores-preview/data.json?t='||extract(epoch from clock_timestamp())::text) where status=200;
 if board->>'today' is distinct from p_day::text then raise exception 'Preview out of date'; end if;
 lock table roll_private.daily_rolls in share mode;
 with scores as (
 select x.profile_key,coalesce(x.gross,x.points)-coalesce((select sum(cost) from roll_private.taunts where day=p_day and actor=x.profile_key),0) as net,coalesce(r.value,0) as roll
 from jsonb_to_recordset(board->'days'->p_day::text->'overall') x(profile_key text,gross integer,points integer)
 join roll_private.players p using(profile_key)
 left join roll_private.daily_rolls r on r.discord_id=p.discord_id and r.game_date=p_day
 ), ranked as (select *,rank() over(order by net desc,roll desc) pos from scores)
 select pos=1 and net>=price and net=p_points into allowed from ranked where profile_key=me;
 if allowed is not true or p_day<>(clock_timestamp() at time zone 'America/Chicago')::date then raise exception 'Refresh standings'; end if;
 insert into roll_private.taunts(day,actor,target,speech,gesture,cost) values(p_day,me,p_target,p_speech,p_gesture,price);
 return public.taunt_log();
end $$;
revoke all on function public.buy_taunt(date,text,text,boolean,int) from public,anon;
grant execute on function public.buy_taunt(date,text,text,boolean,int) to authenticated;