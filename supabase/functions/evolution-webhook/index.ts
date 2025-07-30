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
    const pathParts = url.pathname.split('/').filter(part => part.length > 0)
    console.log('Webhook URL parts:', pathParts)

    // URL format: /functions/v1/evolution-webhook/{userId} ou /functions/v1/evolution-webhook/{userId}/{eventType}
    let userId = ''

    // Encontrar o userId que deve estar após 'evolution-webhook'
    const webhookIndex = pathParts.findIndex(part => part === 'evolution-webhook')
    if (webhookIndex >= 0 && webhookIndex + 1 < pathParts.length) {
      userId = pathParts[webhookIndex + 1]
    }

    if (!userId || userId.length !== 36) { // UUID validation
      console.error('Invalid user ID in webhook URL:', userId, 'from path:', url.pathname)
      return new Response('Bad request - invalid user ID', { status: 400 })
    }

    const body = await req.json()
    console.log(`[${userId}] Evolution webhook received:`, JSON.stringify(body, null, 2))
    console.log(`[${userId}] Request headers:`, JSON.stringify(Object.fromEntries(req.headers.entries()), null, 2))

    // Verificar headers de autenticação se configurado
    const instanceName = req.headers.get('x-instance-name')
    const webhookUserId = req.headers.get('x-user-id')

    if (webhookUserId && webhookUserId !== userId) {
      console.error('User ID mismatch in webhook')
      return new Response('Unauthorized', { status: 401 })
    }

    // Buscar configurações do usuário
    const { data: settings, error: settingsError } = await supabase
      .from('whatsapp_settings')
      .select('*')
      .eq('user_id', userId)
      .single()

    if (settingsError || !settings) {
      console.error('User settings not found:', userId, settingsError)
      return new Response('User not found', { status: 404 })
    }

    // Processar eventos com base no tipo
    const { event, data } = body

    switch (event) {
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
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

async function handleConnectionUpdate(userId: string, data: any) {
  try {
    console.log('Connection update for user:', userId, data)

    const state = data.state || data.instance?.state
    const isConnected = state === 'open'

    const updateData: any = {
      instance_status: state,
      connection_status: isConnected ? 'connected' : state === 'connecting' ? 'connecting' : 'disconnected',
      is_connected: isConnected,
      last_sync: new Date().toISOString()
    }

    // Se desconectado, limpar QR code
    if (!isConnected && state !== 'connecting') {
      updateData.qr_code = null
      updateData.qr_code_base64 = null
    }

    // Se conectado, buscar informações do perfil
    if (isConnected && data.pushname) {
      updateData.phone_number = data.id?.split('@')[0] || data.jid?.split('@')[0]
      updateData.profile_name = data.pushname
    }

    const { error } = await supabase
      .from('whatsapp_settings')
      .update(updateData)
      .eq('user_id', userId)

    if (error) {
      console.error('Error updating connection status:', error)
    }

    console.log('Connection status updated successfully for user:', userId)
  } catch (error) {
    console.error('Error handling connection update:', error)
  }
}

async function handleMessageUpsert(userId: string, data: any) {
  try {
    console.log('=== PROCESSING MESSAGE UPSERT ===')
    console.log('User ID:', userId)
    console.log('Data received:', JSON.stringify(data, null, 2))

    // No novo formato, os dados vêm diretamente no data, não em data.message como array
    const message = data

    if (!message || !message.key) {
      console.log('❌ No message or key found in data')
      return
    }

    console.log('✅ Message found, processing...')

    // Pular mensagens de status, broadcast, etc
    if (message.key?.remoteJid?.includes('@status') ||
      message.key?.remoteJid?.includes('@broadcast') ||
      message.broadcast) {
      console.log('⏭️ Skipping status/broadcast message')
      return
    }

    const whatsappNumber = extractPhoneNumber(message.key?.remoteJid)
    console.log('📱 WhatsApp number extracted:', whatsappNumber)

    if (!whatsappNumber) {
      console.log('❌ No valid WhatsApp number found')
      return
    }

    // Buscar ou criar contato
    console.log('👤 Creating/finding contact for number:', whatsappNumber)
    const contact = await findOrCreateContact(whatsappNumber, {
      pushName: message.pushName,
      isFromMe: message.key?.fromMe
    }, userId)

    if (!contact) {
      console.log('❌ Failed to create/find contact')
      return
    }

    console.log('✅ Contact found/created:', contact.name, '(ID:', contact.id + ')')

    // Extrair conteúdo da mensagem
    console.log('📝 Extracting message content...')
    const messageData = extractMessageContent(message)
    console.log('📝 Message content:', messageData)

    if (!messageData.content) {
      console.log('❌ No message content found')
      return
    }

    // Verificar se a mensagem já existe
    console.log('🔍 Checking if message already exists...')
    const { data: existingMessage } = await supabase
      .from('messages')
      .select('id')
      .eq('whatsapp_message_id', message.key?.id)
      .eq('user_id', userId)
      .single()

    if (existingMessage) {
      console.log('⚠️ Message already exists, skipping')
      return
    }

    // Salvar nova mensagem
    console.log('💾 Saving new message to database...')
    const messageToSave = {
      user_id: userId,
      contact_id: contact.id,
      whatsapp_message_id: message.key?.id,
      content: messageData.content,
      message_type: messageData.type,
      media_url: messageData.mediaUrl,
      is_from_contact: !message.key?.fromMe,
      timestamp: new Date(parseInt(message.messageTimestamp) * 1000).toISOString()
    }

    console.log('💾 Message data to save:', messageToSave)

    const { error: messageError } = await supabase
      .from('messages')
      .insert(messageToSave)

    if (messageError) {
      console.error('❌ Error saving message:', messageError)
    } else {
      console.log('✅ Message saved successfully!')

      // Criar deal/card no kanban se não existir
      // console.log('🎯 Creating deal if not exists...')
      // await createDealIfNotExists(contact, userId)
      // console.log('✅ Deal creation process completed')
    }

    console.log('=== MESSAGE PROCESSING COMPLETED ===')
  } catch (error) {
    console.error('❌ Error handling message upsert:', error)
  }
}

async function handleContactUpsert(userId: string, data: any) {
  try {
    if (!data.contacts || !Array.isArray(data.contacts)) return

    for (const contactData of data.contacts) {
      const whatsappNumber = extractPhoneNumber(contactData.id)
      if (!whatsappNumber) continue

      await findOrCreateContact(whatsappNumber, contactData, userId)
    }
  } catch (error) {
    console.error('Error handling contact upsert:', error)
  }
}

// Funções auxiliares
function extractPhoneNumber(jid: string): string | null {
  if (!jid) return null

  // Remover sufixos do WhatsApp
  const number = jid.split('@')[0]

  // Validar se é um número válido (não é grupo, status, etc)
  if (number.includes('-') || number.length < 10) {
    return null
  }

  return number
}

function extractMessageContent(message: any): { content: string, type: string, mediaUrl?: string } {
  let content = ''
  let type = 'text'
  let mediaUrl = undefined

  // Processar diferentes tipos de mensagem
  if (message.message?.conversation) {
    content = message.message.conversation
  } else if (message.message?.extendedTextMessage?.text) {
    content = message.message.extendedTextMessage.text
  } else if (message.message?.imageMessage) {
    content = message.message.imageMessage.caption || 'Imagem'
    type = 'image'
    mediaUrl = message.message.imageMessage.url || message.message.imageMessage.mediaUrl
  } else if (message.message?.videoMessage) {
    content = message.message.videoMessage.caption || 'Vídeo'
    type = 'video'
    mediaUrl = message.message.videoMessage.url || message.message.videoMessage.mediaUrl
  } else if (message.message?.audioMessage) {
    content = 'Áudio'
    type = 'audio'
    mediaUrl = message.message.audioMessage.url || message.message.audioMessage.mediaUrl
  } else if (message.message?.documentMessage) {
    content = message.message.documentMessage.fileName || 'Documento'
    type = 'document'
    mediaUrl = message.message.documentMessage.url || message.message.documentMessage.mediaUrl
  } else if (message.message?.contactMessage) {
    content = `Contato: ${message.message.contactMessage.displayName}`
    type = 'contact'
  } else if (message.message?.locationMessage) {
    content = 'Localização'
    type = 'location'
  } else if (message.message?.stickerMessage) {
    content = 'Figurinha'
    type = 'sticker'
    mediaUrl = message.message.stickerMessage.url || message.message.stickerMessage.mediaUrl
  } else if (message.message?.reactionMessage) {
    content = `Reação: ${message.message.reactionMessage.text}`
    type = 'reaction'
  } else {
    // Tipo de mensagem não suportado
    content = 'Mensagem não suportada'
    type = 'unsupported'
  }

  return { content, type, mediaUrl }
}

async function findOrCreateContact(whatsappNumber: string, contactData: any, userId: string) {
  try {
    console.log('👤 === FINDING/CREATING CONTACT ===')
    console.log('📱 WhatsApp number:', whatsappNumber)
    console.log('📋 Contact data:', contactData)
    console.log('👤 User ID:', userId)

    // Buscar contato existente
    const { data: existingContact, error: selectError } = await supabase
      .from('contacts')
      .select('*')
      .eq('whatsapp_number', whatsappNumber)
      .eq('user_id', userId)
      .single()

    if (selectError && selectError.code !== 'PGRST116') {
      console.error('❌ Error checking existing contact:', selectError)
      return null
    }

    if (existingContact) {
      console.log('✅ Contact already exists:', existingContact.name, '(ID:', existingContact.id + ')')

      // Atualizar informações se necessário
      const updates: any = {
        updated_at: new Date().toISOString()
      }

      // Atualizar nome apenas se não tiver ou se vier um nome melhor
      if (contactData.pushName && (!existingContact.name || existingContact.name === whatsappNumber)) {
        updates.name = contactData.pushName
        console.log('📝 Updating contact name to:', contactData.pushName)
      } else if (contactData.name && !existingContact.name) {
        updates.name = contactData.name
        console.log('📝 Setting contact name to:', contactData.name)
      } else if (contactData.verifiedBizName) {
        updates.name = contactData.verifiedBizName
        console.log('📝 Setting contact business name to:', contactData.verifiedBizName)
      }

      // Atualizar foto se disponível
      if (contactData.profilePictureUrl && contactData.profilePictureUrl !== existingContact.profile_picture_url) {
        updates.profile_picture_url = contactData.profilePictureUrl
        console.log('🖼️ Updating profile picture')
      }

      if (Object.keys(updates).length > 1) { // Mais que apenas updated_at
        console.log('💾 Updating contact with new data')
        const { data: updatedContact, error: updateError } = await supabase
          .from('contacts')
          .update(updates)
          .eq('id', existingContact.id)
          .select()
          .single()

        if (updateError) {
          console.error('❌ Error updating contact:', updateError)
          return existingContact
        }

        console.log('✅ Contact updated successfully')
        return updatedContact
      }

      console.log('ℹ️ No updates needed for existing contact')
      return existingContact
    } else {
      console.log('➕ Creating new contact')

      // Criar novo contato
      const newContactData = {
        user_id: userId,
        whatsapp_number: whatsappNumber,
        name: contactData.pushName || contactData.name || contactData.verifiedBizName || whatsappNumber,
        profile_picture_url: contactData.profilePictureUrl,
        notes: contactData.isFromMe ? 'Contato criado a partir de mensagem enviada' : 'Contato criado automaticamente via Evolution API'
      }

      console.log('📋 New contact data:', newContactData)

      const { data: newContact, error: insertError } = await supabase
        .from('contacts')
        .insert(newContactData)
        .select()
        .single()

      if (insertError) {
        console.error('❌ Error creating contact:', insertError)
        return null
      }

      console.log('✅ New contact created successfully:', newContact.name, '(ID:', newContact.id + ')')
      return newContact
    }
  } catch (error) {
    console.error('❌ Error in findOrCreateContact:', error)
    return null
  }
}

async function createDealIfNotExists(contact: any, userId: string) {
  try {
    console.log('🎯 === CREATING DEAL IF NOT EXISTS ===')
    console.log('👤 Contact ID:', contact.id)
    console.log('👤 Contact name:', contact.name)
    console.log('📱 Contact number:', contact.whatsapp_number)
    console.log('👤 User ID:', userId)

    // Verificar se já existe um deal para este contato
    console.log('🔍 Checking if deal already exists...')
    const { data: existingDeal, error: dealError } = await supabase
      .from('deals')
      .select('id')
      .eq('contact_id', contact.id)
      .eq('user_id', userId)
      .single()

    if (dealError && dealError.code !== 'PGRST116') {
      console.error('❌ Error checking existing deal:', dealError)
      return
    }

    if (existingDeal) {
      console.log('⚠️ Deal already exists for this contact (ID:', existingDeal.id + ')')
      return // Deal já existe
    }

    console.log('➕ No existing deal found, creating new one...')

    // Buscar primeira coluna do pipeline
    console.log('🔍 Looking for pipeline columns...')
    const { data: pipelineColumn, error: columnError } = await supabase
      .from('pipeline_columns')
      .select('id')
      .eq('user_id', userId)
      .order('position', { ascending: true })
      .limit(1)
      .single()

    if (columnError || !pipelineColumn) {
      console.log('⚠️ No pipeline column found, checking if columns exist...')

      // Verificar se já existem colunas para evitar duplicação
      const { data: existingColumns } = await supabase
        .from('pipeline_columns')
        .select('id')
        .eq('user_id', userId)
        .limit(1)

      if (!existingColumns || existingColumns.length === 0) {
        console.log('➕ Creating default pipeline columns...')
        // Criar colunas padrão apenas se não existirem
        await supabase.rpc('create_default_pipeline_columns', { user_uuid: userId })

        // Tentar novamente buscar a primeira coluna
        console.log('🔍 Fetching newly created columns...')
        const { data: newColumn } = await supabase
          .from('pipeline_columns')
          .select('id')
          .eq('user_id', userId)
          .order('position', { ascending: true })
          .limit(1)
          .single()

        if (!newColumn) {
          console.log('❌ Failed to create or find pipeline columns')
          return
        }

        console.log('✅ Using newly created column (ID:', newColumn.id + ')')

        // Criar novo deal com a coluna recém-criada
        console.log('💾 Creating deal with new column...')
        const dealData = {
          user_id: userId,
          contact_id: contact.id,
          pipeline_column_id: newColumn.id,
          title: `Lead - ${contact.name}`,
          value: 0,
          currency: 'BRL',
          status: 'open',
          notes: 'Lead criado automaticamente via Evolution API'
        }

        console.log('📋 Deal data:', dealData)

        const { data: newDeal, error: createDealError } = await supabase
          .from('deals')
          .insert(dealData)
          .select(`
        id,
        title,
        value,
        status,
        created_at,
        expected_close_date,
        notes,
        currency,
        pipeline_column_id,
        contact_id,
        user_id
      `)
          .single()

        if (createDealError) {
          console.error('❌ Error creating deal:', createDealError)
          return
        }

        console.log('✅ New deal created successfully (ID:', newDeal.id + ') for contact:', contact.whatsapp_number)
        return
      }
      console.log('❌ Pipeline columns exist but could not fetch them')
      return
    }

    console.log('✅ Found existing pipeline column (ID:', pipelineColumn.id + ')')

    // Criar novo deal com coluna existente
    console.log('💾 Creating deal with existing column...')
    const dealData = {
      user_id: userId,
      contact_id: contact.id,
      pipeline_column_id: pipelineColumn.id,
      title: `Lead - ${contact.name}`,
      value: 0,
      currency: 'BRL',
      status: 'open',
      notes: 'Lead criado automaticamente via Evolution API'
    }

    console.log('📋 Deal data:', dealData)

    const { data: newDeal, error: createDealError } = await supabase
      .from('deals')
      .insert(dealData)
      .select(`
        id,
        title,
        value,
        status,
        created_at,
        expected_close_date,
        notes,
        currency,
        pipeline_column_id,
        contact_id,
        user_id
      `)
      .single()

    if (createDealError) {
      console.error('❌ Error creating deal:', createDealError)
      return
    }

    console.log('✅ New deal created successfully (ID:', newDeal.id + ') for contact:', contact.whatsapp_number)
    console.log('🎯 === DEAL CREATION COMPLETED ===')
  } catch (error) {
    console.error('❌ Error in createDealIfNotExists:', error)
  }
}