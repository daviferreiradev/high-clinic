-- Create bucket for message media files
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'message-media',
  'message-media',
  true,
  10485760, -- 10MB limit
  ARRAY[
    'image/jpeg',
    'image/png', 
    'image/gif',
    'image/webp',
    'video/mp4',
    'video/mpeg',
    'video/quicktime',
    'audio/mpeg',
    'audio/mp4',
    'audio/wav',
    'audio/ogg',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/plain'
  ]
);

-- Create policy to allow public read access to message media
CREATE POLICY "Public read access for message media"
ON storage.objects FOR SELECT
USING (bucket_id = 'message-media');

-- Create policy to allow authenticated users to upload message media
CREATE POLICY "Authenticated users can upload message media"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'message-media' 
  AND auth.role() = 'authenticated'
);

-- Create policy to allow authenticated users to update their message media
CREATE POLICY "Authenticated users can update message media"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'message-media' 
  AND auth.role() = 'authenticated'
);

-- Create policy to allow authenticated users to delete their message media
CREATE POLICY "Authenticated users can delete message media"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'message-media' 
  AND auth.role() = 'authenticated'
);
