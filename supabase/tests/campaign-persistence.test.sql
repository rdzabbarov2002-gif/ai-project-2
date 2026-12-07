begin;
select no_plan();
insert into auth.users (id, email) values ('aaaaaaaa-0000-4000-8000-000000003200','campaign@test.invalid');

-- Fixtures execute with the caller's privileges.
create function pg_temp.attempt(n integer) returns uuid language sql as $$
  select ('32000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid
$$;
create function pg_temp.reserve(k text, n integer) returns text language sql as $$
  select state from public.reserve_campaign_generation(
    'aaaaaaaa-0000-4000-8000-000000003200',k,pg_temp.attempt(n),'2026-12-01','2027-01-01',2)
$$;
create function pg_temp.pack() returns jsonb language sql as $$
  select jsonb_build_object('title','Coffee','goal','Запуск кофейни','days_count',5,
    'input_tokens',8,'output_tokens',12,'items',jsonb_agg(jsonb_build_object(
      'dayNumber',n,'channel','telegram','format','Post','title','Day ' || n,'body','Body') order by n))
  from generate_series(1,5) n
$$;

set local role service_role;
select ok(public.take_rate_limit('campaign-test',1,60), 'service role can record an event using the identity default');
select ok(not public.take_rate_limit('campaign-test',1,60), 'the recorded event limits the next request');
delete from public.rate_limit_events where subject = 'campaign-test';

select is(pg_temp.reserve('campaign',1),'reserved','a new user reserves one slot');
select is(pg_temp.reserve('campaign',2),'busy','duplicate in-flight submission cannot start generation');
select throws_ok($$ select public.save_campaign_generation(pg_temp.attempt(1),
  jsonb_set(pg_temp.pack(),'{title}','""')) $$,'23514',null,'campaign insert failure');
select throws_ok($$ select public.save_campaign_generation(pg_temp.attempt(1),
  jsonb_set(pg_temp.pack(),'{items,4,body}','""')) $$,'23514',null,'last card insert failure');
select is((select count(*) from public.campaigns),0::bigint,'failed item insert rolls back the parent');
select is((select count(*) from public.campaign_items),0::bigint,'no partial set of items');
select public.cancel_campaign_reservation(pg_temp.attempt(1));
select public.cancel_campaign_reservation(pg_temp.attempt(1));

select is(pg_temp.reserve('campaign',3),'reserved','retry after cancellation');
select public.save_campaign_generation(pg_temp.attempt(3),pg_temp.pack()) as campaign_id \gset
select is((select count(*) from public.campaign_items where campaign_id = :'campaign_id'),5::bigint,'saves all five cards');
select ok((select company_profile_id is null from public.campaigns where id = :'campaign_id'),'saves without a profile');
select is(pg_temp.reserve('campaign',4),'saved','replay finds the committed receipt');
select is(public.save_campaign_generation(pg_temp.attempt(3),pg_temp.pack()), :'campaign_id'::uuid,'a repeated save returns the same result');
select public.cancel_campaign_reservation(pg_temp.attempt(3)); -- lost COMMIT reply

select id as card_id from public.campaign_items where campaign_id = :'campaign_id' and day_number = 1 \gset
select is(pg_temp.reserve('card',5),'reserved','regeneration reserves the second slot');
select is(pg_temp.reserve('other',6),'limited','distinct submissions share the same monthly limit');
select throws_ok(format('select public.save_campaign_generation(pg_temp.attempt(5),%L)',
  jsonb_build_object('item_id',:'card_id','title','','body','changed')), '23514',null,'regenerated card update failure');
select is((select body from public.campaign_items where id = :'card_id'),'Body','old card survives failed update');
select public.cancel_campaign_reservation(pg_temp.attempt(5));
select public.cancel_campaign_reservation(pg_temp.attempt(5));
reset role;
select is((select generations_count from public.usage_counters where user_id = 'aaaaaaaa-0000-4000-8000-000000003200'),1,
  'double cancel and cancel after commit leave exactly one charge');

set local role service_role;
select is(pg_temp.reserve('card',7),'reserved','the freed slot can be used again');
update public.campaign_reservations set expires_at = now() where attempt_id = pg_temp.attempt(7);
select is(pg_temp.reserve('card',8),'reserved','next request reclaims a timed-out worker slot');
select throws_ok($$select public.save_campaign_generation(pg_temp.attempt(7),pg_temp.pack())$$,'P0002',null,'old worker cannot save');
select public.cancel_campaign_reservation(pg_temp.attempt(7)); -- late worker cannot refund its replacement
select is(public.save_campaign_generation(pg_temp.attempt(8), jsonb_build_object('item_id',:'card_id',
  'title','Fresh','body','New body','input_tokens',2,'output_tokens',3)), :'card_id'::uuid,'server can save a regenerated card');
select is((select input_tokens + output_tokens from public.campaigns where id = :'campaign_id'),25,
  'regeneration adds provider tokens to the campaign');
select is(pg_temp.reserve('other',9),'limited','stale cancel cannot refund a replacement worker');

-- The existing approval flow must also work with only the explicit server grants.
select lives_ok(format('update public.campaigns set share_token = %L, share_enabled = true,
  share_expires_at = now() + interval ''1 day'', status = ''in_review'' where id = %L',
  repeat('a',48), :'campaign_id'), 'service role can enable an approval link');
select lives_ok(format('update public.campaign_items set status = ''changes_requested'',
  client_comment = ''Please shorten'' where id = %L', :'card_id'),
  'service role can save a public review');
select lives_ok(format('update public.campaigns set share_token = null, share_enabled = false,
  share_expires_at = null, status = ''draft'' where id = %L', :'campaign_id'),
  'service role can revoke an approval link');

-- Nightly cleanup is idempotent, including across a month boundary.
select state from public.reserve_campaign_generation('aaaaaaaa-0000-4000-8000-000000003200',
  'jan',pg_temp.attempt(10),'2027-01-01','2027-02-01',2);
update public.campaign_reservations set expires_at = now();
select public.purge_campaign_reservations();
select public.purge_campaign_reservations();
reset role;
select is((select generations_count from public.usage_counters where user_id = 'aaaaaaaa-0000-4000-8000-000000003200'
  and period_start = '2026-12-01'),2,'purging committed receipts keeps both results charged');
select is((select generations_count from public.usage_counters where user_id = 'aaaaaaaa-0000-4000-8000-000000003200'
  and period_start = '2027-01-01'),0,'abandoned reservation refunded exactly once to its original period');

select ok(not exists (
  select 1 from pg_proc p cross join (values ('anon'),('authenticated')) roles(name)
  where p.pronamespace = 'public'::regnamespace and p.proname in
    ('reserve_campaign_generation','save_campaign_generation','cancel_campaign_reservation','purge_campaign_reservations')
    and has_function_privilege(roles.name,p.oid,'execute')
), 'all reservation and persistence RPCs are server-only');
set local role authenticated;
select throws_ok('delete from public.campaign_reservations','42501',null,'a user cannot cancel another reservation');
set local role anon;
select throws_ok('insert into public.rate_limit_events(subject) values (''x'')','42501',null,'anon cannot write server events');
reset role;
select * from finish();
rollback;
