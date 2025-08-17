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