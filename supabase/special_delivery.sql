-- Special Delivery is exclusive to DattBoxx and requires one opponent.
do $migration$
declare
 original text := pg_get_functiondef('public.buy_taunt(date,text,text,boolean,integer)'::regprocedure);
 updated text;
begin
 updated := replace(original,
  $before$(p_gesture and me not in ('d45242a7ccd6dc47ee58eba1','22adae45a088922f9730f7e0'))$before$,
  $after$(p_gesture and not (me in ('d45242a7ccd6dc47ee58eba1','22adae45a088922f9730f7e0') or (me='74950f186eaeb0c5110b82d3' and p_target<>'all')))$after$);
 if updated = original then raise exception 'Unexpected buy_taunt definition'; end if;
 execute updated;
 alter table roll_private.taunts drop constraint taunt_effects,
 add constraint taunt_effects check (
 cost between 1 and 2 and cost = gesture::int + (speech is not null)::int
 and (not gesture or actor in ('d45242a7ccd6dc47ee58eba1','22adae45a088922f9730f7e0')
 or (actor='74950f186eaeb0c5110b82d3' and target<>'all')));
end
$migration$;
