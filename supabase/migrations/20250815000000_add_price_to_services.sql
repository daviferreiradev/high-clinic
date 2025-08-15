-- Add price column to services table
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS price decimal(10,2) DEFAULT 0.00;

-- Create index for price column for better performance when querying by price
CREATE INDEX IF NOT EXISTS idx_services_price ON public.services(price);

-- Update the RLS policies to include the new price column (no changes needed, existing policies already cover all columns)

-- Add comment to the price column for documentation
COMMENT ON COLUMN public.services.price IS 'Preço do serviço em reais (R$)';
