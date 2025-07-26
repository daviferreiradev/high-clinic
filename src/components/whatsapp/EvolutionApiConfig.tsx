import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Settings, Save, AlertCircle, CheckCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/auth/AuthProvider';

export const EvolutionApiConfig = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [loading, setLoading] = useState(false);
  const [config, setConfig] = useState({
    api_url: 'https://api.evolution.com.br',
    global_api_key: '',
    webhook_base_url: ''
  });
  const [status, setStatus] = useState<'loading' | 'connected' | 'error'>('loading');

  useEffect(() => {
    if (user) {
      fetchConfig();
    }
  }, [user]);

  const fetchConfig = async () => {
    try {
      const { data, error } = await supabase
        .from('evolution_api_config')
        .select('*')
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching config:', error);
        return;
      }

      if (data) {
        setConfig({
          api_url: data.api_url || 'https://api.evolution.com.br',
          global_api_key: data.global_api_key || '',
          webhook_base_url: data.webhook_base_url || `https://apmsbgwnnmbdzphrhmgf.supabase.co/functions/v1/evolution-webhook`
        });
        
        // Test connection if API key is configured
        if (data.global_api_key) {
          testConnection(data.api_url, data.global_api_key);
        } else {
          setStatus('error');
        }
      }
    } catch (error) {
      console.error('Error fetching config:', error);
      setStatus('error');
    }
  };

  const testConnection = async (url: string, apiKey: string) => {
    try {
      setStatus('loading');
      
      // Test connection to Evolution API
      const response = await fetch(`${url}/manager/instances`, {
        method: 'GET',
        headers: {
          'apikey': apiKey
        }
      });

      if (response.ok) {
        setStatus('connected');
      } else {
        setStatus('error');
      }
    } catch (error) {
      console.error('Connection test failed:', error);
      setStatus('error');
    }
  };

  const saveConfig = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('evolution_api_config')
        .upsert({
          api_url: config.api_url,
          global_api_key: config.global_api_key,
          webhook_base_url: config.webhook_base_url,
          updated_at: new Date().toISOString()
        });

      if (error) throw error;

      toast({
        title: "Configuração salva!",
        description: "As configurações da Evolution API foram salvas com sucesso.",
      });

      // Test the new configuration
      if (config.global_api_key) {
        await testConnection(config.api_url, config.global_api_key);
      }
    } catch (error) {
      console.error('Error saving config:', error);
      toast({
        title: "Erro ao salvar configuração",
        description: "Não foi possível salvar as configurações.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = () => {
    switch (status) {
      case 'connected':
        return <Badge variant="default" className="bg-success text-success-foreground"><CheckCircle className="w-3 h-3 mr-1" />Conectado</Badge>;
      case 'error':
        return <Badge variant="destructive"><AlertCircle className="w-3 h-3 mr-1" />Erro de conexão</Badge>;
      default:
        return <Badge variant="secondary">Testando...</Badge>;
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Configuração Evolution API
            </CardTitle>
            <CardDescription>
              Configure sua instância da Evolution API v2
            </CardDescription>
          </div>
          {getStatusBadge()}
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="api_url">URL da API</Label>
            <Input
              id="api_url"
              value={config.api_url}
              onChange={(e) => setConfig(prev => ({ ...prev, api_url: e.target.value }))}
              placeholder="https://api.evolution.com.br"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="global_api_key">Chave da API Global</Label>
            <Input
              id="global_api_key"
              type="password"
              value={config.global_api_key}
              onChange={(e) => setConfig(prev => ({ ...prev, global_api_key: e.target.value }))}
              placeholder="Sua chave da Evolution API"
            />
            <p className="text-xs text-muted-foreground">
              Esta chave será usada para criar e gerenciar instâncias do WhatsApp
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="webhook_base_url">URL Base do Webhook</Label>
            <Input
              id="webhook_base_url"
              value={config.webhook_base_url}
              onChange={(e) => setConfig(prev => ({ ...prev, webhook_base_url: e.target.value }))}
              placeholder="https://apmsbgwnnmbdzphrhmgf.supabase.co/functions/v1/evolution-webhook"
            />
            <p className="text-xs text-muted-foreground">
              URL base onde a Evolution API enviará os webhooks
            </p>
          </div>
        </div>

        <div className="pt-4 border-t">
          <Button 
            onClick={saveConfig} 
            disabled={loading || !config.api_url || !config.global_api_key}
            className="w-full"
          >
            {loading ? (
              <div className="w-4 h-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            Salvar Configuração
          </Button>
        </div>

        {status === 'error' && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
            <div className="flex items-center gap-2 text-destructive">
              <AlertCircle className="w-4 h-4" />
              <span className="font-medium">Erro de conexão</span>
            </div>
            <p className="text-sm text-destructive/80 mt-2">
              Não foi possível conectar com a Evolution API. Verifique:
            </p>
            <ul className="text-sm text-destructive/80 mt-2 list-disc list-inside space-y-1">
              <li>Se a URL da API está correta</li>
              <li>Se a chave da API é válida</li>
              <li>Se o servidor da Evolution API está funcionando</li>
            </ul>
          </div>
        )}

        {status === 'connected' && (
          <div className="bg-success/10 border border-success/20 rounded-lg p-4">
            <div className="flex items-center gap-2 text-success">
              <CheckCircle className="w-4 h-4" />
              <span className="font-medium">Conexão estabelecida</span>
            </div>
            <p className="text-sm text-success/80 mt-2">
              A Evolution API está configurada e funcionando corretamente.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};