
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

const APP_ID = Deno.env.get('FACEBOOK_APP_ID')
const APP_SECRET = Deno.env.get('FACEBOOK_APP_SECRET')

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    if (req.method === 'POST') {
      const body = await req.json()
      console.log('OAuth callback received:', body)
      
      const { code, user_id } = body
      
      if (!code || !user_id) {
        console.error('Missing required parameters:', { code: !!code, user_id: !!user_id })
        return new Response(JSON.stringify({ error: 'Missing code or user_id' }), { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        })
      }

      // Verificar se as credenciais do Facebook estão configuradas
      if (!APP_ID || !APP_SECRET) {
        console.error('Facebook credentials not configured:', { APP_ID: !!APP_ID, APP_SECRET: !!APP_SECRET })
        return new Response(JSON.stringify({ error: 'Facebook credentials not configured' }), { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        })
      }

      // CORREÇÃO: usar exatamente a mesma URL que o frontend
      // Mantendo consistência: https://high-clinic.lovable.app/whatsapp-test
      const redirectUri = 'https://high-clinic.lovable.app/whatsapp-test'
      
      console.log('=== OAUTH DEBUG INFO (Meta v22.0 Format) ===')
      console.log('APP_ID:', APP_ID)
      console.log('redirect_uri (CONSISTENT):', redirectUri)
      console.log('code received:', code.substring(0, 20) + '...')
      console.log('code length:', code.length)
      console.log('API version: v22.0')
      console.log('Content-Type: application/json')
      console.log('================================================')
      
      // CORREÇÃO: Seguir EXATAMENTE o exemplo oficial da Meta
      // Usar v22.0, JSON format, e incluir grant_type
      const tokenResponse = await fetch(`https://graph.facebook.com/v22.0/oauth/access_token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          client_id: APP_ID,
          client_secret: APP_SECRET,
          grant_type: 'authorization_code',
          code: code,
          redirect_uri: redirectUri
        }),
      })
      
      const tokenData = await tokenResponse.json()
      console.log('Token response status:', tokenResponse.status)
      console.log('Token response headers:', Object.fromEntries(tokenResponse.headers.entries()))
      console.log('Token response data:', tokenData)
      
      if (!tokenData.access_token) {
        console.error('No access token received:', tokenData)
        return new Response(JSON.stringify({ 
          error: 'Failed to get access token', 
          details: tokenData,
          facebook_error: tokenData.error,
          debug_info: {
            app_id: APP_ID,
            redirect_uri: redirectUri,
            code_length: code.length,
            api_version: 'v22.0',
            request_format: 'JSON with grant_type'
          }
        }), { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
      }

      console.log('✅ Access token obtained successfully')
      
      // Get WhatsApp Business Account info
      console.log('Fetching WhatsApp Business Account info...')
      const accountResponse = await fetch(`https://graph.facebook.com/v22.0/me/accounts?access_token=${tokenData.access_token}`)
      const accountData = await accountResponse.json()
      console.log('Account response status:', accountResponse.status)
      console.log('Account data:', accountData)
      
      // Get WhatsApp Business Account ID
      let businessAccountId = null
      if (accountData.data && accountData.data.length > 0) {
        // Get the first business account
        const businessAccount = accountData.data[0]
        businessAccountId = businessAccount.id
        console.log('Business Account ID found:', businessAccountId)
      } else {
        console.log('No business accounts found')
      }
      
      // Get phone numbers
      let phoneNumberId = null
      if (businessAccountId) {
        console.log('Fetching phone numbers for business account:', businessAccountId)
        const phoneResponse = await fetch(`https://graph.facebook.com/v22.0/${businessAccountId}/phone_numbers?access_token=${tokenData.access_token}`)
        const phoneData = await phoneResponse.json()
        console.log('Phone response status:', phoneResponse.status)
        console.log('Phone data:', phoneData)
        
        if (phoneData.data && phoneData.data.length > 0) {
          phoneNumberId = phoneData.data[0].id
          console.log('Phone Number ID found:', phoneNumberId)
        } else {
          console.log('No phone numbers found')
        }
      }
      
      // Save configuration to database
      console.log('Saving configuration to database...')
      const { data: settings, error: upsertError } = await supabase
        .from('whatsapp_settings')
        .upsert({
          user_id: user_id,
          app_id: APP_ID,
          business_account_id: businessAccountId,
          phone_number_id: phoneNumberId,
          access_token: tokenData.access_token,
          webhook_verify_token: Deno.env.get('WHATSAPP_VERIFY_TOKEN'),
          connection_status: 'connected',
          is_connected: true,
          last_sync: new Date().toISOString(),
          webhook_url: `${Deno.env.get('SUPABASE_URL')}/functions/v1/whatsapp-webhook`
        })
        .select()
        .single()
      
      if (upsertError) {
        console.error('Error saving WhatsApp settings:', upsertError)
        return new Response(JSON.stringify({ error: 'Error saving settings', details: upsertError }), { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        })
      }

      console.log('✅ Configuration saved successfully')
      
      // Configure webhook
      if (businessAccountId) {
        console.log('Configuring webhook...')
        try {
          await configureWebhook(businessAccountId, tokenData.access_token)
          console.log('✅ Webhook configured successfully')
        } catch (webhookError) {
          console.error('Error configuring webhook:', webhookError)
          // Continue even if webhook configuration fails
        }
      }
      
      return new Response(JSON.stringify({ 
        success: true, 
        business_account_id: businessAccountId,
        phone_number_id: phoneNumberId,
        message: 'WhatsApp Business conectado com sucesso!'
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }
    
    return new Response('Method not allowed', { 
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (error) {
    console.error('OAuth error:', error)
    return new Response(JSON.stringify({ 
      error: 'Internal server error', 
      details: error.message,
      stack: error.stack
    }), { 
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})

async function configureWebhook(businessAccountId: string, accessToken: string) {
  try {
    const webhookUrl = `${Deno.env.get('SUPABASE_URL')}/functions/v1/whatsapp-webhook`
    
    // Subscribe to webhooks
    const subscriptionResponse = await fetch(`https://graph.facebook.com/v22.0/${businessAccountId}/subscribed_apps`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        access_token: accessToken,
        subscribed_fields: ['messages']
      })
    })
    
    const subscriptionData = await subscriptionResponse.json()
    console.log('Webhook subscription response:', subscriptionData)
    
    return subscriptionData
  } catch (error) {
    console.error('Error configuring webhook:', error)
    throw error
  }
}
