-- Add new columns to whatsapp_settings table for WhatsApp Embedded Signup
ALTER TABLE public.whatsapp_settings ADD COLUMN IF NOT EXISTS phone_number_id text;
ALTER TABLE public.whatsapp_settings ADD COLUMN IF NOT EXISTS business_account_id text;
ALTER TABLE public.whatsapp_settings ADD COLUMN IF NOT EXISTS app_id text;
ALTER TABLE public.whatsapp_settings ADD COLUMN IF NOT EXISTS access_token text;
ALTER TABLE public.whatsapp_settings ADD COLUMN IF NOT EXISTS webhook_verify_token text DEFAULT 'whatsapp_verify_2025_harmoniza_crm_secure_token';
ALTER TABLE public.whatsapp_settings ADD COLUMN IF NOT EXISTS connection_status text DEFAULT 'disconnected';
ALTER TABLE public.whatsapp_settings ADD COLUMN IF NOT EXISTS last_sync_error text;