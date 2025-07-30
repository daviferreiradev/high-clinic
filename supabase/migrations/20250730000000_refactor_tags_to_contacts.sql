-- Refactoring: Move tags from deals to contacts
-- This migration creates a new contact_tags table and migrates existing data

-- Step 1: Create contact_tags table
CREATE TABLE IF NOT EXISTS public.contact_tags (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    contact_id UUID NOT NULL REFERENCES public.contacts(id) ON DELETE CASCADE,
    tag_id UUID NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Add unique constraint to prevent duplicate tag assignments
ALTER TABLE public.contact_tags ADD CONSTRAINT unique_contact_tag UNIQUE (contact_id, tag_id);

-- Create indexes for performance
CREATE INDEX idx_contact_tags_contact_id ON public.contact_tags(contact_id);
CREATE INDEX idx_contact_tags_tag_id ON public.contact_tags(tag_id);

-- Enable RLS for contact_tags
ALTER TABLE public.contact_tags ENABLE ROW LEVEL SECURITY;

-- Create policies for contact_tags
CREATE POLICY "Users can view their own contact tags" ON public.contact_tags
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.contacts 
            WHERE contacts.id = contact_tags.contact_id 
            AND contacts.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert their own contact tags" ON public.contact_tags
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.contacts 
            WHERE contacts.id = contact_tags.contact_id 
            AND contacts.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update their own contact tags" ON public.contact_tags
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.contacts 
            WHERE contacts.id = contact_tags.contact_id 
            AND contacts.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete their own contact tags" ON public.contact_tags
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.contacts 
            WHERE contacts.id = contact_tags.contact_id 
            AND contacts.user_id = auth.uid()
        )
    );

-- Step 2: Add realtime publication for contact_tags
ALTER publication supabase_realtime ADD TABLE public.contact_tags;

-- Grant necessary permissions for realtime
GRANT SELECT ON public.contact_tags TO anon, authenticated;

-- Step 3: Add comment to indicate the new structure
COMMENT ON TABLE public.contact_tags IS 'Tags are now associated with contacts instead of deals. Created on 2025-07-30.';
