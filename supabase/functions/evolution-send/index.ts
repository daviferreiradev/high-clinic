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

// Função para obter configuração da Evolution API via variáveis de ambiente
function getEvolutionConfig() {
  const api_url = Deno.env.get('EVOLUTION_API_URL')
  const global_api_key = Deno.env.get('EVOLUTION_API_KEY')

  if (!api_url || !global_api_key) {
    throw new Error('EVOLUTION_API_URL and EVOLUTION_API_KEY environment variables must be set')
  }

  return {
    api_url,
    global_api_key
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    if (req.method === 'POST') {
      const body = await req.json()
      console.log('Send message request:', body)

      const { user_id, contact_id, message, message_type = 'text', media_url } = body

      if (!user_id || !contact_id || !message) {
        return new Response('Missing required fields', { status: 400 })
      }

      // Get Evolution API configuration from environment variables
      let config
      try {
        config = getEvolutionConfig()
      } catch (error) {
        console.error('Evolution API configuration error:', error.message)
        return new Response('Evolution API not configured', { status: 500 })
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

      // Send message via Evolution API
      const messagePayload: any = {
        number: `${contact.whatsapp_number}@s.whatsapp.net`,
        options: {
          delay: 1200,
          presence: 'composing',
          linkPreview: false
        }
      }

      if (message_type === 'text') {
        messagePayload.textMessage = {
          text: message
        }
      } else if (message_type === 'media' && media_url) {
        messagePayload.mediaMessage = {
          mediatype: 'image', // or video, audio, document
          media: media_url,
          caption: message
        }
      }

      const messageResponse = await fetch(`${config.api_url}/message/sendText/${settings.evolution_instance_name}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': config.global_api_key
        },
        body: JSON.stringify(messagePayload)
      })

      const messageData = await messageResponse.json()
      console.log('Evolution API response:', messageData)

      if (!messageResponse.ok) {
        console.error('Failed to send message:', messageData)
        return new Response(`Failed to send message: ${messageData.message || 'Unknown error'}`, { status: 400 })
      }

      // Save message to database
      const { data: savedMessage, error: saveError } = await supabase
        .from('messages')
        .insert({
          user_id: user_id,
          contact_id: contact_id,
          whatsapp_message_id: messageData.key?.id,
          content: message,
          message_type: message_type,
          media_url: media_url,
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
        message_id: messageData.key?.id,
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