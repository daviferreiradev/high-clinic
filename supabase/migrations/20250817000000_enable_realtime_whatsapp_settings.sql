-- Enable realtime for whatsapp_settings table
-- This allows the React components to receive real-time updates when connection status changes

-- Add whatsapp_settings table to the realtime publication
ALTER publication supabase_realtime ADD TABLE public.whatsapp_settings;

-- Grant necessary permissions for realtime (already have RLS policies, but need these for realtime)
GRANT SELECT ON public.whatsapp_settings TO anon, authenticated;
