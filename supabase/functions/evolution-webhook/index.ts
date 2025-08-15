// @ts-expect-error - Deno provides URL imports at runtime
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
// @ts-expect-error - Deno provides URL imports at runtime
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// Provide a minimal Deno type so VS Code/TS doesn't error in Node context
declare const Deno: { env: { get: (key: string) => string | undefined } }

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
    // const instanceName = req.headers.get('x-instance-name') // not used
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

    // Processar eventos com base no tipo (normalizando nomes)
    const rawEvent = body?.event || ''
    const data = body?.data
    const event = typeof rawEvent === 'string' ? rawEvent.toLowerCase().replace(/_/g, '.') : ''

    switch (event) {
      case 'connection.update':
        await handleConnectionUpdate(userId, data)
        break

      case 'messages.upsert':
        await handleMessageUpsert(userId, data)
        break

      case 'contacts.upsert':
        // Simplificado: ignorar eventos de contatos para reduzir carga
        console.log('Ignoring contacts.upsert event during connection flow')
        break

      default:
        console.log('Unhandled event type:', rawEvent)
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

// Tipos mínimos usados do payload de mensagens do Evolution/WhatsApp
type WebhookMessage = {
  key?: { remoteJid?: string; fromMe?: boolean; id?: string }
  broadcast?: boolean
  participant?: { pushName?: string; notify?: string; verifiedBizName?: string; profilePictureUrl?: string }
  notify?: string
  verifiedBizName?: string
  pushName?: string
  profilePictureUrl?: string
  messageTimestamp?: string | number
  message?: {
    conversation?: string
    extendedTextMessage?: { text?: string }
    imageMessage?: { caption?: string; url?: string; mediaUrl?: string }
    videoMessage?: { caption?: string; url?: string; mediaUrl?: string }
    audioMessage?: { url?: string; mediaUrl?: string }
    documentMessage?: { fileName?: string; url?: string; mediaUrl?: string }
    contactMessage?: { displayName?: string }
    locationMessage?: unknown
    stickerMessage?: { url?: string; mediaUrl?: string }
    reactionMessage?: { text?: string }
  }
}

type ConnectionUpdatePayload = {
  state?: string
  instance?: { state?: string }
  pushname?: string
  pushName?: string
  profileName?: string
  id?: string
  jid?: string
  wid?: { user?: string }
  wuid?: string
  phone?: string | number
  qrcode?: string
}

type WhatsAppSettingsUpdate = {
  instance_status?: string | null
  connection_status?: 'disconnected' | 'connecting' | 'connected'
  is_connected?: boolean
  last_sync?: string
  qr_code?: string | null
  qr_code_base64?: string | null
  phone_number?: string | null
  profile_name?: string | null
}

async function handleConnectionUpdate(userId: string, data: ConnectionUpdatePayload) {
  try {
    console.log('Connection update for user:', userId, data)

    const state = data?.state || data?.instance?.state
    const isConnected = state === 'open'

    const updateData: WhatsAppSettingsUpdate = {
      instance_status: state,
      connection_status: 'disconnected',
      is_connected: isConnected,
      last_sync: new Date().toISOString()
    }
    if (isConnected) {
      updateData.connection_status = 'connected'
    } else if (state === 'connecting') {
      updateData.connection_status = 'connecting'
    }

    // Só limpar QR code se realmente desconectado (não apenas "connecting")
    if (state === 'close' || state === 'disconnected') {
      updateData.qr_code = null
      updateData.qr_code_base64 = null
    }

    // Se conectado, extrair informações do perfil e limpar QR code
    if (isConnected) {
      updateData.qr_code = null
      updateData.qr_code_base64 = null

      const phoneNumber = (data?.wuid || data?.id || data?.jid)?.split?.('@')?.[0]
        || data?.wid?.user
        || (data?.phone ? String(data.phone) : undefined)

      const profileName = data?.profileName || data?.pushname || data?.pushName

      if (phoneNumber) updateData.phone_number = phoneNumber
      if (profileName && String(profileName).trim() !== '') updateData.profile_name = String(profileName)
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

async function handleMessageUpsert(userId: string, data: unknown) {
  try {
    console.log('Processing message upsert for user:', userId)
    console.log('Full message data:', JSON.stringify(data, null, 2))

    const message = data as WebhookMessage

    if (!message || !message.key) {
      console.log('No message or key found')
      return
    }

    // Pular mensagens de status, broadcast, etc
    if (message.key?.remoteJid?.includes('@status') ||
      message.key?.remoteJid?.includes('@broadcast') ||
      message.broadcast) {
      console.log('Skipping status/broadcast message')
      return
    }

    const whatsappNumber = extractPhoneNumber(message.key?.remoteJid as string)
    console.log('WhatsApp number:', whatsappNumber)

    if (!whatsappNumber) {
      console.log('No valid WhatsApp number found')
      return
    }

    // Buscar ou criar contato
    console.log('Finding/creating contact for number:', whatsappNumber)

    // Para mensagens enviadas pelo operador (fromMe: true), tentar obter dados do destinatário
    // Para mensagens recebidas, usar dados do remetente
    let contactDataToUse = {}

    if (message.key?.fromMe) {
      console.log('Message sent by operator - trying to get recipient data')

      // Tentar extrair informações do destinatário da mensagem
      const recipientData = {
        // Às vezes os dados do destinatário vêm em campos específicos
        pushName: message.participant?.pushName || message.participant?.notify || message.notify,
        name: message.participant?.verifiedBizName || message.verifiedBizName,
        profilePictureUrl: message.participant?.profilePictureUrl,
        isFromMe: true
      }

      console.log('Recipient data found:', recipientData)
      contactDataToUse = recipientData
    } else {
      console.log('Message received from contact - using sender data')
      contactDataToUse = {
        pushName: message.pushName,
        name: message.verifiedBizName || message.pushName,
        profilePictureUrl: message.profilePictureUrl,
        isFromMe: false
      }
    }

    const contact = await findOrCreateContact(whatsappNumber, contactDataToUse, userId)

    if (!contact) {
      console.log('Failed to create/find contact')
      return
    }

    console.log('Contact found/created:', contact.name, '(ID:', contact.id + ')')

    // Extrair conteúdo da mensagem
    const messageData = extractMessageContent(message)
    console.log('Message content:', messageData)

    if (!messageData.content) {
      console.log('No message content found')
      return
    }

    // Verificar se a mensagem já existe
    const { data: existingMessage } = await supabase
      .from('messages')
      .select('id')
      .eq('whatsapp_message_id', message.key?.id)
      .eq('user_id', userId)
      .single()

    if (existingMessage) {
      console.log('Message already exists, skipping')
      return
    }

    // Salvar nova mensagem
    const tsSec =
      typeof message.messageTimestamp === 'number'
        ? message.messageTimestamp
        : parseInt(String(message.messageTimestamp ?? Math.floor(Date.now() / 1000)))

    const messageToSave = {
      user_id: userId,
      contact_id: contact.id,
      whatsapp_message_id: message.key?.id,
      content: messageData.content,
      message_type: messageData.type,
      media_url: messageData.mediaUrl,
      is_from_contact: !message.key?.fromMe,
      timestamp: new Date(tsSec * 1000).toISOString()
    }

    const { error: messageError } = await supabase
      .from('messages')
      .insert(messageToSave)

    if (messageError) {
      console.error('Error saving message:', messageError)
    } else {
      console.log('Message saved successfully')
      console.log('Message processing completed')
    }
  } catch (error) {
    console.error('Error handling message upsert:', error)
  }
}

async function handleContactUpsert(userId: string, _data: unknown) {
  // Intencionalmente ignorado para simplificar a conexão e reduzir carga
  console.log('contacts.upsert received for user:', userId, '- ignoring to simplify flow')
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

function extractMessageContent(message: WebhookMessage): { content: string, type: string, mediaUrl?: string } {
  let content = ''
  let type = 'text'
  let mediaUrl: string | undefined = undefined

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

type MinimalContactData = { pushName?: string; name?: string; verifiedBizName?: string; isFromMe?: boolean; profilePictureUrl?: string };

function pickPreferredName(data: MinimalContactData, whatsappNumber: string): string | null {
  if (data.pushName && data.pushName.trim() !== '' && data.pushName !== whatsappNumber) return data.pushName
  if (data.name && data.name.trim() !== '' && data.name !== whatsappNumber) return data.name
  if (data.verifiedBizName && data.verifiedBizName.trim() !== '' && data.verifiedBizName !== whatsappNumber) return data.verifiedBizName
  return null
}

function shouldUpdateExistingName(existingName: string | null, candidate: string | null, whatsappNumber: string): boolean {
  if (!candidate) return false
  if (!existingName) return true
  const trimmed = existingName.trim()
  return trimmed === '' || trimmed === whatsappNumber
}

function getCreateContactName(contactData: MinimalContactData, whatsappNumber: string): string {
  const candidate = pickPreferredName(contactData, whatsappNumber)
  return candidate || whatsappNumber
}

async function findOrCreateContact(whatsappNumber: string, contactData: MinimalContactData, userId: string) {
  try {
    console.log('Finding/creating contact for number:', whatsappNumber)

    // Buscar contato existente
    const existingContact = await selectExistingContact(whatsappNumber, userId)

    if (existingContact) {
      return await updateExistingContactIfNeeded(existingContact, contactData, whatsappNumber)
    } else {
      return await createContact(whatsappNumber, contactData, userId)
    }
  } catch (error) {
    console.error('Error in findOrCreateContact:', error)
    return null
  }
}

async function selectExistingContact(whatsappNumber: string, userId: string) {
  const { data, error } = await supabase
    .from('contacts')
    .select('*')
    .eq('whatsapp_number', whatsappNumber)
    .eq('user_id', userId)
    .single()

  if (error && (error as { code?: string }).code !== 'PGRST116') {
    console.error('Error checking existing contact:', error)
    return null
  }
  return data ?? null
}

type ContactRow = { id: string; name: string | null }
async function updateExistingContactIfNeeded(existingContact: ContactRow, contactData: MinimalContactData, whatsappNumber: string) {
  console.log('Contact already exists:', existingContact.name)
  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() }

  const candidate = pickPreferredName(contactData, whatsappNumber)
  const canUpdateFromOutgoing = !!(contactData.isFromMe && candidate)
  if (!contactData.isFromMe || canUpdateFromOutgoing) {
    if (shouldUpdateExistingName(existingContact.name, candidate, whatsappNumber)) {
      updates.name = candidate as string
      console.log('Updating contact name to:', candidate)
    }
  } else {
    console.log('Skipping contact data update for outgoing message without recipient data')
  }

  if (Object.keys(updates).length > 1) {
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

    console.log('Contact updated successfully')
    return updatedContact
  }

  console.log('No updates needed for existing contact')
  return existingContact
}

async function createContact(whatsappNumber: string, contactData: MinimalContactData, userId: string) {
  console.log('Creating new contact')
  const contactName = getCreateContactName(contactData, whatsappNumber)
  console.log('Using contact name:', contactName)

  const newContactData = {
    user_id: userId,
    whatsapp_number: whatsappNumber,
    name: contactName,
    notes: contactData.isFromMe ? 'Contato criado a partir de mensagem enviada' : 'Contato criado automaticamente via Evolution API'
  }

  console.log('New contact data:', newContactData)

  const { data: newContact, error: insertError } = await supabase
    .from('contacts')
    .insert(newContactData)
    .select()
    .single()

  if (insertError) {
    console.error('Error creating contact:', insertError)
    return null
  }

  console.log('New contact created successfully:', newContact.name)
  return newContact
}