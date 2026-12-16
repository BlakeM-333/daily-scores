-- Gate new purchases only. Existing receipts and the midnight purge stay intact.
create function roll_private.speech_only() returns trigger
language plpgsql set search_path='' as $$
begin
 if new.gesture or new.speech is null or new.cost<>1 then
   raise exception 'Animated taunts are in development';
 end if;
 return new;
end $$;
create trigger speech_only before insert on roll_private.taunts
for each row execute function roll_private.speech_only();
