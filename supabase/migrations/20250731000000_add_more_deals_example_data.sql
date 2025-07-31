-- Add more example deals for testing financial totals
-- This migration adds additional deals to existing contacts to test the financial display

DO $$
DECLARE
    contact_id_1 uuid;
    contact_id_2 uuid;
    contact_id_3 uuid;
    contact_id_4 uuid;
    contact_id_5 uuid;
    column_id_1 uuid;
    column_id_2 uuid;
    column_id_3 uuid;
    column_id_4 uuid;
BEGIN
    -- Get contact IDs (for existing test contacts)
    SELECT id INTO contact_id_1 FROM public.contacts WHERE name = 'Maria Silva' LIMIT 1;
    SELECT id INTO contact_id_2 FROM public.contacts WHERE name = 'João Santos' LIMIT 1;
    SELECT id INTO contact_id_3 FROM public.contacts WHERE name = 'Ana Costa' LIMIT 1;
    SELECT id INTO contact_id_4 FROM public.contacts WHERE name = 'Carlos Oliveira' LIMIT 1;
    SELECT id INTO contact_id_5 FROM public.contacts WHERE name = 'Luciana Pereira' LIMIT 1;

    -- Get column IDs
    SELECT id INTO column_id_1 FROM public.pipeline_columns WHERE name = 'Novo Lead' LIMIT 1;
    SELECT id INTO column_id_2 FROM public.pipeline_columns WHERE name = 'Em Contato' LIMIT 1;
    SELECT id INTO column_id_3 FROM public.pipeline_columns WHERE name = 'Proposta Enviada' LIMIT 1;
    SELECT id INTO column_id_4 FROM public.pipeline_columns WHERE name = 'Fechado' LIMIT 1;

    -- Add additional deals for existing contacts to show multiple deals per contact
    IF contact_id_1 IS NOT NULL THEN
        INSERT INTO public.deals (user_id, contact_id, pipeline_column_id, title, value, notes, status, created_at)
        VALUES 
            -- Maria Silva - additional deals
            ((SELECT user_id FROM public.contacts WHERE id = contact_id_1), contact_id_1, column_id_4, 'Manutenção Botox - Maria', 400.00, 'Retoque após 6 meses', 'won', now() - interval '1 month'),
            ((SELECT user_id FROM public.contacts WHERE id = contact_id_1), contact_id_1, column_id_2, 'Preenchimento Lábios - Maria', 700.00, 'Novo procedimento solicitado', 'open', now() - interval '1 week'),
            
            -- João Santos - additional deals
            ((SELECT user_id FROM public.contacts WHERE id = contact_id_2), contact_id_2, column_id_4, 'Primeira Sessão Botox - João', 800.00, 'Primeira aplicação', 'won', now() - interval '2 weeks'),
            ((SELECT user_id FROM public.contacts WHERE id = contact_id_2), contact_id_2, column_id_3, 'Preenchimento Bigode Chinês - João', 600.00, 'Proposta em análise', 'open', now() - interval '3 days'),
            
            -- Ana Costa - additional deals
            ((SELECT user_id FROM public.contacts WHERE id = contact_id_3), contact_id_3, column_id_4, 'Skincare Profissional - Ana', 300.00, 'Limpeza de pele', 'won', now() - interval '1 month'),
            
            -- Carlos Oliveira - additional deals  
            ((SELECT user_id FROM public.contacts WHERE id = contact_id_4), contact_id_4, column_id_2, 'Harmonização Mandíbula - Carlos', 950.00, 'Interessado em definir mandíbula', 'open', now() - interval '2 days'),
            
            -- Luciana Pereira - additional deals
            ((SELECT user_id FROM public.contacts WHERE id = contact_id_5), contact_id_5, column_id_4, 'Harmonização Nariz - Luciana', 1200.00, 'Procedimento adicional', 'won', now() - interval '3 weeks'),
            ((SELECT user_id FROM public.contacts WHERE id = contact_id_5), contact_id_5, column_id_3, 'Manutenção Completa - Luciana', 1800.00, 'Pacote de manutenção anual', 'open', now() - interval '5 days')
        ON CONFLICT DO NOTHING;
    END IF;

EXCEPTION
    WHEN OTHERS THEN
        -- Ignore errors for testing
        RAISE NOTICE 'Error adding example deals: %', SQLERRM;
END $$;

-- Comment
COMMENT ON TABLE public.deals IS 'Enhanced with additional example deals for financial totals testing - 2025-07-31';
