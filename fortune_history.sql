-- Same public fields as daily_roll_results, plus within-day order only.
create function roll_private.fortune_history() returns jsonb
language sql stable security definer set search_path = '' as $$
  with history as (
    select p.profile_key, r.game_date, r.value,
      row_number() over(partition by r.game_date order by r.rolled_at, p.profile_key) as sequence
    from roll_private.daily_rolls r left join roll_private.players p using(discord_id)
  )
  select jsonb_build_object('count',count(*),'rows',coalesce(jsonb_agg(h),'[]'::jsonb))
  from history h
$$;
create function public.fortune_history() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select roll_private.fortune_history()
$$;
revoke all on function roll_private.fortune_history(), public.fortune_history() from public;
grant execute on function roll_private.fortune_history(), public.fortune_history() to anon, authenticated;
