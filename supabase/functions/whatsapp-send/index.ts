import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
)

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    if (req.method === 'POST') {
      const body = await req.json()
      console.log('Send message request:', body)
      
      const { user_id, contact_id, message } = body
      
      if (!user_id || !contact_id || !message) {
        return new Response('Missing required fields', { status: 400 })
      }
      
      // Get WhatsApp settings
      const { data: settings, error: settingsError } = await supabase
        .from('whatsapp_settings')
        .select('*')
        .eq('user_id', user_id)
        .eq('is_connected', true)
        .single()
      
      if (settingsError || !settings) {
        console.error('WhatsApp not connected:', settingsError)
        return new Response('WhatsApp not connected', { status: 400 })
      }
      
      // Get contact info
      const { data: contact, error: contactError } = await supabase
        .from('contacts')
        .select('whatsapp_number')
        .eq('id', contact_id)
        .eq('user_id', user_id)
        .single()
      
      if (contactError || !contact) {
        console.error('Contact not found:', contactError)
        return new Response('Contact not found', { status: 404 })
      }
      
      // Send message via WhatsApp API
      const messageResponse = await fetch(`https://graph.facebook.com/v18.0/${settings.phone_number_id}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${settings.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: contact.whatsapp_number,
          type: 'text',
          text: {
            body: message
          }
        })
      })
      
      const messageData = await messageResponse.json()
      console.log('WhatsApp API response:', messageData)
      
      if (!messageResponse.ok) {
        console.error('Failed to send message:', messageData)
        return new Response(`Failed to send message: ${messageData.error?.message || 'Unknown error'}`, { status: 400 })
      }
      
      // Save message to database
      const { data: savedMessage, error: saveError } = await supabase
        .from('messages')
        .insert({
          user_id: user_id,
          contact_id: contact_id,
          whatsapp_message_id: messageData.messages?.[0]?.id,
          content: message,
          message_type: 'text',
          is_from_contact: false,
          timestamp: new Date().toISOString()
        })
        .select()
        .single()
      
      if (saveError) {
        console.error('Error saving message:', saveError)
        return new Response('Message sent but failed to save', { status: 500 })
      }
      
      return new Response(JSON.stringify({ 
        success: true, 
        message_id: messageData.messages?.[0]?.id,
        saved_message: savedMessage
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }
    
    return new Response('Method not allowed', { status: 405 })
  } catch (error) {
    console.error('Send message error:', error)
    return new Response('Internal server error', { status: 500 })
  }
})