-- Atualizar a configuração da Evolution API para usar a URL do ngrok
UPDATE evolution_api_config 
SET api_url = 'https://5b20f90522a0.ngrok-free.app',
    webhook_base_url = 'https://apmsbgwnnmbdzphrhmgf.supabase.co/functions/v1/evolution-webhook',
    updated_at = now()
WHERE id = 'c326274f-f80a-4193-b2d1-30e80b751449';