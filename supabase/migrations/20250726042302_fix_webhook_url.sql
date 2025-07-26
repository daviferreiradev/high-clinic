-- Corrigir URL do webhook na configuração global
-- NOTA: Esta parte foi removida pois a tabela evolution_api_config foi eliminada.
-- As configurações da Evolution API agora são gerenciadas via variáveis de ambiente.

-- Corrigir URL do webhook nas configurações do usuário
UPDATE whatsapp_settings 
SET webhook_url = 'https://apmsbgwnnmbdzphrhmgf.supabase.co/functions/v1/evolution-webhook'
WHERE webhook_url = 'https://apmsbgwnnmbdzphrhmgf.supabase.co/functions/v1/whatsapp-webhook';