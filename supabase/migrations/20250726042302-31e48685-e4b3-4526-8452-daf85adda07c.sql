-- Corrigir URL do webhook na configuração global
UPDATE evolution_api_config 
SET webhook_base_url = 'https://apmsbgwnnmbdzphrhmgf.supabase.co/functions/v1/evolution-webhook'
WHERE webhook_base_url = 'https://apmsbgwnnmbdzphrhmgf.supabase.co/functions/v1/whatsapp-webhook';

-- Corrigir URL do webhook nas configurações do usuário
UPDATE whatsapp_settings 
SET webhook_url = 'https://apmsbgwnnmbdzphrhmgf.supabase.co/functions/v1/evolution-webhook'
WHERE webhook_url = 'https://apmsbgwnnmbdzphrhmgf.supabase.co/functions/v1/whatsapp-webhook';