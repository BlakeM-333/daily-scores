-- Support one receipt per effect, or a single combined receipt.
alter table roll_private.taunts drop constraint taunts_pkey,
 drop constraint taunts_check, add primary key(day,actor,sent);
create unique index one_speech on roll_private.taunts(day,actor) where speech is not null;
create unique index one_gesture on roll_private.taunts(day,actor) where gesture;
alter table roll_private.taunts add constraint taunt_effects check (
 cost between 1 and 2 and cost = gesture::int + (speech is not null)::int
 and (not gesture or actor='d45242a7ccd6dc47ee58eba1'));
create or replace function public.buy_taunt(p_day date,p_target text,p_speech text,p_gesture boolean,p_points int) returns jsonb
language plpgsql security definer set search_path='' as $$
declare me text; board jsonb; price int; allowed boolean;
begin
 select profile_key into me from roll_private.players where discord_id=roll_private.eligible_discord_id() and enabled;
 if me is null or p_day is distinct from (now() at time zone 'America/Chicago')::date
 or p_target is null or p_target=me or (p_target<>'all' and not exists(select from roll_private.players where profile_key=p_target and enabled))
 or p_gesture is null or (not p_gesture and p_speech is null)
 or (p_gesture and me<>'d45242a7ccd6dc47ee58eba1')
 or (p_speech is not null and (length(p_speech)>40 or p_speech!~'[^[:space:]]' or p_speech~'[[:cntrl:]]'))
 then raise exception 'Invalid taunt'; end if;
 price:=p_gesture::int+(p_speech is not null)::int;
 perform pg_advisory_xact_lock(492017);
 if exists(select from roll_private.taunts where day=p_day and actor=me
   and (target<>p_target or (gesture and p_gesture) or (speech is not null and p_speech is not null))) then raise exception 'Already purchased'; end if;
 select content::jsonb into board from extensions.http_get('https://blakem-333.github.io/daily-scores/data.json?t='||extract(epoch from clock_timestamp())::text) where status=200;
 if board->>'today' is distinct from p_day::text then raise exception 'Standings out of date'; end if;
 lock table roll_private.daily_rolls in share mode;
 with scores as (
 select x.profile_key,coalesce(x.gross,x.points)-coalesce((select sum(cost) from roll_private.taunts where day=p_day and actor=x.profile_key),0) as net,coalesce(r.value,0) as roll
 from jsonb_to_recordset(board->'days'->p_day::text->'overall') x(profile_key text,gross integer,points integer)
 left join roll_private.players p using(profile_key)
 left join roll_private.daily_rolls r on r.discord_id=p.discord_id and r.game_date=p_day
 ), ranked as (select *,rank() over(order by net desc,roll desc) pos from scores)
 select pos=1 and net>=price and net=p_points into allowed from ranked where profile_key=me;
 if allowed is not true or p_day<>(clock_timestamp() at time zone 'America/Chicago')::date then raise exception 'Refresh standings'; end if;
 insert into roll_private.taunts(day,actor,target,speech,gesture,cost) values(p_day,me,p_target,p_speech,p_gesture,price);
 perform roll_private.observe_lead(p_day,board,clock_timestamp());
 return public.taunt_log();
end $$;
revoke all on function public.buy_taunt(date,text,text,boolean,int) from public,anon;
grant execute on function public.buy_taunt(date,text,text,boolean,int) to authenticated;
