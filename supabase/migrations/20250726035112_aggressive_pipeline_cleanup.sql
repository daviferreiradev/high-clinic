-- Limpeza mais agressiva de colunas duplicadas
-- Manter apenas 1 conjunto de colunas padrão por usuário

-- Primeira etapa: identificar e manter apenas as colunas mais antigas por nome
WITH ranked_columns AS (
  SELECT 
    id,
    user_id,
    name,
    position,
    ROW_NUMBER() OVER (
      PARTITION BY user_id, name 
      ORDER BY created_at ASC
    ) as rn
  FROM pipeline_columns
)
DELETE FROM pipeline_columns 
WHERE id IN (
  SELECT id FROM ranked_columns WHERE rn > 1
);

-- Segunda etapa: garantir que cada usuário tenha exatamente 5 colunas padrão
-- Deletar todas as colunas de usuários que têm mais de 5
DELETE FROM pipeline_columns 
WHERE user_id IN (
  SELECT user_id 
  FROM pipeline_columns 
  GROUP BY user_id 
  HAVING COUNT(*) > 5
);

-- Terceira etapa: recriar as colunas padrão para usuários que ficaram sem
DO $$
DECLARE
  user_record RECORD;
BEGIN
  FOR user_record IN 
    SELECT DISTINCT user_id 
    FROM whatsapp_settings 
    WHERE user_id NOT IN (
      SELECT DISTINCT user_id FROM pipeline_columns
    )
  LOOP
    INSERT INTO pipeline_columns (user_id, name, color, position, is_default)
    VALUES 
      (user_record.user_id, 'Novo Lead', '#3B82F6', 1, true),
      (user_record.user_id, 'Em Consulta', '#F59E0B', 2, true),
      (user_record.user_id, 'Orçamento Enviado', '#8B5CF6', 3, true),
      (user_record.user_id, 'Agendado', '#10B981', 4, true),
      (user_record.user_id, 'Procedimento Realizado', '#059669', 5, true);
  END LOOP;
END
$$;