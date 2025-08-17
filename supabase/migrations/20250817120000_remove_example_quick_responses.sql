-- Migration to remove example quick responses

-- Delete the example quick responses inserted for demonstration purposes
delete from public.quick_responses
where shortcut in ('ola', 'agendar', 'precos', 'horario', 'endereco');
