-- Migração para Evolution API v2
-- Remove colunas específicas da API oficial do WhatsApp/Facebook
ALTER TABLE whatsapp_settings 
DROP COLUMN IF EXISTS phone_number_id,
DROP COLUMN IF EXISTS business_account_id,
DROP COLUMN IF EXISTS app_id,
DROP COLUMN IF EXISTS access_token,
DROP COLUMN IF EXISTS webhook_verify_token;

-- Adiciona colunas específicas para Evolution API
ALTER TABLE whatsapp_settings
ADD COLUMN evolution_api_url TEXT,
ADD COLUMN evolution_api_key TEXT,
ADD COLUMN evolution_instance_name TEXT UNIQUE,
ADD COLUMN evolution_instance_token TEXT,
ADD COLUMN qr_code TEXT,
ADD COLUMN qr_code_base64 TEXT,
ADD COLUMN instance_status TEXT DEFAULT 'disconnected',
ADD COLUMN phone_number TEXT,
ADD COLUMN profile_name TEXT,
ADD COLUMN profile_picture_url TEXT;

-- Atualiza os valores padrão para Evolution API
UPDATE whatsapp_settings 
SET 
  connection_status = 'disconnected',
  is_connected = false,
  evolution_instance_name = CONCAT('instance_', user_id),
  webhook_url = CONCAT('https://apmsbgwnnmbdzphrhmgf.supabase.co/functions/v1/evolution-webhook/', user_id)
WHERE connection_status = 'connected';

-- Cria tabela para configurações globais da Evolution API
CREATE TABLE IF NOT EXISTS evolution_api_config (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  api_url TEXT NOT NULL DEFAULT 'https://api.evolution.com.br',
  global_api_key TEXT,
  webhook_base_url TEXT NOT NULL DEFAULT 'https://apmsbgwnnmbdzphrhmgf.supabase.co/functions/v1/evolution-webhook',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Insere configuração padrão se não existir
INSERT INTO evolution_api_config (api_url, webhook_base_url)
SELECT 'https://api.evolution.com.br', 'https://apmsbgwnnmbdzphrhmgf.supabase.co/functions/v1/evolution-webhook'
WHERE NOT EXISTS (SELECT 1 FROM evolution_api_config);

-- Habilita RLS na nova tabela
ALTER TABLE evolution_api_config ENABLE ROW LEVEL SECURITY;

-- Policy para administradores (por enquanto, permite a todos os usuários autenticados)
CREATE POLICY "Authenticated users can manage evolution config" ON evolution_api_config
FOR ALL USING (auth.uid() IS NOT NULL);

-- Adiciona trigger de updated_at para evolution_api_config
CREATE TRIGGER update_evolution_api_config_updated_at
  BEFORE UPDATE ON evolution_api_config
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();