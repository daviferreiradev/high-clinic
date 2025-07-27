-- Enable realtime for deals and contacts tables
ALTER publication supabase_realtime ADD TABLE public.deals;
ALTER publication supabase_realtime ADD TABLE public.contacts;
ALTER publication supabase_realtime ADD TABLE public.messages;

-- Grant necessary permissions for realtime
GRANT SELECT ON public.deals TO anon, authenticated;
GRANT SELECT ON public.contacts TO anon, authenticated;
GRANT SELECT ON public.messages TO anon, authenticated;
