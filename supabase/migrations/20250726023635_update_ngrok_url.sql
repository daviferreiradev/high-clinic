-- Atualizar a configuração da Evolution API para usar a URL do ngrok
-- NOTA: Esta migração foi modificada pois a tabela evolution_api_config foi removida.
-- As configurações da Evolution API agora são gerenciadas via variáveis de ambiente.

-- Esta migração não executa mais nenhuma ação, pois:
-- 1. A tabela evolution_api_config foi removida
-- 2. As configurações são agora gerenciadas via EVOLUTION_API_URL e EVOLUTION_API_KEY

-- Esta migração é mantida apenas para histórico de migração