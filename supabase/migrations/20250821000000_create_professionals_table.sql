-- Create professionals table
CREATE TABLE professionals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create RLS policies for professionals
ALTER TABLE professionals ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only see their own professionals
CREATE POLICY "Users can view own professionals" ON professionals
  FOR SELECT USING (auth.uid() = user_id);

-- Policy: Users can insert their own professionals
CREATE POLICY "Users can insert own professionals" ON professionals
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Policy: Users can update their own professionals
CREATE POLICY "Users can update own professionals" ON professionals
  FOR UPDATE USING (auth.uid() = user_id);

-- Policy: Users can delete their own professionals
CREATE POLICY "Users can delete own professionals" ON professionals
  FOR DELETE USING (auth.uid() = user_id);

-- Create updated_at trigger (only if it doesn't exist)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_proc WHERE proname = 'update_updated_at_column'
    ) THEN
        CREATE FUNCTION update_updated_at_column()
        RETURNS TRIGGER AS $func$
        BEGIN
            NEW.updated_at = timezone('utc'::text, now());
            RETURN NEW;
        END;
        $func$ language 'plpgsql';
    END IF;
END$$;

CREATE TRIGGER update_professionals_updated_at BEFORE UPDATE ON professionals
FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- Create index for performance
CREATE INDEX idx_professionals_user_id ON professionals(user_id);
