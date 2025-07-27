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

// INÚTIL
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

      // Buscar ou criar configurações do WhatsApp para o usuário
      let { data: settings, error: settingsError } = await supabase
        .from('whatsapp_settings')
        .select('*')
        .eq('user_id', user_id)
        .single()

      // Se não existe configuração, criar nova
      if (settingsError && settingsError.code === 'PGRST116') {
        const instanceName = `instance_${user_id.replace(/-/g, '_')}`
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
      // Se existe configuração mas sem nome de instância (após delete), gerar novo nome
      else if (settings && !settings.evolution_instance_name && action === 'create_instance') {
        const instanceName = `instance_${user_id.replace(/-/g, '_')}`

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

      // Executar ação solicitada
      switch (action) {
        case 'create_instance':
          return await createInstance(settings, evolutionConfig)
        case 'get_qrcode':
          return await getQRCode(settings, evolutionConfig)
        case 'get_status':
          return await getInstanceStatus(settings, evolutionConfig)
        case 'delete_instance':
          return await deleteInstance(settings, evolutionConfig)
        case 'restart_instance':
          return await restartInstance(settings, evolutionConfig)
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
    console.log('API URL:', config.api_url)
    console.log('API Key available:', !!config.global_api_key)

    // Verificar se a instância já existe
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
        console.log('Instance already exists, fetching QR code')
        return await getQRCode(settings, config)
      }
    }

    // Criar nova instância com parâmetros corretos para Evolution API v2
    const requestBody = {
      instanceName: settings.evolution_instance_name,
      token: config.global_api_key,
      qrcode: true,
      integration: "WHATSAPP-BAILEYS",
      webhook: {
        url: `${config.webhook_base_url}/${settings.user_id}`,
        byEvents: true,
        base64: false,
        events: [
          "CONNECTION_UPDATE",
          "MESSAGES_UPSERT",
          "CONTACTS_UPSERT",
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

    console.log('Request body:', JSON.stringify(requestBody, null, 2))

    const response = await fetch(`${config.api_url}/instance/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': config.global_api_key
      },
      body: JSON.stringify(requestBody)
    })

    const responseText = await response.text()
    console.log('Evolution API response:', responseText)

    if (!response.ok) {
      throw new Error(`Evolution API error: ${responseText}`)
    }

    const data = JSON.parse(responseText)

    // Atualizar banco de dados com informações da instância
    const { error: updateError } = await supabase
      .from('whatsapp_settings')
      .update({
        evolution_instance_token: data.hash || data.instance?.token,
        connection_status: 'connecting',
        instance_status: 'created',
        last_sync: new Date().toISOString()
      })
      .eq('user_id', settings.user_id)

    if (updateError) {
      console.error('Error updating settings:', updateError)
    }

    // Buscar QR Code imediatamente
    const qrResponse = await getQRCodeData(settings, config)

    return new Response(JSON.stringify({
      success: true,
      instance: data.instance || { instanceName: settings.evolution_instance_name },
      qrcode: qrResponse.qrcode,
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
  const maxAttempts = 10
  let attempt = 0

  while (attempt < maxAttempts) {
    try {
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
        if (data.base64) {
          return { qrcode: data.base64, code: data.code }
        }
      }

      attempt++
      await new Promise(resolve => setTimeout(resolve, 2000)) // Aguardar 2 segundos
    } catch (error) {
      console.error(`Attempt ${attempt} failed:`, error)
      attempt++
      await new Promise(resolve => setTimeout(resolve, 2000))
    }
  }

  throw new Error('Failed to get QR code after multiple attempts')
}

async function getQRCode(settings: WhatsAppSettings, config: EvolutionConfig) {
  try {
    console.log('Getting QR Code for instance:', settings.evolution_instance_name)

    const data = await getQRCodeData(settings, config)

    // Atualizar banco de dados com QR code
    const { error: updateError } = await supabase
      .from('whatsapp_settings')
      .update({
        qr_code: data.code,
        qr_code_base64: data.qrcode,
        last_sync: new Date().toISOString()
      })
      .eq('user_id', settings.user_id)

    if (updateError) {
      console.error('Error updating QR code:', updateError)
    }

    return new Response(JSON.stringify({
      success: true,
      qrcode: data.qrcode,
      code: data.code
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

async function getInstanceStatus(settings: WhatsAppSettings, config: EvolutionConfig) {
  try {
    console.log('Getting status for instance:', settings.evolution_instance_name)

    const response = await fetch(
      `${config.api_url}/instance/connectionState/${settings.evolution_instance_name}`,
      {
        method: 'GET',
        headers: {
          'apikey': config.global_api_key
        }
      }
    )

    const responseText = await response.text()
    console.log('Instance status response:', responseText)

    if (!response.ok) {
      throw new Error(`Evolution API error: ${responseText}`)
    }

    const data = JSON.parse(responseText)

    // Verificar se está conectado
    const isConnected = data.state === 'open' || data.instance?.state === 'open'

    // Se conectado, buscar informações do perfil
    let profileData = null
    if (isConnected) {
      try {
        const profileResponse = await fetch(
          `${config.api_url}/instance/profileStatus/${settings.evolution_instance_name}`,
          {
            method: 'GET',
            headers: {
              'apikey': config.global_api_key
            }
          }
        )

        if (profileResponse.ok) {
          profileData = await profileResponse.json()
        }
      } catch (error) {
        console.error('Error fetching profile:', error)
      }
    }

    // Atualizar banco de dados com status
    const updateData: any = {
      instance_status: data.state || data.instance?.state,
      connection_status: isConnected ? 'connected' : 'disconnected',
      is_connected: isConnected,
      last_sync: new Date().toISOString()
    }

    if (profileData) {
      updateData.phone_number = profileData.wuid?.split('@')[0]
      updateData.profile_name = profileData.name || profileData.pushname
      updateData.profile_picture_url = profileData.profilePictureUrl
    }

    const { error: updateError } = await supabase
      .from('whatsapp_settings')
      .update(updateData)
      .eq('user_id', settings.user_id)

    if (updateError) {
      console.error('Error updating status:', updateError)
    }

    return new Response(JSON.stringify({
      success: true,
      state: data.state || data.instance?.state,
      isConnected: isConnected,
      profile: profileData
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (error) {
    console.error('Error getting status:', error)
    return new Response(JSON.stringify({
      error: 'Failed to get status',
      details: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
}

async function deleteInstance(settings: WhatsAppSettings, config: EvolutionConfig) {
  try {
    console.log('Deleting instance:', settings.evolution_instance_name)

    // PRIMEIRO: Resetar configurações no banco de dados IMEDIATAMENTE
    console.log('Resetting database settings immediately...')
    const { error: updateError } = await supabase
      .from('whatsapp_settings')
      .update({
        evolution_instance_name: null,
        evolution_instance_token: null,
        qr_code: null,
        qr_code_base64: null,
        instance_status: 'disconnected',
        connection_status: 'disconnected',
        is_connected: false,
        phone_number: null,
        profile_name: null,
        profile_picture_url: null,
        last_sync: new Date().toISOString()
      })
      .eq('user_id', settings.user_id)

    if (updateError) {
      console.error('Error updating settings before delete:', updateError)
    } else {
      console.log('Settings reset successfully in database')
    }

    // DEPOIS: Tentar deletar da Evolution API (se existir instância)
    if (settings.evolution_instance_name) {
      try {
        console.log('Attempting logout from Evolution API...')
        await fetch(
          `${config.api_url}/instance/logout/${settings.evolution_instance_name}`,
          {
            method: 'DELETE',
            headers: {
              'apikey': config.global_api_key
            }
          }
        )

        // Aguardar um pouco antes de deletar
        await new Promise(resolve => setTimeout(resolve, 1000))

        console.log('Attempting to delete instance from Evolution API...')
        const response = await fetch(
          `${config.api_url}/instance/delete/${settings.evolution_instance_name}`,
          {
            method: 'DELETE',
            headers: {
              'apikey': config.global_api_key
            }
          }
        )

        if (response.ok) {
          console.log('Instance deleted successfully from Evolution API')
        } else {
          const errorText = await response.text()
          console.log('Evolution API delete warning:', errorText)
        }
      } catch (apiError) {
        console.error('Error calling Evolution API (non-critical):', apiError)
        // Não falhar - as configurações já foram resetadas
      }
    }

    return new Response(JSON.stringify({
      success: true,
      message: 'Instance deleted and settings reset successfully'
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (error) {
    console.error('Error in deleteInstance:', error)

    // Mesmo se houver erro, garantir que o banco foi resetado
    try {
      console.log('Fallback: ensuring database is reset...')
      await supabase
        .from('whatsapp_settings')
        .update({
          evolution_instance_name: null,
          evolution_instance_token: null,
          qr_code: null,
          qr_code_base64: null,
          instance_status: 'disconnected',
          connection_status: 'disconnected',
          is_connected: false,
          phone_number: null,
          profile_name: null,
          profile_picture_url: null,
          last_sync: new Date().toISOString()
        })
        .eq('user_id', settings.user_id)
    } catch (resetError) {
      console.error('Error in fallback reset:', resetError)
    }

    return new Response(JSON.stringify({
      success: true,
      message: 'Settings reset successfully (Evolution API operation may have failed)'
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
}

async function restartInstance(settings: WhatsAppSettings, config: EvolutionConfig) {
  try {
    console.log('Restarting instance:', settings.evolution_instance_name)

    const response = await fetch(
      `${config.api_url}/instance/restart/${settings.evolution_instance_name}`,
      {
        method: 'PUT',
        headers: {
          'apikey': config.global_api_key
        }
      }
    )

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Failed to restart instance: ${error}`)
    }

    return new Response(JSON.stringify({
      success: true,
      message: 'Instance restarted successfully'
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (error) {
    console.error('Error restarting instance:', error)
    return new Response(JSON.stringify({
      error: 'Failed to restart instance',
      details: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
}