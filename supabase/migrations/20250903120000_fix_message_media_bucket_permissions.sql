-- Fix RLS policies for message-media bucket to allow public access
-- This ensures that images can be viewed in the frontend

-- Update bucket to be public
UPDATE storage.buckets 
SET public = true 
WHERE id = 'message-media';

-- Remove existing policies if they exist to avoid conflicts
DROP POLICY IF EXISTS "Public read access for message media" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload message media" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update message media" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete message media" ON storage.objects;
DROP POLICY IF EXISTS "Service role can manage message media" ON storage.objects;

-- Create policy to allow public read access to message-media
CREATE POLICY "Public read access for message media" 
ON storage.objects FOR SELECT 
USING (bucket_id = 'message-media');

-- Create policy to allow authenticated users to insert media
CREATE POLICY "Authenticated users can upload message media" 
ON storage.objects FOR INSERT 
WITH CHECK (
  bucket_id = 'message-media' 
  AND auth.role() = 'authenticated'
);

-- Create policy to allow service role to manage all files (for webhook)
CREATE POLICY "Service role can manage message media" 
ON storage.objects FOR ALL 
USING (bucket_id = 'message-media' AND auth.role() = 'service_role');
