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

// Get webhook verify token from environment variable
const WEBHOOK_VERIFY_TOKEN = Deno.env.get('WHATSAPP_VERIFY_TOKEN');

if (!WEBHOOK_VERIFY_TOKEN) {
  console.error('WHATSAPP_VERIFY_TOKEN environment variable is not set');
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const url = new URL(req.url)
    
    // Handle webhook verification (GET request)
    if (req.method === 'GET') {
      const mode = url.searchParams.get('hub.mode')
      const token = url.searchParams.get('hub.verify_token')
      const challenge = url.searchParams.get('hub.challenge')
      
      console.log('Webhook verification:', { mode, token, challenge })
      console.log('Expected token:', WEBHOOK_VERIFY_TOKEN)
      
      if (mode === 'subscribe' && token === WEBHOOK_VERIFY_TOKEN) {
        console.log('Webhook verified successfully')
        return new Response(challenge, { 
          headers: { 'Content-Type': 'text/plain' } 
        })
      }
      
      console.error('Verification failed: token mismatch or invalid mode')
      return new Response('Verification failed', { status: 403 })
    }
    
    // Handle webhook notifications (POST request)
    if (req.method === 'POST') {
      const body = await req.json()
      console.log('Webhook received:', JSON.stringify(body, null, 2))
      
      // Process webhook payload
      if (body.object === 'whatsapp_business_account') {
        for (const entry of body.entry || []) {
          for (const change of entry.changes || []) {
            if (change.field === 'messages') {
              await processMessages(change.value)
            }
          }
        }
      }
      
      return new Response('OK', { headers: corsHeaders })
    }
    
    return new Response('Method not allowed', { status: 405 })
  } catch (error) {
    console.error('Webhook error:', error)
    return new Response('Internal server error', { status: 500 })
  }
})

async function processMessages(value: any) {
  console.log('Processing messages:', value)
  
  // Get phone number ID to find the user
  const phoneNumberId = value.metadata?.phone_number_id
  if (!phoneNumberId) {
    console.error('No phone number ID found')
    return
  }
  
  // Find user by phone number ID
  const { data: settings } = await supabase
    .from('whatsapp_settings')
    .select('user_id')
    .eq('phone_number_id', phoneNumberId)
    .single()
  
  if (!settings) {
    console.error('No WhatsApp settings found for phone number ID:', phoneNumberId)
    return
  }
  
  const userId = settings.user_id
  
  // Process incoming messages
  for (const message of value.messages || []) {
    await processIncomingMessage(message, value.contacts?.[0], userId)
  }
}

async function processIncomingMessage(message: any, contact: any, userId: string) {
  console.log('Processing message:', message, 'from contact:', contact)
  
  const whatsappNumber = message.from
  const messageContent = message.text?.body || message.caption || '[Media]'
  const messageType = message.type || 'text'
  const mediaUrl = message.image?.link || message.document?.link || message.audio?.link || message.video?.link
  
  // Find or create contact
  let contactRecord = await findOrCreateContact(whatsappNumber, contact, userId)
  
  // Save message
  await supabase
    .from('messages')
    .insert({
      user_id: userId,
      contact_id: contactRecord.id,
      whatsapp_message_id: message.id,
      content: messageContent,
      message_type: messageType,
      media_url: mediaUrl,
      is_from_contact: true,
      timestamp: new Date(message.timestamp * 1000).toISOString()
    })
  
  // Create deal if it doesn't exist
  await createDealIfNotExists(contactRecord, userId)
}

async function findOrCreateContact(whatsappNumber: string, contact: any, userId: string) {
  // Try to find existing contact
  const { data: existingContact } = await supabase
    .from('contacts')
    .select('*')
    .eq('whatsapp_number', whatsappNumber)
    .eq('user_id', userId)
    .single()
  
  if (existingContact) {
    return existingContact
  }
  
  // Create new contact
  const { data: newContact, error } = await supabase
    .from('contacts')
    .insert({
      user_id: userId,
      whatsapp_number: whatsappNumber,
      name: contact?.profile?.name || whatsappNumber,
      notes: 'Contato criado automaticamente via WhatsApp'
    })
    .select()
    .single()
  
  if (error) {
    console.error('Error creating contact:', error)
    throw error
  }
  
  return newContact
}

async function createDealIfNotExists(contact: any, userId: string) {
  // Check if deal already exists
  const { data: existingDeal } = await supabase
    .from('deals')
    .select('id')
    .eq('contact_id', contact.id)
    .eq('user_id', userId)
    .single()
  
  if (existingDeal) {
    return existingDeal
  }
  
  // Get first pipeline column
  const { data: firstColumn } = await supabase
    .from('pipeline_columns')
    .select('id')
    .eq('user_id', userId)
    .order('position', { ascending: true })
    .limit(1)
    .single()
  
  if (!firstColumn) {
    console.error('No pipeline columns found for user:', userId)
    return
  }
  
  // Create new deal
  const { data: newDeal, error } = await supabase
    .from('deals')
    .insert({
      user_id: userId,
      contact_id: contact.id,
      pipeline_column_id: firstColumn.id,
      title: `Lead: ${contact.name}`,
      notes: 'Lead criado automaticamente via WhatsApp',
      status: 'open'
    })
    .select()
    .single()
  
  if (error) {
    console.error('Error creating deal:', error)
    throw error
  }
  
  return newDeal
}
