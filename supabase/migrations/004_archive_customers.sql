-- Add soft-archive support to customers.
ALTER TABLE public.customers
ADD COLUMN archived_at timestamptz;

-- Remove the existing case-sensitive unique constraint.
ALTER TABLE public.customers
DROP CONSTRAINT IF EXISTS customers_shop_id_name_key;

-- Active customer names must be unique within each shop,
-- regardless of capitalization.
CREATE UNIQUE INDEX customers_shop_active_name_unique
ON public.customers (shop_id, lower(name))
WHERE archived_at IS NULL;

-- Index to make active-customer queries faster.
CREATE INDEX customers_shop_active_idx
ON public.customers (shop_id, name)
WHERE archived_at IS NULL;