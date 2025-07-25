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
    const url = new URL(req.url)
    const pathParts = url.pathname.split('/')
    const userId = pathParts[pathParts.length - 1] // Get user_id from URL path

    if (!userId) {
      console.error('No user ID in webhook URL')
      return new Response('Bad request - no user ID', { status: 400 })
    }

    const body = await req.json()
    console.log('Evolution webhook received for user:', userId, body)

    const { event, data } = body

    // Get user settings
    const { data: settings, error: settingsError } = await supabase
      .from('whatsapp_settings')
      .select('*')
      .eq('user_id', userId)
      .single()

    if (settingsError || !settings) {
      console.error('User settings not found:', settingsError)
      return new Response('User not found', { status: 404 })
    }

    // Handle different webhook events
    switch (event) {
      case 'qrcode.updated':
        await handleQRCodeUpdate(userId, data)
        break
      
      case 'connection.update':
        await handleConnectionUpdate(userId, data)
        break
      
      case 'messages.upsert':
        await handleMessageUpsert(userId, data)
        break
      
      case 'contacts.upsert':
        await handleContactUpsert(userId, data)
        break
      
      default:
        console.log('Unhandled event type:', event)
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (error) {
    console.error('Evolution webhook error:', error)
    return new Response('Internal server error', { status: 500 })
  }
})

async function handleQRCodeUpdate(userId: string, data: any) {
  try {
    console.log('Updating QR code for user:', userId)
    
    const { error } = await supabase
      .from('whatsapp_settings')
      .update({
        qr_code: data.qrcode,
        qr_code_base64: data.base64,
        last_sync: new Date().toISOString()
      })
      .eq('user_id', userId)

    if (error) {
      console.error('Error updating QR code:', error)
    }
  } catch (error) {
    console.error('Error handling QR code update:', error)
  }
}

async function handleConnectionUpdate(userId: string, data: any) {
  try {
    console.log('Updating connection status for user:', userId, data)
    
    const isConnected = data.state === 'open'
    const updateData: any = {
      instance_status: data.state,
      connection_status: isConnected ? 'connected' : 'disconnected',
      is_connected: isConnected,
      last_sync: new Date().toISOString()
    }

    // If connected, get profile info
    if (isConnected && data.instance) {
      updateData.phone_number = data.instance.wuid?.split('@')[0]
      updateData.profile_name = data.instance.profileName
      updateData.profile_picture_url = data.instance.profilePictureUrl
    }

    const { error } = await supabase
      .from('whatsapp_settings')
      .update(updateData)
      .eq('user_id', userId)

    if (error) {
      console.error('Error updating connection status:', error)
    }
  } catch (error) {
    console.error('Error handling connection update:', error)
  }
}

async function handleMessageUpsert(userId: string, data: any) {
  try {
    console.log('Processing message for user:', userId)
    
    const messages = data.messages || []
    
    for (const message of messages) {
      // Skip if it's a message sent by the user (not from contact)
      if (message.key?.fromMe) {
        continue
      }

      const whatsappNumber = message.key?.remoteJid?.split('@')[0]
      if (!whatsappNumber) {
        continue
      }

      // Find or create contact
      const contact = await findOrCreateContact(whatsappNumber, message, userId)
      if (!contact) {
        continue
      }

      // Extract message content
      let messageContent = ''
      let messageType = 'text'
      let mediaUrl = null

      if (message.message?.conversation) {
        messageContent = message.message.conversation
      } else if (message.message?.extendedTextMessage?.text) {
        messageContent = message.message.extendedTextMessage.text
      } else if (message.message?.imageMessage?.caption) {
        messageContent = message.message.imageMessage.caption || 'Imagem'
        messageType = 'image'
        mediaUrl = message.message.imageMessage?.url
      } else if (message.message?.videoMessage?.caption) {
        messageContent = message.message.videoMessage.caption || 'Vídeo'
        messageType = 'video'
        mediaUrl = message.message.videoMessage?.url
      } else if (message.message?.audioMessage) {
        messageContent = 'Áudio'
        messageType = 'audio'
        mediaUrl = message.message.audioMessage?.url
      } else if (message.message?.documentMessage) {
        messageContent = message.message.documentMessage?.fileName || 'Documento'
        messageType = 'document'
        mediaUrl = message.message.documentMessage?.url
      } else {
        messageContent = 'Mensagem não suportada'
      }

      // Save message to database
      const { error: messageError } = await supabase
        .from('messages')
        .insert({
          user_id: userId,
          contact_id: contact.id,
          whatsapp_message_id: message.key?.id,
          content: messageContent,
          message_type: messageType,
          media_url: mediaUrl,
          is_from_contact: true,
          timestamp: new Date(message.messageTimestamp * 1000).toISOString()
        })

      if (messageError) {
        console.error('Error saving message:', messageError)
        continue
      }

      console.log('Message saved successfully for contact:', contact.whatsapp_number)

      // Create deal if not exists for this contact
      await createDealIfNotExists(contact, userId)
    }
  } catch (error) {
    console.error('Error handling message upsert:', error)
  }
}

