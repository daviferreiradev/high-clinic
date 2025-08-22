-- Create view deals_with_details
-- Provides enriched deal records with contact, professional and whatsapp settings details.
-- Safe to rerun (CREATE OR REPLACE VIEW).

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
