import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    // Return Evolution API configuration for frontend
    return new Response(JSON.stringify({
      webhook_base_url: `${Deno.env.get('SUPABASE_URL')}/functions/v1/evolution-webhook`,
      default_api_url: 'https://api.evolution.com.br'
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (error) {
    console.error('Error getting evolution config:', error)
    return new Response('Internal server error', { status: 500 })
  }
})