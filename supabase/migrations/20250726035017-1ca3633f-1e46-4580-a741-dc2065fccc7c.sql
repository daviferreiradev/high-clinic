-- Limpar colunas duplicadas no pipeline
-- Manter apenas as colunas únicas por usuário e posição
WITH duplicates AS (
  SELECT id, 
         ROW_NUMBER() OVER (PARTITION BY user_id, name, position ORDER BY created_at) as rn
  FROM pipeline_columns
)
DELETE FROM pipeline_columns 
WHERE id IN (
  SELECT id FROM duplicates WHERE rn > 1
);

-- Verificar se existem colunas padrão para usuários
-- Se não existirem, criar as colunas padrão corretas
DO $$
DECLARE
  user_record RECORD;
  existing_columns INTEGER;
BEGIN
  -- Para cada usuário que não tem colunas de pipeline
  FOR user_record IN 
    SELECT DISTINCT user_id FROM whatsapp_settings 
    WHERE user_id NOT IN (
      SELECT DISTINCT user_id FROM pipeline_columns
    )
  LOOP
    -- Criar colunas padrão para este usuário
    INSERT INTO pipeline_columns (user_id, name, color, position, is_default)
    VALUES 
      (user_record.user_id, 'Novo Lead', '#3B82F6', 1, true),
      (user_record.user_id, 'Em Consulta', '#F59E0B', 2, true),
      (user_record.user_id, 'Orçamento Enviado', '#8B5CF6', 3, true),
      (user_record.user_id, 'Agendado', '#10B981', 4, true),
      (user_record.user_id, 'Procedimento Realizado', '#059669', 5, true);
  END LOOP;
  
  -- Para usuários que já têm algumas colunas, verificar se precisam das padrão
  FOR user_record IN 
    SELECT user_id, COUNT(*) as col_count 
    FROM pipeline_columns 
    GROUP BY user_id 
    HAVING COUNT(*) < 5
  LOOP
    -- Verificar quais colunas estão faltando e adicionar
    IF NOT EXISTS (SELECT 1 FROM pipeline_columns WHERE user_id = user_record.user_id AND name = 'Novo Lead') THEN
      INSERT INTO pipeline_columns (user_id, name, color, position, is_default)
      VALUES (user_record.user_id, 'Novo Lead', '#3B82F6', 1, true);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pipeline_columns WHERE user_id = user_record.user_id AND name = 'Em Consulta') THEN
      INSERT INTO pipeline_columns (user_id, name, color, position, is_default)
      VALUES (user_record.user_id, 'Em Consulta', '#F59E0B', 2, true);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pipeline_columns WHERE user_id = user_record.user_id AND name = 'Orçamento Enviado') THEN
      INSERT INTO pipeline_columns (user_id, name, color, position, is_default)
      VALUES (user_record.user_id, 'Orçamento Enviado', '#8B5CF6', 3, true);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pipeline_columns WHERE user_id = user_record.user_id AND name = 'Agendado') THEN
      INSERT INTO pipeline_columns (user_id, name, color, position, is_default)
      VALUES (user_record.user_id, 'Agendado', '#10B981', 4, true);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pipeline_columns WHERE user_id = user_record.user_id AND name = 'Procedimento Realizado') THEN
      INSERT INTO pipeline_columns (user_id, name, color, position, is_default)
      VALUES (user_record.user_id, 'Procedimento Realizado', '#059669', 5, true);
    END IF;
  END LOOP;
END
$$;