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
        return new Response(JSON.stringify({ error: 'Missing code or user_id' }), { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        })
      }
      
      // Exchange code for access token
      const tokenResponse = await fetch(`https://graph.facebook.com/v18.0/oauth/access_token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: APP_ID,
          client_secret: APP_SECRET,
          code: code,
        }),
      })
      
      const tokenData = await tokenResponse.json()
      console.log('Token response:', tokenData)
      
      if (!tokenData.access_token) {
        console.error('No access token received:', tokenData)
        return new Response(JSON.stringify({ error: 'Failed to get access token', details: tokenData }), { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
      }
      
      // Get WhatsApp Business Account info
      const accountResponse = await fetch(`https://graph.facebook.com/v18.0/me/accounts?access_token=${tokenData.access_token}`)
      const accountData = await accountResponse.json()
      console.log('Account data:', accountData)
      
      // Get WhatsApp Business Account ID
      let businessAccountId = null
      if (accountData.data && accountData.data.length > 0) {
        // Get the first business account
        const businessAccount = accountData.data[0]
        businessAccountId = businessAccount.id
      }
      
      // Get phone numbers
      const phoneResponse = await fetch(`https://graph.facebook.com/v18.0/${businessAccountId}/phone_numbers?access_token=${tokenData.access_token}`)
      const phoneData = await phoneResponse.json()
      console.log('Phone data:', phoneData)
      
      let phoneNumberId = null
      if (phoneData.data && phoneData.data.length > 0) {
        phoneNumberId = phoneData.data[0].id
      }
      
      // Save configuration to database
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
      
      // Configure webhook
      await configureWebhook(businessAccountId, tokenData.access_token)
      
      return new Response(JSON.stringify({ 
        success: true, 
        business_account_id: businessAccountId,
        phone_number_id: phoneNumberId 
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }
    
    return new Response('Method not allowed', { status: 405 })
  } catch (error) {
    console.error('OAuth error:', error)
    return new Response(JSON.stringify({ error: 'Internal server error', details: error.message }), { 
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})

async function configureWebhook(businessAccountId: string, accessToken: string) {
  try {
    const webhookUrl = `${Deno.env.get('SUPABASE_URL')}/functions/v1/whatsapp-webhook`
    
    // Subscribe to webhooks
    const subscriptionResponse = await fetch(`https://graph.facebook.com/v18.0/${businessAccountId}/subscribed_apps`, {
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