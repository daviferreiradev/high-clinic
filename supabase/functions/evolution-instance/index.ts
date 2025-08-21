import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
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

interface EvolutionConfig {
  api_url: string
  global_api_key: string
  webhook_base_url: string
}

interface WhatsAppSettings {
  id: string
  user_id: string
  evolution_instance_name: string
  evolution_instance_token?: string
  webhook_url: string
  is_connected: boolean
  connection_status: string
}

function getEvolutionConfig(): EvolutionConfig {
  const api_url = Deno.env.get('EVOLUTION_API_URL')
  const global_api_key = Deno.env.get('EVOLUTION_API_KEY')
  const webhook_base_url = Deno.env.get('SUPABASE_URL') + '/functions/v1/evolution-webhook'

  if (!api_url || !global_api_key || !webhook_base_url) {
    throw new Error('EVOLUTION_API_URL, EVOLUTION_API_KEY, and WEBHOOK_BASE_URL environment variables must be set')
  }

  // Remove trailing slash from API URL to avoid double slashes
  const cleanApiUrl = api_url.endsWith('/') ? api_url.slice(0, -1) : api_url

  return {
    api_url: cleanApiUrl,
    global_api_key,
    webhook_base_url
  }
}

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
        return new Response(
          JSON.stringify({ error: 'Missing user_id' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Obter configuração da Evolution API via variáveis de ambiente
      let evolutionConfig: EvolutionConfig
      try {
        evolutionConfig = getEvolutionConfig()
      } catch (error) {
        console.error('Evolution API configuration error:', error.message)
        return new Response(
          JSON.stringify({ error: 'Evolution API not configured', details: error.message }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Buscar configurações do usuário e dados do perfil para usar nome da clínica
      const { data: initialSettings, error: settingsError } = await supabase
        .from('whatsapp_settings')
        .select('*')
        .eq('user_id', user_id)
        .single()

      let settings = initialSettings

      // Buscar dados do perfil para obter nome da clínica
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('clinic_name')
        .eq('user_id', user_id)
        .single()

      if (profileError) {
        console.error('Error fetching profile:', profileError)
        return new Response(
          JSON.stringify({ error: 'Profile not found', details: profileError }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Criar nome da instância baseado no nome da clínica
      const sanitizedClinicName = profileData.clinic_name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // Remove acentos
        .replace(/[^a-z0-9]/g, '_') // Replace caracteres especiais com _
        .replace(/_+/g, '_') // Remove múltiplos _ consecutivos
        .replace(/^_|_$/g, '') // Remove _ do início e fim
        .substring(0, 30) // Limita o tamanho
      
      const instanceName = `${sanitizedClinicName}_${user_id.substring(0, 8)}`

      // Se não existe configuração, criar nova
      if (settingsError && settingsError.code === 'PGRST116') {
        const { data: newSettings, error: createError } = await supabase
          .from('whatsapp_settings')
          .insert({
            user_id: user_id,
            evolution_instance_name: instanceName,
            webhook_url: `${evolutionConfig.webhook_base_url}/${user_id}`,
            connection_status: 'disconnected',
            is_connected: false
          })
          .select()
          .single()

        if (createError) {
          console.error('Error creating settings:', createError)
          return new Response(
            JSON.stringify({ error: 'Error creating settings', details: createError }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          )
        }
        settings = newSettings
      }
      // Se existe configuração mas sem nome de instância (após logout), gerar novo nome
      else if (settings && (!settings.evolution_instance_name || action === 'create_instance')) {
        // Se não tem nome de instância ou está criando explicitamente, gerar novo nome
        const shouldUpdateInstanceName = !settings.evolution_instance_name || 
          (action === 'create_instance' && settings.connection_status === 'disconnected')
        
        if (shouldUpdateInstanceName) {
          // Atualizar a linha existente com o novo nome da instância
          const { data: updatedSettings, error: updateError } = await supabase
            .from('whatsapp_settings')
            .update({
              evolution_instance_name: instanceName,
              webhook_url: `${evolutionConfig.webhook_base_url}/${user_id}`,
              connection_status: 'disconnected',
              is_connected: false
            })
            .eq('user_id', user_id)
            .select()
            .single()

          if (updateError) {
            console.error('Error updating settings with new instance name:', updateError)
            return new Response(
              JSON.stringify({ error: 'Error updating settings', details: updateError }),
              { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            )
          }
          settings = updatedSettings
        }
      }

      // Executar ação solicitada
      switch (action) {
        case 'create_instance':
          return await createInstance(settings, evolutionConfig)
        case 'get_qrcode':
          return await getQRCode(settings, evolutionConfig)
        case 'logout_instance':
          return await logoutInstance(settings, evolutionConfig)
        case 'cleanup_instances':
          return await cleanupOrphanedInstances(settings, evolutionConfig)
        default:
          return new Response(
            JSON.stringify({ error: 'Invalid action' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          )
      }
    }

    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Evolution instance error:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

async function createInstance(settings: WhatsAppSettings, config: EvolutionConfig) {
  try {
    console.log('Creating Evolution API instance:', settings.evolution_instance_name)

    // Verificar se a instância já existe e seu status
    const checkResponse = await fetch(
      `${config.api_url}/instance/fetchInstances?instanceName=${settings.evolution_instance_name}`,
      {
        method: 'GET',
        headers: {
          'apikey': config.global_api_key
        }
      }
    )

    if (checkResponse.ok) {
      const instances = await checkResponse.json()
      if (instances.length > 0) {
        const instance = instances[0]
        console.log('Instance already exists with status:', instance.connectionStatus)
        
        // Se a instância está conectada, retornar informações de conexão
        if (instance.connectionStatus === 'open') {
          console.log('Instance is already connected, updating database')
          
          // Atualizar banco de dados para refletir que está conectado
          await supabase
            .from('whatsapp_settings')
            .update({
              is_connected: true,
              connection_status: 'connected',
              qr_code_base64: null, // Limpar QR code pois já está conectado
              last_sync: new Date().toISOString()
            })
            .eq('user_id', settings.user_id)

          return new Response(JSON.stringify({
            success: true,
            instance: instance,
            qrcode: null,
            message: 'Instance already connected',
            connected: true
          }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          })
        }
        
        // Se não está conectada, mas existe, buscar QR code
        console.log('Instance exists but not connected, fetching QR code')
        return await getQRCode(settings, config)
      }
    }

    // Criar nova instância com parâmetros corretos para Evolution API v2
    const webhookSecret = Deno.env.get('EVOLUTION_WEBHOOK_SECRET')
    if (!webhookSecret) {
      throw new Error('EVOLUTION_WEBHOOK_SECRET environment variable must be set')
    }

    const requestBody = {
      instanceName: settings.evolution_instance_name,
      token: config.global_api_key,
      qrcode: true,
      integration: "WHATSAPP-BAILEYS",
      webhook: {
        url: config.webhook_base_url,
        byEvents: true,
        base64: true,
        headers: {
          'Authorization': `Bearer ${webhookSecret}`
        },
        events: [
          "CONNECTION_UPDATE",
          "MESSAGES_UPSERT"
        ]
      },
      rejectCall: false,
      msgCall: "",
      groupsIgnore: true,
      alwaysOnline: false,
      readMessages: false,
      readStatus: false,
      syncFullHistory: false
    }

    const response = await fetch(`${config.api_url}/instance/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': config.global_api_key
      },
      body: JSON.stringify(requestBody)
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`Evolution API error: ${errorText}`)
    }

    const data = await response.json()

    // Atualizar banco de dados com informações da instância
    await supabase
      .from('whatsapp_settings')
      .update({
        evolution_instance_token: data.hash || data.instance?.token,
        connection_status: 'connecting',
        last_sync: new Date().toISOString()
      })
      .eq('user_id', settings.user_id)

    // Tentar buscar QR Code imediatamente
    let qrResponse: { qrcode: string } | null = null
    try {
      qrResponse = await getQRCodeData(settings, config)
    } catch (qrError) {
      console.log('QR code not ready yet, will be available shortly')
    }

    return new Response(JSON.stringify({
      success: true,
      instance: data.instance || { instanceName: settings.evolution_instance_name },
      qrcode: qrResponse?.qrcode || null,
      message: 'Instance created successfully'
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

async function getQRCodeData(settings: WhatsAppSettings, config: EvolutionConfig) {
  const maxAttempts = 5
  let attempt = 0

  while (attempt < maxAttempts) {
    try {
      console.log(`Attempt ${attempt + 1}: Fetching QR code for instance: ${settings.evolution_instance_name}`)

      const response = await fetch(
        `${config.api_url}/instance/connect/${settings.evolution_instance_name}`,
        {
          method: 'GET',
          headers: {
            'apikey': config.global_api_key
          }
        }
      )

      if (response.ok) {
        const data = await response.json()

        // Diferentes estruturas de resposta que a Evolution API pode retornar
        let qrcode: string | null = null

        if (data.base64) {
          qrcode = data.base64
        } else if (data.qrcode?.base64) {
          qrcode = data.qrcode.base64
        } else if (data.qr) {
          qrcode = data.qr
        }

        if (qrcode) {
          console.log('QR code found successfully')
          return { qrcode }
        }
      }

      attempt++
      if (attempt < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 2000))
      }
    } catch (error) {
      console.error(`Attempt ${attempt + 1} failed:`, error)
      attempt++
      if (attempt < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 2000))
      }
    }
  }

  throw new Error(`Failed to get QR code after ${maxAttempts} attempts`)
}

async function getQRCode(settings: WhatsAppSettings, config: EvolutionConfig) {
  try {
    console.log('Getting QR Code for instance:', settings.evolution_instance_name)

    const data = await getQRCodeData(settings, config)

    // Atualizar banco de dados com QR code
    await supabase
      .from('whatsapp_settings')
      .update({
        qr_code_base64: data.qrcode,
        last_sync: new Date().toISOString()
      })
      .eq('user_id', settings.user_id)

    return new Response(JSON.stringify({
      success: true,
      qrcode: data.qrcode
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

async function logoutInstance(settings: WhatsAppSettings, config: EvolutionConfig) {
  try {
    console.log('Logging out from instance:', settings.evolution_instance_name)

    // Fazer logout na Evolution API
    if (settings.evolution_instance_name) {
      try {
        const response = await fetch(
          `${config.api_url}/instance/logout/${settings.evolution_instance_name}`,
          {
            method: 'DELETE',
            headers: {
              'apikey': config.global_api_key
            }
          }
        )

        if (response.ok) {
          console.log('Logout successful from Evolution API')
          
          // Tentar excluir a instância completamente para evitar instâncias órfãs
          try {
            const deleteResponse = await fetch(
              `${config.api_url}/instance/delete/${settings.evolution_instance_name}`,
              {
                method: 'DELETE',
                headers: {
                  'apikey': config.global_api_key
                }
              }
            )
            
            if (deleteResponse.ok) {
              console.log('Instance deleted successfully from Evolution API')
            } else {
              console.log('Instance deletion warning (may not exist):', await deleteResponse.text())
            }
          } catch (deleteError) {
            console.error('Error deleting instance (continuing anyway):', deleteError)
          }
        } else {
          console.log('Evolution API logout warning:', await response.text())
        }
      } catch (apiError) {
        console.error('Error calling Evolution API logout:', apiError)
      }
    }

    // Atualizar status no banco de dados
    const { error: updateError } = await supabase
      .from('whatsapp_settings')
      .update({
        is_connected: false,
        connection_status: 'disconnected',
        qr_code_base64: null,
        phone_number: null,
        profile_name: null,
        profile_picture_url: null,
        // Manter o evolution_instance_name para permitir limpeza
        // mas limpar apenas quando criar uma nova instância
        last_sync: new Date().toISOString()
      })
      .eq('user_id', settings.user_id)

    if (updateError) {
      console.error('Error updating WhatsApp settings:', updateError)
      throw new Error('Failed to update connection status')
    }

    console.log('WhatsApp disconnected successfully')
    
    return new Response(JSON.stringify({
      success: true,
      message: 'WhatsApp disconnected successfully'
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (error) {
    console.error('Error in logoutInstance:', error)
    return new Response(JSON.stringify({
      success: false,
      error: 'Failed to disconnect WhatsApp',
      details: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
}

async function cleanupOrphanedInstances(settings: WhatsAppSettings, config: EvolutionConfig) {
  try {
    console.log('Cleaning up orphaned instances for user:', settings.user_id)

    // Buscar todas as instâncias na Evolution API
    const response = await fetch(`${config.api_url}/instance/fetchInstances`, {
      method: 'GET',
      headers: {
        'apikey': config.global_api_key
      }
    })

    if (!response.ok) {
      throw new Error('Failed to fetch instances')
    }

    const instances = await response.json()
    
    // Filtrar instâncias que pertencem a este usuário (baseado no padrão do nome)
    const userIdShort = settings.user_id.substring(0, 8)
    const userInstances = instances.filter((instance: { instanceName?: string, connectionStatus?: string }) => 
      instance.instanceName && instance.instanceName.includes(userIdShort)
    )

    console.log(`Found ${userInstances.length} instances for user`)

    let deletedCount = 0
    for (const instance of userInstances) {
      // Se a instância não é a atual ou está desconectada, tentar deletar
      if (instance.instanceName !== settings.evolution_instance_name || 
          instance.connectionStatus !== 'open') {
        try {
          const deleteResponse = await fetch(
            `${config.api_url}/instance/delete/${instance.instanceName}`,
            {
              method: 'DELETE',
              headers: {
                'apikey': config.global_api_key
              }
            }
          )
          
          if (deleteResponse.ok) {
            console.log('Deleted orphaned instance:', instance.instanceName)
            deletedCount++
          }
        } catch (error) {
          console.error('Error deleting instance:', instance.instanceName, error)
        }
      }
    }

    return new Response(JSON.stringify({
      success: true,
      message: `Cleanup completed. Deleted ${deletedCount} orphaned instances.`,
      deletedCount
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (error) {
    console.error('Error in cleanup:', error)
    return new Response(JSON.stringify({
      error: 'Failed to cleanup instances',
      details: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
}