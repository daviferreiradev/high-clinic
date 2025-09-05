-- Create Google Calendar credentials table for multi-tenant integration
CREATE TABLE IF NOT EXISTS public.google_credentials (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    access_token TEXT NOT NULL,
    refresh_token TEXT NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    scope TEXT NOT NULL,
    token_type TEXT DEFAULT 'Bearer',
    google_email TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    UNIQUE(user_id) -- One Google account per tenant
);

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_google_credentials_user_id ON public.google_credentials(user_id);
CREATE INDEX IF NOT EXISTS idx_google_credentials_expires_at ON public.google_credentials(expires_at);

-- Enable RLS
ALTER TABLE public.google_credentials ENABLE ROW LEVEL SECURITY;

-- Create RLS policies - users can only manage their own credentials
CREATE POLICY "Users can view their own Google credentials" ON public.google_credentials
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own Google credentials" ON public.google_credentials
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own Google credentials" ON public.google_credentials
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own Google credentials" ON public.google_credentials
    FOR DELETE USING (auth.uid() = user_id);

-- Function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_google_credentials_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = TIMEZONE('utc'::text, NOW());
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically update the updated_at column
CREATE TRIGGER update_google_credentials_updated_at
    BEFORE UPDATE ON public.google_credentials
    FOR EACH ROW
    EXECUTE PROCEDURE update_google_credentials_updated_at();

-- Grant necessary permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON public.google_credentials TO anon, authenticated;