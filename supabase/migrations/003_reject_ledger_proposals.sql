alter table public.ledger_proposals
  add column rejected_at timestamptz,
  add column rejected_by uuid references auth.users(id);

create or replace function public.reject_ledger_proposal(
  p_proposal_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_proposal public.ledger_proposals%rowtype;
begin
  -- Require an authenticated user.
  if auth.uid() is null then
    raise exception 'Authentication is required to reject a proposal.'
      using errcode = '42501';
  end if;

  -- Lock the proposal and verify ownership.
  select proposal.*
    into v_proposal
  from public.ledger_proposals as proposal
  join public.shops as shop
    on shop.id = proposal.shop_id
  where proposal.id = p_proposal_id
    and proposal.status = 'pending'
    and proposal.created_by = auth.uid()
    and shop.owner_id = auth.uid()
  for update of proposal;

  if not found then
    raise exception 'Proposal not found or already processed.'
      using errcode = 'P0002';
  end if;

  -- Reject the proposal without inserting ledger entries.
  update public.ledger_proposals
  set status = 'rejected',
      rejected_at = now(),
      rejected_by = auth.uid()
  where id = v_proposal.id;

  return jsonb_build_object(
    'proposal_id', v_proposal.id,
    'status', 'rejected',
    'message', 'Ledger proposal rejected successfully.'
  );
end;
$$;

-- Only authenticated users can invoke the function.
revoke all on function public.reject_ledger_proposal(uuid)
  from public, anon;

grant execute on function public.reject_ledger_proposal(uuid)
  to authenticated;