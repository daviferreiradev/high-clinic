-- Atualizar nomes das colunas padrão do pipeline para os novos nomes
-- Este script atualiza as colunas existentes para os novos nomes padronizados

-- Atualizar os nomes das colunas padrão
UPDATE public.pipeline_columns 
SET name = 'Novo Lead' 
WHERE name = 'Novo Lead' AND is_default = true;

UPDATE public.pipeline_columns 
SET name = 'Contato Iniciado' 
WHERE name = 'Em Consulta' AND is_default = true;

UPDATE public.pipeline_columns 
SET name = 'Consulta Agendada' 
WHERE name = 'Orçamento Enviado' AND is_default = true;

UPDATE public.pipeline_columns 
SET name = 'Follow-up' 
WHERE name = 'Agendado' AND is_default = true;

UPDATE public.pipeline_columns 
SET name = 'Atendimento Realizado' 
WHERE name = 'Procedimento Realizado' AND is_default = true;

-- Atualizar a função para criar as colunas com os novos nomes
CREATE OR REPLACE FUNCTION public.create_default_pipeline_columns(user_uuid UUID)
RETURNS void AS $$
BEGIN
    INSERT INTO public.pipeline_columns (user_id, name, color, position, is_default)
    VALUES 
        (user_uuid, 'Novo Lead', '#3B82F6', 1, true),
        (user_uuid, 'Contato Iniciado', '#F59E0B', 2, true),
        (user_uuid, 'Consulta Agendada', '#8B5CF6', 3, true),
        (user_uuid, 'Follow-up', '#10B981', 4, true),
        (user_uuid, 'Atendimento Realizado', '#059669', 5, true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
