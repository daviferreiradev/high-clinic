-- Correção de problemas na tabela whatsapp_settings
-- Remove colunas desnecessárias da Evolution API que agora são configuradas via variáveis de ambiente

-- Remove as colunas evolution_api_key e evolution_api_url pois não são mais necessárias
ALTER TABLE whatsapp_settings 
DROP COLUMN IF EXISTS evolution_api_key,
DROP COLUMN IF EXISTS evolution_api_url;

-- Verifica e corrige possíveis problemas de constraint
-- Remove a constraint unique se ela estiver causando problemas
DO $$ 
BEGIN 
    -- Remove constraint única se existir
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'whatsapp_settings_evolution_instance_name_key'
        AND table_name = 'whatsapp_settings'
    ) THEN
        ALTER TABLE whatsapp_settings DROP CONSTRAINT whatsapp_settings_evolution_instance_name_key;
    END IF;
    
    -- Adiciona constraint única novamente com tratamento de conflitos
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'whatsapp_settings_evolution_instance_name_key'
        AND table_name = 'whatsapp_settings'
    ) THEN
        ALTER TABLE whatsapp_settings ADD CONSTRAINT whatsapp_settings_evolution_instance_name_key 
        UNIQUE(evolution_instance_name);
    END IF;
END $$;
