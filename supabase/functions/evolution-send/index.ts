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

function getFileExtension(mimetype?: string, fileName?: string): string {
  // Primeiro tentar obter a extensão do nome do arquivo
  if (fileName && fileName.includes('.')) {
    const ext = fileName.split('.').pop();
    if (ext) return `.${ext}`;
  }
  
  // Caso contrário, mapear a partir do MIME type
  const mimeToExt: Record<string, string> = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/gif': '.gif',
    'image/webp': '.webp',
    'image/svg+xml': '.svg',
    'video/mp4': '.mp4',
    'video/mpeg': '.mpeg',
    'video/webm': '.webm',
    'video/avi': '.avi',
    'audio/mpeg': '.mp3',
    'audio/wav': '.wav',
    'audio/ogg': '.ogg',
    'audio/mp4': '.m4a',
    'application/pdf': '.pdf',
    'application/msword': '.doc',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
    'application/vnd.ms-excel': '.xls',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
    'text/plain': '.txt',
  };
  
  return mimetype ? (mimeToExt[mimetype] || '.bin') : '.bin';
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    if (req.method === 'POST') {
      const body = await req.json()
      console.log('Send message request:', body)

      const {
        user_id,
        contact_id,
        message,
        message_type = 'text',
        media_url,
        // Novos campos para Evolution API v2
        number,
        mediatype,
        mimetype,
        caption,
        media,
        fileName
      } = body

      if (!user_id || !contact_id) {
        return new Response('Missing required fields: user_id and contact_id', {
          status: 400,
          headers: corsHeaders
        })
      }

      // Para mensagens de texto, message é obrigatório
      if (message_type === 'text' && !message) {
        return new Response('Missing required field: message', {
          status: 400,
          headers: corsHeaders
        })
      }

      // Para mensagens de mídia/voz, media ou media_url é obrigatório
      if ((message_type === 'media' || message_type === 'voice') && !media && !media_url) {
        return new Response('Missing required field: media or media_url', {
          status: 400,
          headers: corsHeaders
        })
      }

      const config = getEvolutionConfig()

      const { data: settings, error: settingsError } = await supabase
        .from('whatsapp_settings')
        .select('*')
        .eq('user_id', user_id)
        .eq('is_connected', true)
        .single()

      if (settingsError || !settings) {
        console.error('WhatsApp not connected:', settingsError)
        return new Response('WhatsApp not connected', {
          status: 400,
          headers: corsHeaders
        })
      }

      const { data: contact, error: contactError } = await supabase
        .from('contacts')
        .select('whatsapp_number')
        .eq('id', contact_id)
        .eq('user_id', user_id)
        .single()

      if (contactError || !contact) {
        console.error('Contact not found:', contactError)
        return new Response('Contact not found', {
          status: 404,
          headers: corsHeaders
        })
      }

      let endpoint = ''
      const payload: Record<string, unknown> = {}

      if (message_type === 'text') {
        endpoint = `${config.api_url}/message/sendText/${settings.evolution_instance_name}`;
        payload.number = `${contact.whatsapp_number}@s.whatsapp.net`;
        payload.text = message;
        payload.options = {
          delay: 1200,
          presence: 'composing',
          linkPreview: false
        };
      } else if (message_type === 'media' || message_type === 'voice') {
        // Usar diferentes endpoints baseado no tipo de mídia
        const whatsappNumber = number || contact.whatsapp_number;

        if (mediatype === 'audio' || message_type === 'voice') {
          // Para áudio/voz, usar endpoint de áudio com parâmetros específicos para mensagem de voz
          endpoint = `${config.api_url}/message/sendMedia/${settings.evolution_instance_name}`;
          
          payload.number = whatsappNumber;
          payload.mediatype = 'audio';
          payload.mimetype = mimetype || 'audio/ogg; codecs=opus';
          
          // Usar base64 se fornecido, senão usar URL
          if (media) {
            payload.media = media; // Base64 string para áudio
          } else if (media_url) {
            payload.media = media_url; // URL pública para áudio
          }
          
          // Para mensagens de voz, não incluir caption nem fileName
          // Isso fará o WhatsApp tratar como mensagem de voz
          if (message_type === 'voice') {
            // Mensagem de voz nunca tem caption
            // Não incluir fileName para que seja tratado como mensagem de voz
          } else {
            // Para áudios comuns, só incluir caption se ela foi fornecida
            if (caption && caption.trim() !== '') {
              payload.caption = caption.trim();
            }
            payload.fileName = fileName || 'audio';
          }
          
          // Parâmetros específicos para otimizar como mensagem de voz
          payload.options = {
            delay: 1200,
            presence: 'recording' // Mostra status "gravando áudio"
          };
        } else {
          // Para outros tipos de mídia, usar endpoint padrão sendMedia
          endpoint = `${config.api_url}/message/sendMedia/${settings.evolution_instance_name}`;

          payload.number = whatsappNumber;
          payload.mediatype = mediatype || 'document';
          payload.mimetype = mimetype || 'application/octet-stream';
          
          // Só incluir caption se ela foi fornecida manualmente (não vazia)
          if (caption && caption.trim() !== '') {
            payload.caption = caption.trim();
          }
          
          payload.fileName = fileName || 'file';

          // Usar base64 se fornecido, senão usar URL
          if (media) {
            payload.media = media; // Base64 string
          } else if (media_url) {
            payload.media = media_url; // URL pública
          }
        }
      } else {
        return new Response(JSON.stringify({ error: 'Invalid message type' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      // Para arquivos enviados via base64, salvar primeiro no Supabase Storage
      let finalMediaUrl = media_url;
      
      if (message_type === 'media' && media && !media_url) {
        try {
          // Converter base64 para buffer
          const base64Data = media.includes(',') ? media.split(',')[1] : media;
          const buffer = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
          
          // Gerar nome único para o arquivo
          const timestamp = Date.now();
          const fileExtension = getFileExtension(mimetype, fileName);
          const storagePath = `sent/${user_id}/${timestamp}_${fileName || 'file'}${fileExtension}`;
          
          console.log('Uploading sent media to storage:', storagePath);
          
          // Upload para o bucket message-media
          const { data: uploadData, error: uploadError } = await supabase.storage
            .from('message-media')
            .upload(storagePath, buffer, {
              contentType: mimetype === 'audio/mpeg' ? 'audio/mpeg' : (mimetype || 'application/octet-stream'),
              upsert: false
            });
            
          if (uploadError) {
            console.error('Error uploading sent media:', uploadError);
            // Continuar sem URL se o upload falhar
          } else {
            // Obter URL pública acessível do frontend
            const publicBaseUrl = Deno.env.get('PUBLIC_SUPABASE_URL') ?? Deno.env.get('SUPABASE_URL') ?? '';
            finalMediaUrl = `${publicBaseUrl}/storage/v1/object/public/message-media/${storagePath}`;
            console.log('Sent media uploaded successfully:', finalMediaUrl);
            
            // Para Evolution API, manter o base64 original devido a compatibilidade
            // finalMediaUrl será usado apenas para salvar no banco
          }
        } catch (error) {
          console.error('Error processing sent media:', error);
          // Continuar com base64 se houver erro
        }
      }

      console.log('Sending message to Evolution API:', payload)

      const messageResponse = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': config.global_api_key
        },
        body: JSON.stringify(payload)
      })

      const messageData = await messageResponse.json()
      console.log('Evolution API response:', messageData)

      if (!messageResponse.ok) {
        console.error('Failed to send message:', messageData)
        return new Response(`Failed to send message: ${messageData.message || 'Unknown error'}`, {
          status: 400,
          headers: corsHeaders
        })
      }

      // Mapear mediatype para message_type válido
      let dbMessageType = 'document'; // Default
      if (message_type === 'voice') {
        dbMessageType = 'audio'; // Mensagem de voz é salva como áudio no banco
      } else if (mediatype === 'image') {
        dbMessageType = 'image';
      } else if (mediatype === 'video') {
        dbMessageType = 'video';
      } else if (mediatype === 'audio') {
        dbMessageType = 'audio';
      }

      // Determinar o conteúdo a ser salvo no banco
      let contentToSave = '';
      if (message_type === 'text') {
        contentToSave = message;
      } else if (message_type === 'voice') {
        contentToSave = 'Mensagem de voz';
      } else {
        // Para mídia, só usar caption se ela foi fornecida manualmente
        if (caption && caption.trim() !== '') {
          contentToSave = caption.trim();
        } else {
          // Para diferentes tipos de mídia, usar descrições genéricas
          switch (mediatype) {
            case 'image': contentToSave = 'Imagem'; break;
            case 'video': contentToSave = 'Vídeo'; break;
            case 'audio': contentToSave = 'Áudio'; break;
            default: contentToSave = 'Arquivo';
          }
        }
      }

      const { data: savedMessage, error: saveError } = await supabase
        .from('messages')
        .insert({
          user_id: user_id,
          contact_id: contact_id,
          whatsapp_message_id: messageData.key?.id,
          content: contentToSave,
          message_type: message_type === 'text' ? 'text' : dbMessageType,
          media_url: finalMediaUrl,
          is_from_contact: false,
          timestamp: new Date().toISOString()
        })
        .select()
        .single()

      if (saveError) {
        console.error('Error saving message:', saveError)
        return new Response('Message sent but failed to save', {
          status: 500,
          headers: corsHeaders
        })
      }

      return new Response(JSON.stringify({
        success: true,
        message_id: messageData.key?.id,
        saved_message: savedMessage
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    return new Response('Method not allowed', {
      status: 405,
      headers: corsHeaders
    })
  } catch (error) {
    console.error('Send message error:', error)
    return new Response('Internal server error', {
      status: 500,
      headers: corsHeaders
    })
  }
})