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

// Cliente admin do Supabase com service role key para operações sem JWT
const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
)

// Função para verificar autenticação do webhook
function verifyWebhookAuth(req: Request): { isValid: boolean; error?: string } {
  const authHeader = req.headers.get('Authorization')
  const webhookSecret = Deno.env.get('EVOLUTION_WEBHOOK_SECRET')

  if (!webhookSecret) {
    console.error('EVOLUTION_WEBHOOK_SECRET not configured')
    return { isValid: false, error: 'Webhook secret not configured' }
  }

  if (!authHeader) {
    console.error('Missing Authorization header')
    return { isValid: false, error: 'Missing Authorization header' }
  }

  const expectedAuth = `Bearer ${webhookSecret}`
  if (authHeader !== expectedAuth) {
    console.error('Invalid webhook secret')
    return { isValid: false, error: 'Invalid webhook secret' }
  }

  console.log('Webhook authenticated successfully')
  return { isValid: true }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    // 1. Verificar autenticação do webhook primeiro
    const authCheck = verifyWebhookAuth(req)
    if (!authCheck.isValid) {
      console.error('Authentication failed:', authCheck.error)
      return new Response(
        JSON.stringify({ error: 'Unauthorized', details: authCheck.error }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // 2. Log da requisição para debugging
    const url = new URL(req.url)
    console.log('Webhook received from Evolution API:', url.pathname)

    let body
    try {
      body = await req.json()
    } catch (parseError) {
      console.error('Failed to parse request body:', parseError)
      return new Response(
        JSON.stringify({ error: 'Invalid JSON body' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('Webhook payload:', JSON.stringify(body, null, 2))

    // 3. Extrair informações do webhook
    const instanceName = body?.instanceName || body?.instance?.instanceName || body?.instance
    const event = body?.event || ''
    const data = body?.data

    // Log detalhado para debugging
    console.log('Extracted from payload:', {
      instanceName,
      event,
      hasData: !!data
    })

    if (!instanceName) {
      console.error('Missing instance name in webhook payload')
      return new Response(
        JSON.stringify({ error: 'Missing instance name in payload' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`Processing webhook for instance: ${instanceName}, event: ${event}`)

    // 4. Buscar configurações do usuário usando o nome da instância
    const { data: settings, error: settingsError } = await supabase
      .from('whatsapp_settings')
      .select('*')
      .eq('evolution_instance_name', instanceName)
      .single()

    if (settingsError || !settings) {
      console.error('Settings not found for instance:', instanceName, settingsError)
      return new Response(
        JSON.stringify({ 
          error: 'Instance settings not found', 
          instance: instanceName,
          details: settingsError?.message 
        }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`Found settings for user: ${settings.user_id}`)

    // 5. Processar eventos com base no tipo (normalizando nomes)
    const normalizedEvent = typeof event === 'string' ? event.toLowerCase().replace(/_/g, '.') : ''

    switch (normalizedEvent) {
      case 'connection.update':
        await handleConnectionUpdate(settings.user_id, data, instanceName)
        break

      case 'messages.upsert':
        await handleMessageUpsert(settings.user_id, data)
        break

      case 'contacts.upsert':
        // Simplificado: ignorar eventos de contatos para reduzir carga
        console.log('Ignoring contacts.upsert event during connection flow')
        break

      default:
        console.log('Unhandled event type:', event)
        // Não retornar erro para eventos não tratados, apenas log
        break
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
  imageMessage?: { caption?: string; url?: string; mediaUrl?: string; mimetype?: string; mediaKey?: string }
  videoMessage?: { caption?: string; url?: string; mediaUrl?: string; mimetype?: string; mediaKey?: string }
  audioMessage?: { url?: string; mediaUrl?: string; mimetype?: string; mediaKey?: string }
  documentMessage?: { fileName?: string; caption?: string; url?: string; mediaUrl?: string; mimetype?: string; mediaKey?: string }
    contactMessage?: { displayName?: string }
    locationMessage?: unknown
  stickerMessage?: { url?: string; mediaUrl?: string; mimetype?: string; mediaKey?: string }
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

async function handleConnectionUpdate(userId: string, data: ConnectionUpdatePayload, instanceName?: string) {
  try {
    console.log('Connection update for user:', userId, 'instance:', instanceName, 'data:', data)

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
    console.log('🚀 [MESSAGE HANDLER] Starting message processing for user:', userId)
    console.log('🚀 [MESSAGE HANDLER] Raw message data:', JSON.stringify(data, null, 2))

    const message = data as WebhookMessage

    if (!message || !message.key) {
      console.log('❌ [MESSAGE HANDLER] Invalid message: missing message or key')
      return
    }

    console.log('🔍 [MESSAGE HANDLER] Message key analysis:', {
      remoteJid: message.key?.remoteJid,
      fromMe: message.key?.fromMe,
      id: message.key?.id,
      hasMessage: !!message.message
    })

    // Pular mensagens de status, broadcast, etc
    if (message.key?.remoteJid?.includes('@status') ||
      message.key?.remoteJid?.includes('@broadcast') ||
      message.broadcast) {
      console.log('⏭️ [MESSAGE HANDLER] Skipping status/broadcast message')
      return
    }

    const whatsappNumber = extractPhoneNumber(message.key?.remoteJid as string)
    console.log('📞 [MESSAGE HANDLER] Extracted phone number:', whatsappNumber)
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
    const messageData = await extractMessageContent(message, userId)
    console.log('📦 [MESSAGE SAVE] Message content extracted:', {
      type: messageData.type,
      content: messageData.content.substring(0, 100),
      hasMediaUrl: !!messageData.mediaUrl,
      mediaUrl: messageData.mediaUrl
    })

    if (!messageData.content) {
      console.log('❌ [MESSAGE SAVE] No message content found - aborting')
      return
    }

    // Verificar se a mensagem já existe
    console.log('🔍 [MESSAGE SAVE] Checking for duplicate message...')
    const { data: existingMessage } = await supabase
      .from('messages')
      .select('id')
      .eq('whatsapp_message_id', message.key?.id)
      .eq('user_id', userId)
      .single()

    if (existingMessage) {
      console.log('⚠️ [MESSAGE SAVE] Message already exists, skipping:', existingMessage.id)
      return
    }

    // Salvar nova mensagem
    console.log('💾 [MESSAGE SAVE] Preparing to save new message...')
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

    console.log('💾 [MESSAGE SAVE] Message object to save:', {
      user_id: messageToSave.user_id,
      contact_id: messageToSave.contact_id,
      whatsapp_message_id: messageToSave.whatsapp_message_id,
      message_type: messageToSave.message_type,
      hasMediaUrl: !!messageToSave.media_url,
      media_url: messageToSave.media_url,
      is_from_contact: messageToSave.is_from_contact,
      timestamp: messageToSave.timestamp,
      contentLength: messageToSave.content.length
    })

    console.log('💾 [MESSAGE SAVE] Inserting into database...')
    const { data: insertedMessage, error: messageError } = await supabase
      .from('messages')
      .insert(messageToSave)
      .select()

    if (messageError) {
      console.error('❌ [MESSAGE SAVE] Database error:', messageError)
      console.error('❌ [MESSAGE SAVE] Error details:', {
        code: messageError.code,
        message: messageError.message,
        details: messageError.details,
        hint: messageError.hint
      })
    } else {
      console.log('✅ [MESSAGE SAVE] Message saved successfully!')
      console.log('✅ [MESSAGE SAVE] Inserted message data:', insertedMessage)
      console.log('🎉 [MESSAGE SAVE] Message processing completed successfully')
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

async function extractMessageContent(message: WebhookMessage, userId: string): Promise<{ content: string, type: string, mediaUrl?: string }> {
  console.log('📝 [MESSAGE CONTENT] Extracting message content...')
  console.log('📝 [MESSAGE CONTENT] Message structure available:', {
    hasConversation: !!message.message?.conversation,
    hasExtendedText: !!message.message?.extendedTextMessage,
    hasImage: !!message.message?.imageMessage,
    hasVideo: !!message.message?.videoMessage,
    hasAudio: !!message.message?.audioMessage,
    hasDocument: !!message.message?.documentMessage,
    hasContact: !!message.message?.contactMessage,
    hasLocation: !!message.message?.locationMessage,
    hasSticker: !!message.message?.stickerMessage,
    hasReaction: !!message.message?.reactionMessage
  })

  let content = ''
  let type = 'text'
  let mediaUrl: string | undefined = undefined

  // Processar diferentes tipos de mensagem
  if (message.message?.conversation) {
    console.log('📝 [MESSAGE CONTENT] Processing text conversation')
    content = message.message.conversation
  } else if (message.message?.extendedTextMessage?.text) {
    console.log('📝 [MESSAGE CONTENT] Processing extended text message')
    content = message.message.extendedTextMessage.text
  } else if (message.message?.imageMessage) {
    console.log('🖼️ [MESSAGE CONTENT] Processing image message')
    const img = message.message.imageMessage
    console.log('🖼️ [MESSAGE CONTENT] Image data:', {
      caption: img.caption,
      hasUrl: !!img.url,
      hasMediaUrl: !!img.mediaUrl,
      hasMediaKey: !!img.mediaKey
    })
    content = img.caption || 'Imagem'
    type = 'image'
    const originalUrl = img.url || img.mediaUrl
    mediaUrl = await archiveMediaFile(originalUrl, type, userId, message.key?.id || '', undefined, img.mimetype, img.mediaKey)
  } else if (message.message?.videoMessage) {
    console.log('🎥 [MESSAGE CONTENT] Processing video message')
    const vid = message.message.videoMessage
    console.log('🎥 [MESSAGE CONTENT] Video data:', {
      caption: vid.caption,
      hasUrl: !!vid.url,
      hasMediaUrl: !!vid.mediaUrl,
      hasMediaKey: !!vid.mediaKey
    })
    content = vid.caption || 'Vídeo'
    type = 'video'
    const originalUrl = vid.url || vid.mediaUrl
    mediaUrl = await archiveMediaFile(originalUrl, type, userId, message.key?.id || '', undefined, vid.mimetype, vid.mediaKey)
  } else if (message.message?.audioMessage) {
    console.log('🎵 [MESSAGE CONTENT] Processing audio message')
    const aud = message.message.audioMessage
    console.log('🎵 [MESSAGE CONTENT] Audio data:', {
      hasUrl: !!aud.url,
      hasMediaUrl: !!aud.mediaUrl,
      hasMediaKey: !!aud.mediaKey
    })
    content = 'Áudio'
    type = 'audio'
    const originalUrl = aud.url || aud.mediaUrl
    mediaUrl = await archiveMediaFile(originalUrl, type, userId, message.key?.id || '', undefined, aud.mimetype, aud.mediaKey)
  } else if (message.message?.documentMessage) {
    console.log('📄 [MESSAGE CONTENT] Processing document message')
    const doc = message.message.documentMessage
    console.log('📄 [MESSAGE CONTENT] Document data:', {
      fileName: doc.fileName,
      caption: doc.caption,
      hasUrl: !!doc.url,
      hasMediaUrl: !!doc.mediaUrl,
      hasMediaKey: !!doc.mediaKey
    })
    // Para documentos, usar caption se disponível, senão usar descrição genérica
    content = doc.caption || 'Documento'
    type = 'document'
    const originalUrl = doc.url || doc.mediaUrl
    mediaUrl = await archiveMediaFile(originalUrl, type, userId, message.key?.id || '', doc.fileName, doc.mimetype, doc.mediaKey)
  } else if (message.message?.contactMessage) {
    console.log('👤 [MESSAGE CONTENT] Processing contact message')
    content = `Contato: ${message.message.contactMessage.displayName}`
    type = 'contact'
  } else if (message.message?.locationMessage) {
    console.log('📍 [MESSAGE CONTENT] Processing location message')
    content = 'Localização'
    type = 'location'
  } else if (message.message?.stickerMessage) {
    console.log('🏷️ [MESSAGE CONTENT] Processing sticker message')
    const stk = message.message.stickerMessage
    console.log('🏷️ [MESSAGE CONTENT] Sticker data:', {
      hasUrl: !!stk.url,
      hasMediaUrl: !!stk.mediaUrl,
      hasMediaKey: !!stk.mediaKey
    })
    content = 'Figurinha'
    type = 'sticker'
    const originalUrl = stk.url || stk.mediaUrl
    mediaUrl = await archiveMediaFile(originalUrl, type, userId, message.key?.id || '', undefined, stk.mimetype, stk.mediaKey)
  } else if (message.message?.reactionMessage) {
    console.log('😀 [MESSAGE CONTENT] Processing reaction message')
    content = `Reação: ${message.message.reactionMessage.text}`
    type = 'reaction'
  } else {
    console.log('❓ [MESSAGE CONTENT] Unsupported message type')
    console.log('❓ [MESSAGE CONTENT] Available message keys:', Object.keys(message.message || {}))
    // Tipo de mensagem não suportado
    content = 'Mensagem não suportada'
    type = 'unsupported'
  }

  console.log('✅ [MESSAGE CONTENT] Extraction completed:', {
    content: content.substring(0, 50) + (content.length > 50 ? '...' : ''),
    type,
    hasMediaUrl: !!mediaUrl,
    mediaUrl: mediaUrl?.substring(0, 50) + (mediaUrl && mediaUrl.length > 50 ? '...' : '')
  })

  return { content, type, mediaUrl }
}

// Função para fazer o download e arquivamento do arquivo de mídia
async function archiveMediaFile(
  originalUrl: string | undefined,
  mediaType: string,
  userId: string,
  messageId: string,
  fileName?: string,
  mimeType?: string,
  mediaKey?: string
): Promise<string | undefined> {
  console.log('🎯 [MEDIA ARCHIVE] Starting media archiving process')
  console.log('🎯 [MEDIA ARCHIVE] Parameters:', {
    originalUrl: originalUrl?.substring(0, 100) + '...',
    mediaType,
    userId,
    messageId,
    fileName,
    mimeType
  })

  if (!originalUrl) {
    console.log('❌ [MEDIA ARCHIVE] No media URL provided')
    return undefined
  }

  try {
    console.log('📥 [MEDIA ARCHIVE] Starting download from Evolution API...')
    console.log('📥 [MEDIA ARCHIVE] Full URL:', originalUrl)
    
    // Fazer download do arquivo
    const response = await fetch(originalUrl)
    console.log('📥 [MEDIA ARCHIVE] Download response status:', response.status)
    console.log('📥 [MEDIA ARCHIVE] Download response headers:', Object.fromEntries(response.headers.entries()))
    
    if (!response.ok) {
      throw new Error(`Failed to download media: ${response.status} ${response.statusText}`)
    }

    const arrayBuffer = await response.arrayBuffer()
    let uint8Array = new Uint8Array(arrayBuffer)
    console.log('📥 [MEDIA ARCHIVE] Downloaded file size:', uint8Array.length, 'bytes')

    // Tentativa de descriptografar se mediaKey presente
  if (mediaKey) {
      try {
        console.log('🔐 [MEDIA ARCHIVE] MediaKey detected. Attempting decryption...')
        const decrypted = await decryptWhatsAppMedia(uint8Array, mediaKey, mediaType)
        if (decrypted) {
          uint8Array = new Uint8Array(decrypted.data)
          // Se não houver mimeType explícito, usar o detectado
          if (!mimeType && decrypted.detectedContentType) {
            mimeType = decrypted.detectedContentType
          }
          console.log('🔐 [MEDIA ARCHIVE] Decryption successful. Decrypted size:', uint8Array.length)
        } else {
          console.log('⚠️ [MEDIA ARCHIVE] Decryption returned null (keeping original bytes)')
        }
      } catch (decErr) {
        console.error('❌ [MEDIA ARCHIVE] Decryption failed, using encrypted bytes:', decErr)
      }
    }
    
    // Determinar Content-Type correto para upload
    let uploadContentType = mimeType || response.headers.get('content-type') || 'application/octet-stream'
    
    // Forçar um Content-Type mais confiável baseado no mediaType
    switch (mediaType) {
  case 'image': uploadContentType = mimeType || 'image/jpeg'; break;
  case 'sticker': uploadContentType = mimeType || 'image/webp'; break;
  case 'video': uploadContentType = mimeType || 'video/mp4'; break;
  case 'audio': uploadContentType = mimeType || 'audio/mpeg'; break;
        // Para documentos, o mimeType do payload é mais confiável
  case 'document': uploadContentType = mimeType || 'application/pdf'; break;
    }

    // Determinar extensão do arquivo
    const extension = getFileExtension(mediaType, uploadContentType, fileName)
    
    console.log('📝 [MEDIA ARCHIVE] File details:', { 
      originalContentType: response.headers.get('content-type'), 
      uploadContentType,
      extension,
      mediaType
    })
    
    // Gerar nome único para o arquivo
    const timestamp = Date.now()
    const uniqueFileName = `${userId}/${mediaType}/${timestamp}_${messageId}${extension}`
    console.log('📁 [MEDIA ARCHIVE] Generated filename:', uniqueFileName)
    
    // Verificar configurações do Supabase
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const publicSupabaseUrl = Deno.env.get('PUBLIC_SUPABASE_URL')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    
    console.log('🔧 [MEDIA ARCHIVE] Environment check:', {
      supabaseUrl: supabaseUrl?.substring(0, 30) + '...',
      publicSupabaseUrl: publicSupabaseUrl?.substring(0, 30) + '...',
      hasServiceRoleKey: !!serviceRoleKey
    })
    
    console.log('☁️ [MEDIA ARCHIVE] Starting upload to Supabase Storage...')
    
    // Upload para o Supabase Storage
    const { data, error } = await supabase.storage
      .from('message-media')
      .upload(uniqueFileName, uint8Array, {
        contentType: uploadContentType,
        upsert: false
      })

    if (error) {
      console.error('❌ [MEDIA ARCHIVE] Storage upload error:', error)
      console.error('❌ [MEDIA ARCHIVE] Error details:', {
        message: error.message,
        statusCode: (error as Record<string, unknown>)?.statusCode,
        error: (error as Record<string, unknown>)?.error
      })
      // Fallback: retorna a URL original
      console.log('🔄 [MEDIA ARCHIVE] Using fallback: original URL')
      return originalUrl
    }

    console.log('✅ [MEDIA ARCHIVE] Upload successful!')
    console.log('✅ [MEDIA ARCHIVE] Storage data:', data)

    // Gerar URL pública permanente
    // Para ambiente local, construir URL manualmente para evitar problemas com URLs internas do Docker
    const urlToUse = publicSupabaseUrl || supabaseUrl || ''
    const publicUrl = `${urlToUse}/storage/v1/object/public/message-media/${uniqueFileName}`

    console.log('🌐 [MEDIA ARCHIVE] Generated public URL:', publicUrl)
    
    // Testar se a URL está acessível usando URL interno do Docker
    try {
      console.log('🧪 [MEDIA ARCHIVE] Testing URL accessibility...')
      // Para testes internos, usar SUPABASE_URL (Kong) em vez de PUBLIC_SUPABASE_URL
      const internalTestUrl = `${supabaseUrl}/storage/v1/object/public/message-media/${uniqueFileName}`
      console.log(`🧪 [MEDIA ARCHIVE] Testing internal URL: ${internalTestUrl}`)
      const testResponse = await fetch(internalTestUrl, { method: 'HEAD' })
      console.log(`✅ [MEDIA ARCHIVE] URL test result: ${testResponse.status}`)
      if (testResponse.status === 200) {
        console.log('✅ [MEDIA ARCHIVE] URL is accessible via internal network!')
      } else {
        console.log(`⚠️ [MEDIA ARCHIVE] URL returned status: ${testResponse.status}`)
      }
    } catch (testError) {
      console.error('❌ [MEDIA ARCHIVE] URL test failed:', testError)
    }

    console.log('🎉 [MEDIA ARCHIVE] Media archived successfully!')
    return publicUrl

  } catch (error) {
    console.error('💥 [MEDIA ARCHIVE] Critical error during archiving:', error)
    console.error('💥 [MEDIA ARCHIVE] Error stack:', (error as Error)?.stack)
    // Fallback: retorna a URL original
    console.log('🔄 [MEDIA ARCHIVE] Using fallback: original URL due to error')
    return originalUrl
  }
}

// Função auxiliar para determinar a extensão do arquivo
function getFileExtension(mediaType: string, contentType: string, fileName?: string): string {
  // Se temos um fileName com extensão, usar ela
  if (fileName && fileName.includes('.')) {
    const parts = fileName.split('.')
    return '.' + parts[parts.length - 1]
  }
  
  // Mapear por Content-Type
  const contentTypeMap: Record<string, string> = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/gif': '.gif',
    'image/webp': '.webp',
    'video/mp4': '.mp4',
    'video/avi': '.avi',
    'video/mov': '.mov',
    'video/webm': '.webm',
    'audio/mp3': '.mp3',
    'audio/mpeg': '.mp3',
    'audio/wav': '.wav',
    'audio/ogg': '.ogg',
    'audio/aac': '.aac',
    'application/pdf': '.pdf',
    'application/msword': '.doc',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
    'application/vnd.ms-excel': '.xls',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
    'text/plain': '.txt',
  }
  
  if (contentTypeMap[contentType]) {
    return contentTypeMap[contentType]
  }
  
  // Fallback por tipo de mídia
  const mediaTypeMap: Record<string, string> = {
    'image': '.jpg',
    'video': '.mp4',
    'audio': '.mp3',
    'document': '.pdf',
    'sticker': '.webp'
  }
  
  return mediaTypeMap[mediaType] || '.bin'
}

type MinimalContactData = { pushName?: string; name?: string; verifiedBizName?: string; isFromMe?: boolean; profilePictureUrl?: string };

// ================= REAL CRYPTO HELPERS (WhatsApp media decryption) =================
// Processo: HKDF(mediaKey, info= "WhatsApp <Type> Keys", length=112) => iv(16)|cipherKey(32)|macKey(32)|refKey(32)
// Arquivo baixado contém: ciphertext + mac(10 bytes). MAC = first10(HMAC-SHA256(macKey, iv|ciphertext))
// Descriptografar AES-CBC(cipherKey, iv, ciphertext) => mídia bruta.

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64.replace(/\n|\r/g, ''))
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

async function hmacSha256(keyBytes: Uint8Array, data: Uint8Array): Promise<ArrayBuffer> {
  // @ts-expect-error: Deno's crypto.subtle is available at runtime
  const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  // @ts-expect-error: Deno's crypto.subtle is available at runtime
  return await crypto.subtle.sign('HMAC', key, data)
}

async function hkdfExpand(mediaKey: Uint8Array, info: Uint8Array, length: number): Promise<Uint8Array> {
  const salt = new Uint8Array(32).fill(0)
  const prk = new Uint8Array(await hmacSha256(salt, mediaKey))
  
  const prkKey = await crypto.subtle.importKey('raw', prk, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  
  const okm = new Uint8Array(length)
  let prev = new Uint8Array(0)
  let pos = 0
  let block = 1
  
  while (pos < length) {
    const input = new Uint8Array(prev.length + info.length + 1)
    input.set(prev, 0)
    input.set(info, prev.length)
    input[input.length - 1] = block
    
    const tBuf = await crypto.subtle.sign('HMAC', prkKey, input)
    const t = new Uint8Array(tBuf)
    
    const take = Math.min(t.length, length - pos)
    okm.set(t.subarray(0, take), pos)
    
    prev = t
    pos += take
    block++
  }
  
  return okm
}

function appInfoFor(mediaType: string): Uint8Array {
  const map: Record<string, string> = {
    image: 'WhatsApp Image Keys',
    video: 'WhatsApp Video Keys',
    audio: 'WhatsApp Audio Keys',
    document: 'WhatsApp Document Keys',
    sticker: 'WhatsApp Image Keys' // Stickers are treated as images for decryption
  }
  // Fallback to image keys if type is unknown
  return new TextEncoder().encode(map[mediaType] || 'WhatsApp Image Keys')
}

async function aesCbcDecrypt(ciphertext: Uint8Array, key: Uint8Array, iv: Uint8Array): Promise<ArrayBuffer> {
  // @ts-expect-error: Deno's crypto.subtle is available at runtime
  const cryptoKey = await crypto.subtle.importKey('raw', key, { name: 'AES-CBC', length: 256 }, false, ['decrypt'])
  // @ts-expect-error: Deno's crypto.subtle is available at runtime
  return await crypto.subtle.decrypt({ name: 'AES-CBC', iv }, cryptoKey, ciphertext)
}

function sniffContentType(bytes: Uint8Array): string | undefined {
  const signatures: Record<string, number[]> = {
    'image/jpeg': [0xff, 0xd8, 0xff],
    'image/png': [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    'image/gif': [0x47, 0x49, 0x46, 0x38],
    'image/webp': [0x52, 0x49, 0x46, 0x46, -1, -1, -1, -1, 0x57, 0x45, 0x42, 0x50], // -1 is a wildcard
    'video/mp4': [0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70],
    'audio/ogg': [0x4f, 0x67, 0x67, 0x53],
    'application/pdf': [0x25, 0x50, 0x44, 0x46],
  }

  for (const mime in signatures) {
    const sig = signatures[mime]
    if (bytes.length < sig.length) continue
    let match = true
    for (let i = 0; i < sig.length; i++) {
      if (sig[i] !== -1 && sig[i] !== bytes[i]) {
        match = false
        break
      }
    }
    if (match) return mime
  }
  return undefined
}

async function decryptWhatsAppMedia(
  encrypted: Uint8Array, 
  mediaKeyB64: string, 
  mediaType: string
): Promise<{ data: Uint8Array; detectedContentType?: string } | null> {
  try {
    console.log(`[DECRYPT] Starting decryption for ${mediaType}...`);
    const mediaKey = b64ToBytes(mediaKeyB64)
    
    if (mediaKey.length !== 32) {
      console.warn(`[DECRYPT] Invalid mediaKey length: ${mediaKey.length}. Skipping decryption.`);
      return null
    }
    
    const macTruncLen = 10
    if (encrypted.length <= macTruncLen) {
      console.warn(`[DECRYPT] Encrypted data is too small (${encrypted.length} bytes) to contain MAC. Skipping decryption.`);
      return null
    }

    const fileMac = encrypted.subarray(encrypted.length - macTruncLen)
    const ciphertext = encrypted.subarray(0, encrypted.length - macTruncLen)
    
    const info = appInfoFor(mediaType)
    const expanded = await hkdfExpand(mediaKey, info, 112)
    
    const iv = expanded.subarray(0, 16)
    const cipherKey = expanded.subarray(16, 48)
    const macKey = expanded.subarray(48, 80)
    
    // Validate MAC
    const macData = new Uint8Array(iv.length + ciphertext.length)
    macData.set(iv, 0)
    macData.set(ciphertext, iv.length)
    
    const fullMac = new Uint8Array(await hmacSha256(macKey, macData))
    const fullMacTrunc = fullMac.subarray(0, macTruncLen)
    
    let macValid = true
    for (let i = 0; i < macTruncLen; i++) {
      if (fullMacTrunc[i] !== fileMac[i]) {
        macValid = false
        break
      }
    }
    
    if (!macValid) {
      console.error('[DECRYPT] MAC validation failed! The media file may be corrupt or the key is wrong. Aborting decryption.');
      return null
    }
    console.log('[DECRYPT] MAC validation successful.');

    const decrypted = new Uint8Array(await aesCbcDecrypt(ciphertext, cipherKey, iv))
    console.log(`[DECRYPT] Decryption finished. Decrypted size: ${decrypted.length} bytes.`);
    
    const detected = sniffContentType(decrypted)
    if(detected) {
      console.log(`[DECRYPT] Sniffed content type: ${detected}`);
    } else {
      console.log('[DECRYPT] Could not sniff content type from decrypted data.');
    }
    
    return { data: decrypted, detectedContentType: detected }
  } catch (e) {
    console.error('[DECRYPT] A critical error occurred during media decryption:', e)
    return null
  }
}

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
    // Removida a observação automática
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