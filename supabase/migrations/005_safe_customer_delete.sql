-- -- A customer must never cascade-delete financial or communication history.
-- alter table public.ledger_entries
--   drop constraint if exists ledger_entries_shop_id_customer_id_fkey,
--   add constraint ledger_entries_shop_id_customer_id_fkey
--     foreign key (shop_id, customer_id)
--     references public.customers (shop_id, id)
--     on delete restrict;

-- alter table public.messages
--   drop constraint if exists messages_shop_id_customer_id_fkey,
--   add constraint messages_shop_id_customer_id_fkey
--     foreign key (shop_id, customer_id)
--     references public.customers (shop_id, id)
--     on delete restrict;

-- alter table public.promises
--   drop constraint if exists promises_shop_id_customer_id_fkey,
--   add constraint promises_shop_id_customer_id_fkey
--     foreign key (shop_id, customer_id)
--     references public.customers (shop_id, id)
--     on delete restrict;

-- create or replace function public.delete_customer_safely(
--   p_shop_id uuid,
--   p_customer_id uuid
-- )
-- returns jsonb
-- language plpgsql
-- security definer
-- set search_path = ''
-- as $$
-- declare
--   v_customer public.customers%rowtype;
--   v_ledger_entries integer;
--   v_messages integer;
--   v_promises integer;
--   v_pending_proposals integer;
-- begin
--   if auth.uid() is null then
--     raise exception 'Authentication is required to delete a customer.'
--       using errcode = '42501';
--   end if;

--   -- Lock the shop-owned customer row. Foreign-key checks for concurrent child
--   -- inserts must wait until this transaction finishes.
--   select customer.*
--     into v_customer
--   from public.customers as customer
--   join public.shops as shop on shop.id = customer.shop_id
--   where customer.id = p_customer_id
--     and customer.shop_id = p_shop_id
--     and shop.owner_id = auth.uid()
--   for update of customer;

--   if not found then
--     raise exception 'Customer not found in this shop.'
--       using errcode = 'P0002';
--   end if;

--   select count(*)::integer into v_ledger_entries
--   from public.ledger_entries
--   where shop_id = p_shop_id and customer_id = p_customer_id;

--   select count(*)::integer into v_messages
--   from public.messages
--   where shop_id = p_shop_id and customer_id = p_customer_id;

--   select count(*)::integer into v_promises
--   from public.promises
--   where shop_id = p_shop_id and customer_id = p_customer_id;

--   select count(*)::integer into v_pending_proposals
--   from public.ledger_proposals as proposal
--   where proposal.shop_id = p_shop_id
--     and proposal.status = 'pending'
--     and exists (
--       select 1
--       from jsonb_array_elements(proposal.entries) as proposal_entry(entry)
--       where proposal_entry.entry ->> 'customer_id' = p_customer_id::text
--     );

--   if v_ledger_entries > 0
--     or v_messages > 0
--     or v_promises > 0
--     or v_pending_proposals > 0
--   then
--     update public.customers
--     set archived_at = coalesce(archived_at, now())
--     where id = p_customer_id and shop_id = p_shop_id
--     returning * into v_customer;

--     return jsonb_build_object(
--       'deleted', false,
--       'archived', true,
--       'customer', to_jsonb(v_customer),
--       'linkedRecords', jsonb_build_object(
--         'ledgerEntries', v_ledger_entries,
--         'messages', v_messages,
--         'promises', v_promises,
--         'pendingProposals', v_pending_proposals
--       )
--     );
--   end if;

--   delete from public.customers
--   where id = p_customer_id and shop_id = p_shop_id;

--   return jsonb_build_object(
--     'deleted', true,
--     'archived', false,
--     'customerId', p_customer_id
--   );
-- end;
-- $$;

-- revoke all on function public.delete_customer_safely(uuid, uuid)
--   from public, anon;
-- grant execute on function public.delete_customer_safely(uuid, uuid)
--   to authenticated;
