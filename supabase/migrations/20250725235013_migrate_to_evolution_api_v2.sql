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