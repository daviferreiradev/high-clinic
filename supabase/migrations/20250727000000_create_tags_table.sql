-- Create tags table
CREATE TABLE IF NOT EXISTS public.tags (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(30) NOT NULL,
    color VARCHAR(7) NOT NULL DEFAULT '#3b82f6',
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Add unique constraint to prevent duplicate tag names per user
ALTER TABLE public.tags ADD CONSTRAINT unique_tag_name_per_user UNIQUE (user_id, name);

-- Create index for performance
CREATE INDEX idx_tags_user_id ON public.tags(user_id);

-- Enable RLS
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own tags" ON public.tags
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own tags" ON public.tags
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own tags" ON public.tags
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own tags" ON public.tags
    FOR DELETE USING (auth.uid() = user_id);

-- Create junction table for deal tags (many-to-many relationship)
CREATE TABLE IF NOT EXISTS public.deal_tags (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    deal_id UUID NOT NULL REFERENCES public.deals(id) ON DELETE CASCADE,
    tag_id UUID NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Add unique constraint to prevent duplicate tag assignments
ALTER TABLE public.deal_tags ADD CONSTRAINT unique_deal_tag UNIQUE (deal_id, tag_id);

-- Create indexes for performance
CREATE INDEX idx_deal_tags_deal_id ON public.deal_tags(deal_id);
CREATE INDEX idx_deal_tags_tag_id ON public.deal_tags(tag_id);

-- Enable RLS for deal_tags
ALTER TABLE public.deal_tags ENABLE ROW LEVEL SECURITY;

-- Create policies for deal_tags
CREATE POLICY "Users can view their own deal tags" ON public.deal_tags
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.deals 
            WHERE deals.id = deal_tags.deal_id 
            AND deals.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert their own deal tags" ON public.deal_tags
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.deals 
            WHERE deals.id = deal_tags.deal_id 
            AND deals.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update their own deal tags" ON public.deal_tags
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.deals 
            WHERE deals.id = deal_tags.deal_id 
            AND deals.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete their own deal tags" ON public.deal_tags
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.deals 
            WHERE deals.id = deal_tags.deal_id 
            AND deals.user_id = auth.uid()
        )
    );

-- Add updated_at trigger for tags table
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = TIMEZONE('utc'::text, NOW());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER handle_tags_updated_at
    BEFORE UPDATE ON public.tags
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();
