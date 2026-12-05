-- Audit (P1-2, P1-3): atomic monthly quota reservation, rollback on AI
-- provider failure, and batched counter increment for guest → user merge.
--
-- Previously `/api/generate` checked `usage_counters.generations_count` in a
-- separate SELECT (`checkUsage`) and incremented it only AFTER the AI call
-- finished (`increment_usage_counter`). Concurrent requests sent while an AI
-- call was in flight all observed the pre-call count and bypassed the monthly
-- cap.
--
-- `claim_generation_slot` atomically inserts or increments the period's row
-- BEFORE calling the AI provider, succeeding only when `generations_count <
-- p_limit` (or unconditionally when `p_limit` is null for unlimited plans),
-- and returns the new count — or `null` when the monthly limit has been
-- reached. If the AI provider call subsequently fails, `release_generation_slot`
-- returns the reserved slot (floored at 0).

create or replace function public.claim_generation_slot(
  p_user_id uuid,
  p_period_start date,
  p_period_end date,
  p_limit integer default null
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if p_limit is not null and p_limit <= 0 then
    return null;
  end if;

  insert into public.usage_counters (user_id, period_start, period_end, generations_count)
  values (p_user_id, p_period_start, p_period_end, 1)
  on conflict (user_id, period_start)
  do update set generations_count = public.usage_counters.generations_count + 1
    where p_limit is null or public.usage_counters.generations_count < p_limit
  returning generations_count into v_count;

  return v_count;
end;
$$;

create or replace function public.release_generation_slot(
  p_user_id uuid,
  p_period_start date
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  update public.usage_counters
  set generations_count = greatest(public.usage_counters.generations_count - 1, 0)
  where user_id = p_user_id
    and period_start = p_period_start
  returning generations_count into v_count;

  return coalesce(v_count, 0);
end;
$$;

create or replace function public.increment_usage_counter_by(
  p_user_id uuid,
  p_period_start date,
  p_period_end date,
  p_delta integer
)
returns public.usage_counters
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.usage_counters;
begin
  if p_delta <= 0 then
    select * into v_row
    from public.usage_counters
    where user_id = p_user_id
      and period_start = p_period_start;
    return v_row;
  end if;

  insert into public.usage_counters (user_id, period_start, period_end, generations_count)
  values (p_user_id, p_period_start, p_period_end, p_delta)
  on conflict (user_id, period_start)
  do update set generations_count = public.usage_counters.generations_count + p_delta
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.claim_generation_slot(uuid, date, date, integer) from public, anon, authenticated;
grant execute on function public.claim_generation_slot(uuid, date, date, integer) to service_role;

revoke all on function public.release_generation_slot(uuid, date) from public, anon, authenticated;
grant execute on function public.release_generation_slot(uuid, date) to service_role;

revoke all on function public.increment_usage_counter_by(uuid, date, date, integer) from public, anon, authenticated;
grant execute on function public.increment_usage_counter_by(uuid, date, date, integer) to service_role;