async function handleContactUpsert(userId: string, data: any) {
  try {
    console.log('Processing contact update for user:', userId)
    
    const contacts = data.contacts || []
    
    for (const contactData of contacts) {
      const whatsappNumber = contactData.id?.split('@')[0]
      if (!whatsappNumber) {
        continue
      }

      await findOrCreateContact(whatsappNumber, contactData, userId)
    }
  } catch (error) {
    console.error('Error handling contact upsert:', error)
  }
}

async function findOrCreateContact(whatsappNumber: string, contactData: any, userId: string) {
  try {
    // Check if contact already exists
    const { data: existingContact, error: selectError } = await supabase
      .from('contacts')
      .select('*')
      .eq('whatsapp_number', whatsappNumber)
      .eq('user_id', userId)
      .single()

    if (selectError && selectError.code !== 'PGRST116') {
      console.error('Error checking existing contact:', selectError)
      return null
    }

    if (existingContact) {
      // Update existing contact
      const { data: updatedContact, error: updateError } = await supabase
        .from('contacts')
        .update({
          name: contactData.pushName || contactData.verifiedName || existingContact.name,
          profile_picture_url: contactData.profilePictureUrl || existingContact.profile_picture_url,
          updated_at: new Date().toISOString()
        })
        .eq('id', existingContact.id)
        .select()
        .single()

      if (updateError) {
        console.error('Error updating contact:', updateError)
        return existingContact
      }

      return updatedContact
    } else {
      // Create new contact
      const { data: newContact, error: insertError } = await supabase
        .from('contacts')
        .insert({
          user_id: userId,
          whatsapp_number: whatsappNumber,
          name: contactData.pushName || contactData.verifiedName || whatsappNumber,
          profile_picture_url: contactData.profilePictureUrl,
          notes: 'Contato criado automaticamente via Evolution API'
        })
        .select()
        .single()

      if (insertError) {
        console.error('Error creating contact:', insertError)
        return null
      }

      console.log('New contact created:', newContact.whatsapp_number)
      return newContact
    }
  } catch (error) {
    console.error('Error in findOrCreateContact:', error)
    return null
  }
}

async function createDealIfNotExists(contact: any, userId: string) {
  try {
    // Check if deal already exists for this contact
    const { data: existingDeal, error: dealError } = await supabase
      .from('deals')
      .select('id')
      .eq('contact_id', contact.id)
      .eq('user_id', userId)
      .single()

    if (dealError && dealError.code !== 'PGRST116') {
      console.error('Error checking existing deal:', dealError)
      return
    }

    if (existingDeal) {
      console.log('Deal already exists for contact:', contact.whatsapp_number)
      return
    }

    // Get the first pipeline column for this user
    const { data: pipelineColumn, error: columnError } = await supabase
      .from('pipeline_columns')
      .select('id')
      .eq('user_id', userId)
      .order('position', { ascending: true })
      .limit(1)
      .single()

    if (columnError || !pipelineColumn) {
      console.error('No pipeline column found for user:', userId)
      return
    }

    // Create new deal
    const { data: newDeal, error: createDealError } = await supabase
      .from('deals')
      .insert({
        user_id: userId,
        contact_id: contact.id,
        pipeline_column_id: pipelineColumn.id,
        title: `Lead - ${contact.name}`,
        value: 0,
        currency: 'BRL',
        status: 'open',
        notes: 'Lead criado automaticamente via Evolution API'
      })
      .select()
      .single()

    if (createDealError) {
      console.error('Error creating deal:', createDealError)
      return
    }

    console.log('New deal created for contact:', contact.whatsapp_number)
  } catch (error) {
    console.error('Error in createDealIfNotExists:', error)
  }
}