-- Fix appointment_datetime timezone issue
-- Problem: TIMESTAMP WITH TIME ZONE normalizes to UTC, causing 3-hour offset
-- Solution: Change to TIMESTAMP WITHOUT TIME ZONE to store exact local time
-- This preserves the exact time the user selected without timezone conversion

BEGIN;

-- Drop the view that depends on appointment_datetime
DROP VIEW IF EXISTS public.deals_with_details;

-- Convert existing data from timestamptz to local Brazil time
-- and change column type to timestamp without time zone
ALTER TABLE public.deals 
    ALTER COLUMN appointment_datetime TYPE TIMESTAMP WITHOUT TIME ZONE
    USING CASE 
        WHEN appointment_datetime IS NOT NULL THEN
            appointment_datetime AT TIME ZONE 'America/Sao_Paulo'
        ELSE NULL
    END;

-- Add comment for clarity
COMMENT ON COLUMN public.deals.appointment_datetime IS 
    'Local appointment time without timezone. Stores exact time user selected (Brazil local time).';

-- Recreate the view
CREATE OR REPLACE VIEW public.deals_with_details AS
SELECT
    d.*, -- todas as colunas originais de deals
    c.name AS contact_name,
    c.whatsapp_number,
    p.name AS professional_name,
    ws.evolution_instance_name
FROM public.deals AS d
LEFT JOIN public.contacts AS c ON d.contact_id = c.id
LEFT JOIN public.professionals AS p ON d.professional_id = p.id
LEFT JOIN public.whatsapp_settings AS ws ON d.user_id = ws.user_id;

COMMIT;
