alter table roll_private.taunts add column first_loss timestamptz;
create function roll_private.observe_lead(d date, board jsonb, observed timestamptz)
returns void language sql set search_path='' as $$
 with scores as (
 select x.profile_key, coalesce(x.gross,x.points) - coalesce((select sum(t.cost)
 from roll_private.taunts t where t.day=d and t.actor=x.profile_key and t.sent<=observed),0) net,
 coalesce(r.value,0) roll
 from jsonb_to_recordset(board->'days'->d::text->'overall')
 x(profile_key text,gross integer,points integer)
 left join roll_private.players p using(profile_key)
 left join roll_private.daily_rolls r on r.discord_id=p.discord_id and r.game_date=d and r.rolled_at<=observed
 ), ranks as (select profile_key, rank() over(order by net desc, roll desc) pos from scores)
 update roll_private.taunts t set first_loss=observed
 from ranks where board->>'today'=d::text and t.day=d and t.actor=ranks.profile_key
 and t.sent<=observed and t.first_loss is null and ranks.pos>1
$$;
revoke all on function roll_private.observe_lead(date,jsonb,timestamptz) from public, anon, authenticated;

-- Reuse the authoritative purchase snapshot, including the new deduction.
do $install$
declare src text:=pg_get_functiondef('public.buy_taunt(date,text,text,boolean,integer)'::regprocedure);
begin
 if position('return public.taunt_log();' in src)=0 then raise exception 'Unexpected purchase function'; end if;
 execute replace(src,'return public.taunt_log();',
 'perform roll_private.observe_lead(p_day,board,clock_timestamp());
 return public.taunt_log();');
end $install$;

create function roll_private.check_taunt_leads() returns void language plpgsql set search_path='' as $$
declare d date:=(now() at time zone 'America/Chicago')::date; board jsonb; observed timestamptz;
begin
 if not exists(select from roll_private.taunts where day=d and first_loss is null) then return; end if;
 observed:=clock_timestamp();
 select content::jsonb into board from extensions.http_get(
 'https://blakem-333.github.io/daily-scores-preview/data.json?t='||extract(epoch from observed)::text) where status=200;
 if board->>'today'=d::text then perform roll_private.observe_lead(d,board,observed); end if;
end $$;
revoke all on function roll_private.check_taunt_leads() from public,anon,authenticated;
select cron.schedule('observe-taunt-leads','* * * * *','select roll_private.check_taunt_leads()');

create or replace function public.taunt_log() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('day',day,'actor',actor,'target',target,'gesture',gesture,'cost',cost,'sent',sent,
 'first_loss',first_loss,'speech',case when day=(now() at time zone 'America/Chicago')::date then speech end) order by sent desc),'[]'::jsonb)
 from roll_private.taunts
$$;
