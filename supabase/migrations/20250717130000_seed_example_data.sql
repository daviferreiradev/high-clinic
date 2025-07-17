-- Seed data for testing metrics functionality
-- This script creates example data to test the dashboard metrics

-- First, let's create pipeline columns if they don't exist
DO $$
DECLARE
    user_id_var uuid;
    column_id_1 uuid;
    column_id_2 uuid;
    column_id_3 uuid;
    column_id_4 uuid;
    contact_id_1 uuid;
    contact_id_2 uuid;
    contact_id_3 uuid;
    contact_id_4 uuid;
    contact_id_5 uuid;
BEGIN
    -- Get a user ID (you'll need to replace this with actual user ID after authentication)
    -- This is just for testing purposes
    
    -- Create pipeline columns
    INSERT INTO public.pipeline_columns (id, name, color, position, user_id)
    VALUES 
        (gen_random_uuid(), 'Novo Lead', '#3b82f6', 0, auth.uid()),
        (gen_random_uuid(), 'Em Contato', '#f59e0b', 1, auth.uid()),
        (gen_random_uuid(), 'Proposta Enviada', '#8b5cf6', 2, auth.uid()),
        (gen_random_uuid(), 'Fechado', '#10b981', 3, auth.uid())
    ON CONFLICT DO NOTHING;

    -- Get the column IDs
    SELECT id INTO column_id_1 FROM public.pipeline_columns WHERE name = 'Novo Lead' AND user_id = auth.uid();
    SELECT id INTO column_id_2 FROM public.pipeline_columns WHERE name = 'Em Contato' AND user_id = auth.uid();
    SELECT id INTO column_id_3 FROM public.pipeline_columns WHERE name = 'Proposta Enviada' AND user_id = auth.uid();
    SELECT id INTO column_id_4 FROM public.pipeline_columns WHERE name = 'Fechado' AND user_id = auth.uid();

    -- Create example contacts
    INSERT INTO public.contacts (id, user_id, name, whatsapp_number, notes, created_at)
    VALUES 
        (gen_random_uuid(), auth.uid(), 'Maria Silva', '5511987654321', 'Interessada em harmonização facial', now() - interval '5 days'),
        (gen_random_uuid(), auth.uid(), 'João Santos', '5511876543210', 'Quer botox na testa', now() - interval '3 days'),
        (gen_random_uuid(), auth.uid(), 'Ana Costa', '5511765432109', 'Preenchimento labial', now() - interval '2 days'),
        (gen_random_uuid(), auth.uid(), 'Carlos Oliveira', '5511654321098', 'Rinomodelação', now() - interval '1 day'),
        (gen_random_uuid(), auth.uid(), 'Luciana Pereira', '5511543210987', 'Procedimento completo', now())
    ON CONFLICT (whatsapp_number, user_id) DO NOTHING;

    -- Get contact IDs
    SELECT id INTO contact_id_1 FROM public.contacts WHERE name = 'Maria Silva' AND user_id = auth.uid();
    SELECT id INTO contact_id_2 FROM public.contacts WHERE name = 'João Santos' AND user_id = auth.uid();
    SELECT id INTO contact_id_3 FROM public.contacts WHERE name = 'Ana Costa' AND user_id = auth.uid();
    SELECT id INTO contact_id_4 FROM public.contacts WHERE name = 'Carlos Oliveira' AND user_id = auth.uid();
    SELECT id INTO contact_id_5 FROM public.contacts WHERE name = 'Luciana Pereira' AND user_id = auth.uid();

    -- Create example deals
    IF column_id_1 IS NOT NULL AND contact_id_1 IS NOT NULL THEN
        INSERT INTO public.deals (user_id, contact_id, pipeline_column_id, title, value, notes, status, created_at)
        VALUES 
            (auth.uid(), contact_id_1, column_id_4, 'Harmonização Facial - Maria', 1500.00, 'Procedimento realizado com sucesso', 'won', now() - interval '2 days'),
            (auth.uid(), contact_id_2, column_id_3, 'Botox - João', 800.00, 'Aguardando confirmação', 'open', now() - interval '1 day'),
            (auth.uid(), contact_id_3, column_id_2, 'Preenchimento Labial - Ana', 600.00, 'Em negociação', 'open', now()),
            (auth.uid(), contact_id_4, column_id_1, 'Rinomodelação - Carlos', 1200.00, 'Primeiro contato', 'open', now()),
            (auth.uid(), contact_id_5, column_id_4, 'Procedimento Completo - Luciana', 2500.00, 'Cliente satisfeita', 'won', now())
        ON CONFLICT DO NOTHING;
    END IF;

    -- Create example messages
    IF contact_id_1 IS NOT NULL THEN
        INSERT INTO public.messages (user_id, contact_id, content, message_type, is_from_contact, timestamp)
        VALUES 
            (auth.uid(), contact_id_1, 'Olá! Gostaria de saber sobre harmonização facial.', 'text', true, now() - interval '5 days'),
            (auth.uid(), contact_id_1, 'Oi Maria! Claro, vou te explicar sobre o procedimento.', 'text', false, now() - interval '5 days' + interval '10 minutes'),
            (auth.uid(), contact_id_2, 'Oi, quero aplicar botox na testa.', 'text', true, now() - interval '3 days'),
            (auth.uid(), contact_id_2, 'Perfeito João! Posso agendar uma avaliação?', 'text', false, now() - interval '3 days' + interval '15 minutes'),
            (auth.uid(), contact_id_3, 'Tenho interesse em preenchimento labial', 'text', true, now() - interval '2 days')
        ON CONFLICT DO NOTHING;
    END IF;

EXCEPTION
    WHEN OTHERS THEN
        -- Ignore errors for now, this is just seed data
        NULL;
END $$;

-- Create a comment
COMMENT ON TABLE public.pipeline_columns IS 'Seeded with example data for testing';
