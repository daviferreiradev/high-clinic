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

// Cache para evitar múltiplas queries
const settingsCache = new Map()
const CACHE_TTL = 5 * 60 * 1000 // 5 minutos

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

    // Buscar configurações do usuário (com cache)
    const settings = await getCachedSettings(userId)
    if (!settings) {
      console.error('User settings not found:', userId)
      return new Response('User not found', { status: 404 })
    }

    // Processar eventos com base no tipo
    const { event, data } = body

    switch (event) {
      case 'qrcode.updated':
        await handleQRCodeUpdate(userId, data)
        break

      case 'connection.update':
        await handleConnectionUpdate(userId, data, body.instance)
        break

      case 'messages.upsert':
        await handleMessageUpsert(userId, data, settings)
        break

      case 'messages.update':
        await handleMessageUpdate(userId, data)
        break

      case 'messages.delete':
        await handleMessageDelete(userId, data)
        break

      case 'contacts.upsert':
      case 'contacts.update':
        await handleContactUpsert(userId, data)
        break

      case 'chats.update':
        await handleChatUpdate(userId, data)
        break

      case 'presence.update':
        await handlePresenceUpdate(userId, data)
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

async function getCachedSettings(userId: string) {
  const cached = settingsCache.get(userId)
  if (cached && cached.timestamp > Date.now() - CACHE_TTL) {
    return cached.data
  }

  const { data: settings, error } = await supabase
    .from('whatsapp_settings')
    .select('*')
    .eq('user_id', userId)
    .single()

  if (!error && settings) {
    settingsCache.set(userId, {
      data: settings,
      timestamp: Date.now()
    })
  }

  return settings
}

async function handleQRCodeUpdate(userId: string, data: any) {
  try {
    console.log('Updating QR code for user:', userId)

    const updateData: any = {
      qr_code: data.qr || data.code,
      qr_code_base64: data.base64 || data.qrcode,
      connection_status: 'connecting',
      last_sync: new Date().toISOString()
    }

    const { error } = await supabase
      .from('whatsapp_settings')
      .update(updateData)
      .eq('user_id', userId)

    if (error) {
      console.error('Error updating QR code:', error)
    }

    // Invalidar cache
    settingsCache.delete(userId)
  } catch (error) {
    console.error('Error handling QR code update:', error)
  }
}

async function handleConnectionUpdate(userId: string, data: any, instanceName?: string) {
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

    // Invalidar cache
    settingsCache.delete(userId)
  } catch (error) {
    console.error('Error handling connection update:', error)
  }
}

async function handleMessageUpsert(userId: string, data: any, settings: any) {
  try {
    if (!data.message || !Array.isArray(data.message)) {
      console.log('No messages in upsert event')
      return
    }

    const messages = data.message
    console.log(`Processing ${messages.length} messages for user:`, userId)

    // Processar mensagens em lote
    const messageBatch = []
    const contactsToProcess = new Map()

    for (const message of messages) {
      try {
        // Pular mensagens de status, broadcast, etc
        if (message.key?.remoteJid?.includes('@status') ||
          message.key?.remoteJid?.includes('@broadcast') ||
          message.broadcast) {
          continue
        }

        const whatsappNumber = extractPhoneNumber(message.key?.remoteJid)
        if (!whatsappNumber) continue

        // Coletar contatos únicos para processar
        if (!contactsToProcess.has(whatsappNumber)) {
          contactsToProcess.set(whatsappNumber, {
            number: whatsappNumber,
            pushName: message.pushName || message.verifiedBizName,
            isFromMe: message.key?.fromMe
          })
        }

        // Extrair conteúdo da mensagem
        const messageData = extractMessageContent(message)
        if (!messageData.content) continue

        messageBatch.push({
          whatsappNumber,
          messageId: message.key?.id,
          content: messageData.content,
          type: messageData.type,
          mediaUrl: messageData.mediaUrl,
          isFromMe: message.key?.fromMe || false,
          timestamp: message.messageTimestamp
        })
      } catch (error) {
        console.error('Error processing individual message:', error)
      }
    }

    // Processar contatos em lote
    const contactMap = new Map()
    for (const [number, contactData] of contactsToProcess) {
      const contact = await findOrCreateContact(number, contactData, userId)
      if (contact) {
        contactMap.set(number, contact)
      }
    }

    // Salvar mensagens em lote
    const messagesToInsert = []
    for (const msg of messageBatch) {
      const contact = contactMap.get(msg.whatsappNumber)
      if (!contact) continue

      // Verificar se a mensagem já existe
      const { data: existingMessage } = await supabase
        .from('messages')
        .select('id')
        .eq('whatsapp_message_id', msg.messageId)
        .eq('user_id', userId)
        .single()

      if (!existingMessage) {
        messagesToInsert.push({
          user_id: userId,
          contact_id: contact.id,
          whatsapp_message_id: msg.messageId,
          content: msg.content,
          message_type: msg.type,
          media_url: msg.mediaUrl,
          is_from_contact: !msg.isFromMe,
          timestamp: new Date(parseInt(msg.timestamp) * 1000).toISOString()
        })
      }
    }

    // Inserir mensagens em lote
    if (messagesToInsert.length > 0) {
      const { error: messageError } = await supabase
        .from('messages')
        .insert(messagesToInsert)

      if (messageError) {
        console.error('Error saving messages batch:', messageError)
      } else {
        console.log(`Saved ${messagesToInsert.length} messages for user:`, userId)

        // Criar deals para novos contatos se necessário
        for (const contact of contactMap.values()) {
          await createDealIfNotExists(contact, userId)
        }
      }
    }
  } catch (error) {
    console.error('Error handling message upsert:', error)
  }
}

