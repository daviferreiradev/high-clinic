-- CRM Harmoniza - Schema para Clínicas de Estética
-- Tabelas principais para gerenciar leads, deals, conversas e pipeline

-- Tabela de perfis de usuário (profissionais das clínicas)
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    full_name TEXT NOT NULL,
    clinic_name TEXT NOT NULL,
    whatsapp_business_id TEXT,
    whatsapp_access_token TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Tabela de colunas do pipeline (personalizáveis)
CREATE TABLE public.pipeline_columns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    color TEXT DEFAULT '#3B82F6',
    position INTEGER NOT NULL,
    is_default BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Tabela de contatos/leads
CREATE TABLE public.contacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    whatsapp_number TEXT NOT NULL,
    name TEXT,
    profile_picture_url TEXT,
    email TEXT,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(user_id, whatsapp_number)
);

-- Tabela de deals/negócios
CREATE TABLE public.deals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    contact_id UUID REFERENCES public.contacts(id) ON DELETE CASCADE NOT NULL,
    pipeline_column_id UUID REFERENCES public.pipeline_columns(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    value DECIMAL(10,2) DEFAULT 0.00,
    currency TEXT DEFAULT 'BRL',
    status TEXT DEFAULT 'open' CHECK (status IN ('open', 'won', 'lost')),
    notes TEXT,
    expected_close_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Tabela de mensagens do WhatsApp
CREATE TABLE public.messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    contact_id UUID REFERENCES public.contacts(id) ON DELETE CASCADE NOT NULL,
    whatsapp_message_id TEXT,
    content TEXT NOT NULL,
    message_type TEXT DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'audio', 'video', 'document')),
    is_from_contact BOOLEAN DEFAULT true,
    media_url TEXT,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT now(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Tabela de configurações do WhatsApp Business
CREATE TABLE public.whatsapp_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    webhook_url TEXT,
    verify_token TEXT,
    is_connected BOOLEAN DEFAULT false,
    last_sync TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(user_id)
);

-- Habilitar Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pipeline_columns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whatsapp_settings ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para profiles
CREATE POLICY "Users can view their own profile"
    ON public.profiles FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile"
    ON public.profiles FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Políticas RLS para pipeline_columns
CREATE POLICY "Users can manage their own pipeline columns"
    ON public.pipeline_columns FOR ALL
    USING (auth.uid() = user_id);

-- Políticas RLS para contacts
CREATE POLICY "Users can manage their own contacts"
    ON public.contacts FOR ALL
    USING (auth.uid() = user_id);

-- Políticas RLS para deals
CREATE POLICY "Users can manage their own deals"
    ON public.deals FOR ALL
    USING (auth.uid() = user_id);

-- Políticas RLS para messages
CREATE POLICY "Users can manage their own messages"
    ON public.messages FOR ALL
    USING (auth.uid() = user_id);

-- Políticas RLS para whatsapp_settings
CREATE POLICY "Users can manage their own WhatsApp settings"
    ON public.whatsapp_settings FOR ALL
    USING (auth.uid() = user_id);

-- Função para criar perfil automaticamente
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
    INSERT INTO public.profiles (user_id, full_name, clinic_name)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', 'Novo Usuário'),
        COALESCE(NEW.raw_user_meta_data->>'clinic_name', 'Minha Clínica')
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger para criar perfil automaticamente
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- Função para criar colunas padrão do pipeline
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

-- Função para atualizar timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers para atualizar updated_at
CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_pipeline_columns_updated_at
    BEFORE UPDATE ON public.pipeline_columns
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_contacts_updated_at
    BEFORE UPDATE ON public.contacts
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_deals_updated_at
    BEFORE UPDATE ON public.deals
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_whatsapp_settings_updated_at
    BEFORE UPDATE ON public.whatsapp_settings
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Índices para performance
CREATE INDEX idx_contacts_user_id ON public.contacts(user_id);
CREATE INDEX idx_contacts_whatsapp_number ON public.contacts(whatsapp_number);
CREATE INDEX idx_deals_user_id ON public.deals(user_id);
CREATE INDEX idx_deals_contact_id ON public.deals(contact_id);
CREATE INDEX idx_deals_pipeline_column_id ON public.deals(pipeline_column_id);
CREATE INDEX idx_messages_user_id ON public.messages(user_id);
CREATE INDEX idx_messages_contact_id ON public.messages(contact_id);
CREATE INDEX idx_messages_timestamp ON public.messages(timestamp);
CREATE INDEX idx_pipeline_columns_user_id ON public.pipeline_columns(user_id);
CREATE INDEX idx_pipeline_columns_position ON public.pipeline_columns(position);