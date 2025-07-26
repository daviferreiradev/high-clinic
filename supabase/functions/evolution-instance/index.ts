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
      console.log('Evolution API instance request:', body)

      const { user_id, action } = body

      if (!user_id) {
        return new Response('Missing user_id', { status: 400 })
      }

      // Use Evolution API configuration with ngrok support
      const config = {
        api_url: Deno.env.get('EVOLUTION_API_URL') || 'http://localhost:8080',
        global_api_key: Deno.env.get('EVOLUTION_API_KEY') || '',
        webhook_base_url: `${Deno.env.get('SUPABASE_URL')}/functions/v1/evolution-webhook`
      }

      if (!config.global_api_key) {
        console.error('EVOLUTION_API_KEY not configured in Supabase secrets')
        return new Response('Evolution API key not configured', { status: 500 })
      }

      // Get or create WhatsApp settings for user
      let { data: settings, error: settingsError } = await supabase
        .from('whatsapp_settings')
        .select('*')
        .eq('user_id', user_id)
        .single()

      if (settingsError) {
        // Create settings if not exists
        const instanceName = `instance_${user_id.replace(/-/g, '_')}`
        const { data: newSettings, error: createError } = await supabase
          .from('whatsapp_settings')
          .insert({
            user_id: user_id,
            evolution_instance_name: instanceName,
            webhook_url: `${config.webhook_base_url}/${user_id}`,
            connection_status: 'disconnected',
            is_connected: false
          })
          .select()
          .single()

        if (createError) {
          console.error('Error creating settings:', createError)
          return new Response('Error creating settings', { status: 500 })
        }
        settings = newSettings
      }

      if (action === 'create_instance') {
        return await createInstance(settings, config)
      } else if (action === 'get_qrcode') {
        return await getQRCode(settings, config)
      } else if (action === 'get_status') {
        return await getInstanceStatus(settings, config)
      } else if (action === 'delete_instance') {
        return await deleteInstance(settings, config)
      }

      return new Response('Invalid action', { status: 400 })
    }

    return new Response('Method not allowed', { status: 405 })
  } catch (error) {
    console.error('Evolution instance error:', error)
    return new Response('Internal server error', { status: 500 })
  }
})

