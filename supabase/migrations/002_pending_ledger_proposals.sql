create table public.ledger_proposals (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  source_input text not null,
  entries jsonb not null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  approved_by uuid references auth.users(id),
  constraint ledger_proposals_entries_array
    check (jsonb_typeof(entries) = 'array' and jsonb_array_length(entries) > 0)
);

create index ledger_proposals_shop_created_idx
  on public.ledger_proposals (shop_id, created_at desc);

alter table public.ledger_proposals enable row level security;

create policy "Owners can read their ledger proposals"
on public.ledger_proposals
for select
to authenticated
using (
  created_by = auth.uid()
  and exists (
    select 1
    from public.shops
    where shops.id = ledger_proposals.shop_id
      and shops.owner_id = auth.uid()
  )
);

-- Only the Edge Function's service-role client creates pending proposals.
-- Authenticated clients may read their own proposal but cannot forge or edit it.
revoke all on public.ledger_proposals from anon, authenticated;
grant select on public.ledger_proposals to authenticated;
grant select, insert, update on public.ledger_proposals to service_role;

create or replace function public.approve_ledger_proposal(
  p_proposal_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_proposal public.ledger_proposals%rowtype;
  v_inserted_entries jsonb;
begin
  if auth.uid() is null then
    raise exception 'Authentication is required to approve a proposal.'
      using errcode = '42501';
  end if;

  select proposal.*
    into v_proposal
  from public.ledger_proposals as proposal
  join public.shops as shop on shop.id = proposal.shop_id
  where proposal.id = p_proposal_id
    and proposal.status = 'pending'
    and proposal.created_by = auth.uid()
    and shop.owner_id = auth.uid()
  for update of proposal;

  if not found then
    raise exception 'Proposal not found or already processed.'
      using errcode = 'P0002';
  end if;

    -- Verify every proposed customer belongs to this proposal's shop.
  if exists (
    select 1
    from jsonb_to_recordset(v_proposal.entries) as proposal_entry(
      customer_id uuid
    )
    left join public.customers as customer
      on customer.id = proposal_entry.customer_id
      and customer.shop_id = v_proposal.shop_id
    where customer.id is null
  ) then
    raise exception 'One or more customers do not belong to this shop.'
      using errcode = '23514';
  end if;

  with inserted_rows as (
    insert into public.ledger_entries (
      shop_id,
      customer_id,
      kind,
      amount,
      description,
      entry_date,
      source,
      confidence,
      needs_review
    )
    select
      v_proposal.shop_id,
      proposal_entry.customer_id,
      proposal_entry.kind,
      proposal_entry.amount,
      proposal_entry.description,
      coalesce(
        proposal_entry.entry_date,
        (now() at time zone 'Asia/Karachi')::date
      ),
      'text',
      null,
      false
    from jsonb_to_recordset(v_proposal.entries) as proposal_entry(
      customer_id uuid,
      customer_name text,
      kind text,
      amount numeric,
      description text,
      entry_date date
    )
    returning
      id,
      customer_id,
      kind,
      amount,
      description,
      entry_date,
      source,
      confidence,
      needs_review
  )
  select coalesce(jsonb_agg(to_jsonb(inserted_rows)), '[]'::jsonb)
    into v_inserted_entries
  from inserted_rows;

  update public.ledger_proposals
  set status = 'approved',
      approved_at = now(),
      approved_by = auth.uid()
  where id = v_proposal.id;

  return jsonb_build_object(
    'proposal_id', v_proposal.id,
    'status', 'approved',
    'entries', v_inserted_entries
  );
end;
$$;

revoke all on function public.approve_ledger_proposal(uuid) from public, anon;
grant execute on function public.approve_ledger_proposal(uuid) to authenticated;
