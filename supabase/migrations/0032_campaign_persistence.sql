-- BYPASSRLS does not confer table privileges. take_rate_limit runs as invoker.
-- An identity default allocates the id internally (no nextval grant required).
grant select (subject, created_at), insert (subject), delete
  on public.rate_limit_events to service_role;
-- Reads include the full saved rows. Restrict writes to generated content and usage.
grant select, insert (user_id, company_profile_id, title, goal, status, days_count, editor_notes,
  ai_provider, ai_model, input_tokens, output_tokens), update (input_tokens, output_tokens)
  on public.campaigns to service_role;
grant select, insert (campaign_id, user_id, day_number, channel, format, title, body,
  cta, visual_idea, status, sort_order), update (title, body, cta, visual_idea, format, status)
  on public.campaign_items to service_role;

-- One receipt per logical submission. Only pending receipts may release a slot.
-- attempt_id fences off a timed-out worker if the same submission is retried.
create table public.campaign_reservations (
  user_id uuid not null references public.users(id) on delete cascade,
  request_key text not null,
  attempt_id uuid not null unique,
  period_start date not null,
  remaining integer,
  result_id uuid,
  expires_at timestamptz not null default (now() + interval '5 minutes'),
  primary key (user_id, request_key)
);
create index campaign_reservations_expiry_idx on public.campaign_reservations (expires_at);
alter table public.campaign_reservations enable row level security;
revoke all on public.campaign_reservations from public, anon, authenticated;
grant select, insert, update, delete on public.campaign_reservations to service_role;

create function public.cancel_campaign_reservation(p_attempt_id uuid) returns void
language plpgsql set search_path = '' as $$
declare
  r public.campaign_reservations;
begin
  delete from public.campaign_reservations
    where attempt_id = p_attempt_id and result_id is null returning * into r;
  if found then
    perform public.release_generation_slot(r.user_id, r.period_start);
  end if;
end;
$$;

-- On the next submission and in the existing nightly purge. Row locks arbitrate
-- expiry vs commit/cancel. Completed receipts can simply be forgotten.
create function public.purge_campaign_reservations(p_user_id uuid default null) returns void
language plpgsql set search_path = '' as $$
declare
  r public.campaign_reservations;
begin
  for r in select * from public.campaign_reservations
    where expires_at <= now() and (p_user_id is null or user_id = p_user_id)
    order by user_id, period_start, attempt_id for update skip locked
  loop
    if r.result_id is null then
      perform public.cancel_campaign_reservation(r.attempt_id);
    else
      delete from public.campaign_reservations where attempt_id = r.attempt_id;
    end if;
  end loop;
end;
$$;

create function public.reserve_campaign_generation(
  p_user_id uuid, p_request_key text, p_attempt_id uuid,
  p_period_start date, p_period_end date, p_limit integer default null
) returns table (state text, remaining integer, result_id uuid)
language plpgsql set search_path = '' as $$
declare
  r public.campaign_reservations;
  used integer;
begin
  -- Serialize identical submissions (including a replay racing a cancellation).
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text || p_request_key, 1));
  perform public.purge_campaign_reservations(p_user_id);
  select * into r from public.campaign_reservations c
    where c.user_id = p_user_id and c.request_key = p_request_key for update;
  if found then
    return query select case when r.result_id is null then 'busy' else 'saved' end,
      r.remaining, r.result_id;
    return;
  end if;

  used := public.claim_generation_slot(p_user_id, p_period_start, p_period_end, p_limit);
  if used is null then
    return query select 'limited'::text, 0, null::uuid;
    return;
  end if;
  insert into public.campaign_reservations (user_id, request_key, attempt_id, period_start, remaining)
    values (p_user_id, p_request_key, p_attempt_id, p_period_start, p_limit - used);
  return query select 'reserved'::text, p_limit - used, null::uuid;
end;
$$;

-- The result and completed receipt become visible in the same transaction.
create function public.save_campaign_generation(p_attempt_id uuid, p_payload jsonb)
returns uuid language plpgsql set search_path = '' as $$
declare
  r public.campaign_reservations;
  saved_id uuid;
  parent_id uuid;
begin
  select * into strict r from public.campaign_reservations where attempt_id = p_attempt_id for update;
  if r.result_id is not null then return r.result_id; end if;
  if r.expires_at <= now() then raise exception 'Campaign reservation expired'; end if;

  if p_payload ? 'item_id' then
    update public.campaign_items set
      title = p_payload->>'title', body = p_payload->>'body', cta = nullif(p_payload->>'cta', ''),
      visual_idea = nullif(p_payload->>'visualIdea', ''), format = coalesce(p_payload->>'format', format),
      status = 'draft'
    where id = (p_payload->>'item_id')::uuid and user_id = r.user_id
    returning id, campaign_id into strict saved_id, parent_id;
    update public.campaigns set
      input_tokens = coalesce(input_tokens, 0) + (p_payload->>'input_tokens')::int,
      output_tokens = coalesce(output_tokens, 0) + (p_payload->>'output_tokens')::int
    where id = parent_id and user_id = r.user_id;
  else
    insert into public.campaigns (user_id, company_profile_id, title, goal, days_count,
      editor_notes, ai_provider, ai_model, input_tokens, output_tokens)
    values (r.user_id, (p_payload->>'company_profile_id')::uuid, p_payload->>'title',
      p_payload->>'goal', (p_payload->>'days_count')::int, p_payload->>'editor_notes',
      p_payload->>'ai_provider', p_payload->>'ai_model', (p_payload->>'input_tokens')::int,
      (p_payload->>'output_tokens')::int) returning id into saved_id;

    if jsonb_array_length(p_payload->'items') is distinct from (p_payload->>'days_count')::int then
      raise exception 'Incomplete campaign';
    end if;
    insert into public.campaign_items (campaign_id, user_id, day_number, channel, format,
      title, body, cta, visual_idea, sort_order)
    select saved_id, r.user_id, (item->>'dayNumber')::int, item->>'channel', item->>'format',
      item->>'title', item->>'body', nullif(item->>'cta', ''), nullif(item->>'visualIdea', ''), n - 1
    from jsonb_array_elements(p_payload->'items') with ordinality as items(item, n);
  end if;
  update public.campaign_reservations set result_id = saved_id, expires_at = now() + interval '1 day'
    where attempt_id = p_attempt_id;
  return saved_id;
end;
$$;

revoke all on function public.reserve_campaign_generation(uuid,text,uuid,date,date,integer),
  public.save_campaign_generation(uuid,jsonb), public.cancel_campaign_reservation(uuid),
  public.purge_campaign_reservations(uuid) from public, anon, authenticated;
grant execute on function public.reserve_campaign_generation(uuid,text,uuid,date,date,integer),
  public.save_campaign_generation(uuid,jsonb), public.cancel_campaign_reservation(uuid),
  public.purge_campaign_reservations(uuid) to service_role;