async function createInstance(settings: any, config: any) {
  try {
    console.log('Creating Evolution API instance:', settings.evolution_instance_name)
    console.log('API URL:', config.api_url)
    console.log('API Key available:', !!config.global_api_key)

    const requestBody = {
      instanceName: settings.evolution_instance_name,
      token: config.global_api_key,
      qrcode: true,
      integration: 'WHATSAPP-BUSINESS',
      webhookUrl: settings.webhook_url,
      webhookByEvents: false,
      webhookBase64: false,
      events: [
        'APPLICATION_STARTUP',
        'QRCODE_UPDATED',
        'MESSAGES_UPSERT',
        'MESSAGES_UPDATE',
        'MESSAGES_DELETE',
        'SEND_MESSAGE',
        'CONTACTS_SET',
        'CONTACTS_UPSERT',
        'CONTACTS_UPDATE',
        'PRESENCE_UPDATE',
        'CHATS_SET',
        'CHATS_UPSERT',
        'CHATS_UPDATE',
        'CHATS_DELETE',
        'GROUPS_UPSERT',
        'GROUP_UPDATE',
        'GROUP_PARTICIPANTS_UPDATE',
        'CONNECTION_UPDATE',
        'CALL',
        'NEW_JWT_TOKEN'
      ]
    }

    console.log('Request body:', JSON.stringify(requestBody, null, 2))

    const response = await fetch(`${config.api_url}/instance/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': config.global_api_key || ''
      },
      body: JSON.stringify(requestBody)
    })

    const data = await response.json()
    console.log('Evolution API response:', data)

    if (!response.ok) {
      throw new Error(`Evolution API error: ${data.message || 'Unknown error'}`)
    }

    // Update database with instance info
    const { error: updateError } = await supabase
      .from('whatsapp_settings')
      .update({
        evolution_instance_token: data.instance?.token,
        connection_status: 'connecting',
        instance_status: 'connecting',
        last_sync: new Date().toISOString()
      })
      .eq('user_id', settings.user_id)

    if (updateError) {
      console.error('Error updating settings:', updateError)
    }

    return new Response(JSON.stringify({
      success: true,
      instance: data.instance,
      qrcode: data.qrcode
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (error) {
    console.error('Error creating instance:', error)
    return new Response(JSON.stringify({
      error: 'Failed to create instance',
      details: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
}

async function getQRCode(settings: any, config: any) {
  try {
    console.log('Getting QR Code for instance:', settings.evolution_instance_name)

    const response = await fetch(`${config.api_url}/instance/connect/${settings.evolution_instance_name}`, {
      method: 'GET',
      headers: {
        'apikey': config.global_api_key || ''
      }
    })

    const data = await response.json()
    console.log('QR Code response:', data)

    if (!response.ok) {
      throw new Error(`Evolution API error: ${data.message || 'Unknown error'}`)
    }

    // Update database with QR code
    const { error: updateError } = await supabase
      .from('whatsapp_settings')
      .update({
        qr_code: data.code,
        qr_code_base64: data.base64,
        last_sync: new Date().toISOString()
      })
      .eq('user_id', settings.user_id)

    if (updateError) {
      console.error('Error updating QR code:', updateError)
    }

    return new Response(JSON.stringify({
      success: true,
      qrcode: data.base64,
      code: data.code
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (error) {
    console.error('Error getting QR code:', error)
    return new Response(JSON.stringify({
      error: 'Failed to get QR code',
      details: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
}

async function getInstanceStatus(settings: any, config: any) {
  try {
    console.log('Getting status for instance:', settings.evolution_instance_name)

    const response = await fetch(`${config.api_url}/instance/connectionState/${settings.evolution_instance_name}`, {
      method: 'GET',
      headers: {
        'apikey': config.global_api_key || ''
      }
    })

    const data = await response.json()
    console.log('Instance status response:', data)

    if (!response.ok) {
      throw new Error(`Evolution API error: ${data.message || 'Unknown error'}`)
    }

    // Update database with status
    const isConnected = data.state === 'open'
    const { error: updateError } = await supabase
      .from('whatsapp_settings')
      .update({
        instance_status: data.state,
        connection_status: isConnected ? 'connected' : 'disconnected',
        is_connected: isConnected,
        last_sync: new Date().toISOString()
      })
      .eq('user_id', settings.user_id)

    if (updateError) {
      console.error('Error updating status:', updateError)
    }

    return new Response(JSON.stringify({
      success: true,
      state: data.state,
      isConnected: isConnected
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (error) {
    console.error('Error getting status:', error)
    return new Response(JSON.stringify({
      error: 'Failed to get status',
      details: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
}

async function deleteInstance(settings: any, config: any) {
  try {
    console.log('Deleting instance:', settings.evolution_instance_name)

    const response = await fetch(`${config.api_url}/instance/delete/${settings.evolution_instance_name}`, {
      method: 'DELETE',
      headers: {
        'apikey': config.global_api_key || ''
      }
    })

    if (response.ok) {
      // Reset settings in database
      const { error: updateError } = await supabase
        .from('whatsapp_settings')
        .update({
          evolution_instance_token: null,
          qr_code: null,
          qr_code_base64: null,
          instance_status: 'disconnected',
          connection_status: 'disconnected',
          is_connected: false,
          last_sync: new Date().toISOString()
        })
        .eq('user_id', settings.user_id)

      if (updateError) {
        console.error('Error updating settings after delete:', updateError)
      }
    }

    return new Response(JSON.stringify({
      success: true,
      message: 'Instance deleted successfully'
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (error) {
    console.error('Error deleting instance:', error)
    return new Response(JSON.stringify({
      error: 'Failed to delete instance',
      details: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
}