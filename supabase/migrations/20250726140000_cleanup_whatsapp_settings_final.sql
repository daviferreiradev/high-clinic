-- Migration: Cleanup final da tabela whatsapp_settings
-- Esta migração garante que a tabela whatsapp_settings esteja em estado consistente
-- após a remoção da tabela evolution_api_config

-- Remover completamente as colunas evolution que não são mais necessárias
-- (já que as configurações são agora via variáveis de ambiente)
ALTER TABLE whatsapp_settings 
DROP COLUMN IF EXISTS evolution_api_key CASCADE,
DROP COLUMN IF EXISTS evolution_api_url CASCADE;

-- Verificar e corrigir constraints problemáticas
DO $$
BEGIN
    -- Remove constraint de evolution_instance_name se existir
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'whatsapp_settings_evolution_instance_name_key'
        AND table_name = 'whatsapp_settings'
    ) THEN
        ALTER TABLE whatsapp_settings DROP CONSTRAINT whatsapp_settings_evolution_instance_name_key;
    END IF;
    
    -- Recria constraint de evolution_instance_name apenas se a coluna existir
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'whatsapp_settings' 
        AND column_name = 'evolution_instance_name'
    ) THEN
        ALTER TABLE whatsapp_settings ADD CONSTRAINT whatsapp_settings_evolution_instance_name_key 
        UNIQUE(evolution_instance_name);
    END IF;
END $$;

-- Verificar e garantir RLS policies estão corretas
DROP POLICY IF EXISTS "Users can view their own whatsapp settings" ON whatsapp_settings;
DROP POLICY IF EXISTS "Users can insert their own whatsapp settings" ON whatsapp_settings;
DROP POLICY IF EXISTS "Users can update their own whatsapp settings" ON whatsapp_settings;
DROP POLICY IF EXISTS "Users can delete their own whatsapp settings" ON whatsapp_settings;

-- Recriar policies de RLS
CREATE POLICY "Users can view their own whatsapp settings" ON whatsapp_settings
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own whatsapp settings" ON whatsapp_settings
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own whatsapp settings" ON whatsapp_settings
    FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own whatsapp settings" ON whatsapp_settings
    FOR DELETE USING (auth.uid() = user_id);

-- Garantir que RLS está habilitado
ALTER TABLE whatsapp_settings ENABLE ROW LEVEL SECURITY;

-- Verificar se há dados órfãos ou inconsistentes e tentar corrigi-los
UPDATE whatsapp_settings 
SET evolution_instance_name = CONCAT('instance_', user_id)
WHERE evolution_instance_name IS NULL AND user_id IS NOT NULL;
