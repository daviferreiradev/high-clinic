-- Cria colunas padrão do pipeline para usuários existentes que não têm colunas
INSERT INTO public.pipeline_columns (user_id, name, color, position, is_default)
SELECT DISTINCT p.user_id, 'Novo Lead', '#3B82F6', 1, true
FROM public.profiles p
LEFT JOIN public.pipeline_columns pc ON p.user_id = pc.user_id
WHERE pc.user_id IS NULL;

INSERT INTO public.pipeline_columns (user_id, name, color, position, is_default)
SELECT DISTINCT p.user_id, 'Em Consulta', '#F59E0B', 2, true
FROM public.profiles p
LEFT JOIN public.pipeline_columns pc ON p.user_id = pc.user_id AND pc.name = 'Em Consulta'
WHERE pc.user_id IS NULL;

INSERT INTO public.pipeline_columns (user_id, name, color, position, is_default)
SELECT DISTINCT p.user_id, 'Orçamento Enviado', '#8B5CF6', 3, true
FROM public.profiles p
LEFT JOIN public.pipeline_columns pc ON p.user_id = pc.user_id AND pc.name = 'Orçamento Enviado'
WHERE pc.user_id IS NULL;

INSERT INTO public.pipeline_columns (user_id, name, color, position, is_default)
SELECT DISTINCT p.user_id, 'Agendado', '#10B981', 4, true
FROM public.profiles p
LEFT JOIN public.pipeline_columns pc ON p.user_id = pc.user_id AND pc.name = 'Agendado'
WHERE pc.user_id IS NULL;

INSERT INTO public.pipeline_columns (user_id, name, color, position, is_default)
SELECT DISTINCT p.user_id, 'Procedimento Realizado', '#059669', 5, true
FROM public.profiles p
LEFT JOIN public.pipeline_columns pc ON p.user_id = pc.user_id AND pc.name = 'Procedimento Realizado'
WHERE pc.user_id IS NULL;