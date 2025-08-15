-- Create quick_responses table
create table public.quick_responses (
    id uuid default gen_random_uuid() primary key,
    name text not null check (length(name) <= 100),
    shortcut text not null check (length(shortcut) <= 50 and shortcut ~ '^[a-zA-Z0-9_-]+$'),
    content text not null check (length(content) <= 2000),
    user_id uuid references auth.users(id) on delete cascade not null,
    usage_count integer default 0,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
    
    -- Ensure shortcut is unique per user
    unique(user_id, shortcut)
);

-- Enable RLS
alter table public.quick_responses enable row level security;

-- Create RLS policies
create policy "Users can view own quick responses" 
on public.quick_responses for select 
using (auth.uid() = user_id);

create policy "Users can insert own quick responses" 
on public.quick_responses for insert 
with check (auth.uid() = user_id);

create policy "Users can update own quick responses" 
on public.quick_responses for update 
using (auth.uid() = user_id);

create policy "Users can delete own quick responses" 
on public.quick_responses for delete 
using (auth.uid() = user_id);

-- Create indexes for better performance
create index quick_responses_user_id_idx on public.quick_responses(user_id);
create index quick_responses_shortcut_idx on public.quick_responses(user_id, shortcut);
create index quick_responses_name_idx on public.quick_responses(user_id, name);

-- Create trigger for updated_at
create or replace function public.update_updated_at_column()
returns trigger as $$
begin
    new.updated_at = now();
    return new;
end;
$$ language plpgsql;

create trigger update_quick_responses_updated_at 
    before update on public.quick_responses
    for each row execute function public.update_updated_at_column();

-- Insert some example quick responses for demonstration
insert into public.quick_responses (name, shortcut, content, user_id) values
('Boas-vindas', 'ola', 'Olá! 👋 Seja bem-vindo(a) à nossa clínica. Como posso ajudá-lo(a) hoje?', 
 (select id from auth.users limit 1)),
('Agendamento', 'agendar', 'Para agendar uma consulta, preciso de algumas informações. Qual seria o melhor dia e horário para você?', 
 (select id from auth.users limit 1)),
('Preços', 'precos', 'Nossos procedimentos têm preços que variam conforme a complexidade. Você gostaria de saber sobre qual tratamento específico?', 
 (select id from auth.users limit 1)),
('Horário de Funcionamento', 'horario', 'Funcionamos de segunda a sexta das 8h às 18h, e aos sábados das 8h às 12h. Domingo fechado.', 
 (select id from auth.users limit 1)),
('Localização', 'endereco', 'Estamos localizados na Rua das Flores, 123 - Centro. Temos estacionamento próprio disponível.', 
 (select id from auth.users limit 1));