async function handleMessageUpdate(userId: string, data: any) {
  try {
    if (!data.message || !Array.isArray(data.message)) return

    for (const message of data.message) {
      const messageId = message.key?.id
      if (!messageId) continue

      // Atualizar status da mensagem (lida, entregue, etc)
      const updateData: any = {
        updated_at: new Date().toISOString()
      }

      // Adicionar informações de status se disponíveis
      if (message.update?.status) {
        updateData.status = message.update.status
      }

      const { error } = await supabase
        .from('messages')
        .update(updateData)
        .eq('whatsapp_message_id', messageId)
        .eq('user_id', userId)

      if (error) {
        console.error('Error updating message:', error)
      }
    }
  } catch (error) {
    console.error('Error handling message update:', error)
  }
}

async function handleMessageDelete(userId: string, data: any) {
  try {
    if (!data.message || !Array.isArray(data.message)) return

    const messageIds = data.message
      .map(msg => msg.key?.id)
      .filter(Boolean)

    if (messageIds.length > 0) {
      const { error } = await supabase
        .from('messages')
        .delete()
        .in('whatsapp_message_id', messageIds)
        .eq('user_id', userId)

      if (error) {
        console.error('Error deleting messages:', error)
      }
    }
  } catch (error) {
    console.error('Error handling message delete:', error)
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

async function handleChatUpdate(userId: string, data: any) {
  try {
    if (!data.chats || !Array.isArray(data.chats)) return

    // Atualizar informações de chat (última mensagem, timestamp, etc)
    for (const chat of data.chats) {
      const whatsappNumber = extractPhoneNumber(chat.id)
      if (!whatsappNumber) continue

      // Atualizar último contato se necessário
      const { error } = await supabase
        .from('contacts')
        .update({
          last_message_at: new Date(chat.timestamp * 1000).toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('whatsapp_number', whatsappNumber)
        .eq('user_id', userId)

      if (error) {
        console.error('Error updating chat info:', error)
      }
    }
  } catch (error) {
    console.error('Error handling chat update:', error)
  }
}

async function handlePresenceUpdate(userId: string, data: any) {
  // Implementar se necessário rastrear presença online/offline
  console.log('Presence update received:', data)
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
    // Buscar contato existente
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
      // Atualizar informações se necessário
      const updates: any = {
        updated_at: new Date().toISOString()
      }

      // Atualizar nome apenas se não tiver ou se vier um nome melhor
      if (contactData.pushName && (!existingContact.name || existingContact.name === whatsappNumber)) {
        updates.name = contactData.pushName
      } else if (contactData.name && !existingContact.name) {
        updates.name = contactData.name
      } else if (contactData.verifiedBizName) {
        updates.name = contactData.verifiedBizName
      }

      // Atualizar foto se disponível
      if (contactData.profilePictureUrl && contactData.profilePictureUrl !== existingContact.profile_picture_url) {
        updates.profile_picture_url = contactData.profilePictureUrl
      }

      if (Object.keys(updates).length > 1) { // Mais que apenas updated_at
        const { data: updatedContact, error: updateError } = await supabase
          .from('contacts')
          .update(updates)
          .eq('id', existingContact.id)
          .select()
          .single()

        if (updateError) {
          console.error('Error updating contact:', updateError)
          return existingContact
        }

        return updatedContact
      }

      return existingContact
    } else {
      // Criar novo contato
      const newContactData = {
        user_id: userId,
        whatsapp_number: whatsappNumber,
        name: contactData.pushName || contactData.name || contactData.verifiedBizName || whatsappNumber,
        profile_picture_url: contactData.profilePictureUrl,
        notes: contactData.isFromMe ? 'Contato criado a partir de mensagem enviada' : 'Contato criado automaticamente via Evolution API'
      }

      const { data: newContact, error: insertError } = await supabase
        .from('contacts')
        .insert(newContactData)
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
    // Verificar se já existe um deal para este contato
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
      return // Deal já existe
    }

    // Buscar primeira coluna do pipeline
    const { data: pipelineColumn, error: columnError } = await supabase
      .from('pipeline_columns')
      .select('id')
      .eq('user_id', userId)
      .order('position', { ascending: true })
      .limit(1)
      .single()

    if (columnError || !pipelineColumn) {
      console.error('No pipeline column found for user:', userId)

      // Verificar se já existem colunas para evitar duplicação
      const { data: existingColumns } = await supabase
        .from('pipeline_columns')
        .select('id')
        .eq('user_id', userId)
        .limit(1)

      if (!existingColumns || existingColumns.length === 0) {
        // Criar colunas padrão apenas se não existirem
        await supabase.rpc('create_default_pipeline_columns', { user_uuid: userId })
      }

      // Tentar novamente buscar a primeira coluna
      const { data: newColumn } = await supabase
        .from('pipeline_columns')
        .select('id')
        .eq('user_id', userId)
        .order('position', { ascending: true })
        .limit(1)
        .single()

      if (!newColumn) return
    }

    // Criar novo deal
    const { data: newDeal, error: createDealError } = await supabase
      .from('deals')
      .insert({
        user_id: userId,
        contact_id: contact.id,
        pipeline_column_id: pipelineColumn?.id || newColumn?.id,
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