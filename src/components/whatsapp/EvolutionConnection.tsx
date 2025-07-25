import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { QrCode, Smartphone, CheckCircle, AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/auth/AuthProvider';

interface EvolutionConnectionProps {
  onConnectionChange?: (isConnected: boolean) => void;
}

export const EvolutionConnection = ({ onConnectionChange }: EvolutionConnectionProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [loading, setLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected');
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [profileInfo, setProfileInfo] = useState<any>(null);
  const [instanceName, setInstanceName] = useState<string>('');

  useEffect(() => {
    if (user) {
      checkConnectionStatus();
      // Set up real-time subscription for status updates
      const subscription = supabase
        .channel('whatsapp-status')
        .on(
          'postgres_changes',
          { 
            event: 'UPDATE', 
            schema: 'public', 
            table: 'whatsapp_settings',
            filter: `user_id=eq.${user.id}`
          },
          (payload) => {
            console.log('WhatsApp status update:', payload.new);
            updateConnectionStatus(payload.new);
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(subscription);
      };
    }
  }, [user]);

  const checkConnectionStatus = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('whatsapp_settings')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error checking connection status:', error);
        return;
      }

      if (data) {
        updateConnectionStatus(data);
      }
    } catch (error) {
      console.error('Error checking connection status:', error);
    }
  };

  const updateConnectionStatus = (data: any) => {
    setConnectionStatus(data.is_connected ? 'connected' : 'disconnected');
    setQrCode(data.qr_code_base64);
    setInstanceName(data.evolution_instance_name || '');
    
    if (data.is_connected) {
      setProfileInfo({
        phone_number: data.phone_number,
        profile_name: data.profile_name,
        profile_picture_url: data.profile_picture_url
      });
    } else {
      setProfileInfo(null);
    }

    onConnectionChange?.(data.is_connected);
  };

  const createInstance = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('evolution-instance', {
        body: { 
          user_id: user.id, 
          action: 'create_instance' 
        }
      });

      if (error) throw error;

      if (data.success) {
        setConnectionStatus('connecting');
        setQrCode(data.qrcode);
        
        toast({
          title: "Instância criada!",
          description: "Escaneie o QR Code com seu WhatsApp para conectar.",
        });

        // Start polling for connection status
        pollConnectionStatus();
      }
    } catch (error) {
      console.error('Error creating instance:', error);
      toast({
        title: "Erro ao criar instância",
        description: "Não foi possível criar a instância do WhatsApp.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const refreshQRCode = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('evolution-instance', {
        body: { 
          user_id: user.id, 
          action: 'get_qrcode' 
        }
      });

      if (error) throw error;

      if (data.success) {
        setQrCode(data.qrcode);
        
        toast({
          title: "QR Code atualizado!",
          description: "Escaneie o novo QR Code com seu WhatsApp.",
        });
      }
    } catch (error) {
      console.error('Error refreshing QR code:', error);
      toast({
        title: "Erro ao atualizar QR Code",
        description: "Não foi possível atualizar o QR Code.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const disconnect = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('evolution-instance', {
        body: { 
          user_id: user.id, 
          action: 'delete_instance' 
        }
      });

      if (error) throw error;

      setConnectionStatus('disconnected');
      setQrCode(null);
      setProfileInfo(null);
      
      toast({
        title: "Desconectado!",
        description: "WhatsApp foi desconectado com sucesso.",
      });
    } catch (error) {
      console.error('Error disconnecting:', error);
      toast({
        title: "Erro ao desconectar",
        description: "Não foi possível desconectar o WhatsApp.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const pollConnectionStatus = () => {
    const interval = setInterval(async () => {
      if (!user) {
        clearInterval(interval);
        return;
      }

      try {
        const { data, error } = await supabase.functions.invoke('evolution-instance', {
          body: { 
            user_id: user.id, 
            action: 'get_status' 
          }
        });

        if (error) throw error;

        if (data.isConnected) {
          clearInterval(interval);
          setConnectionStatus('connected');
          toast({
            title: "Conectado!",
            description: "WhatsApp conectado com sucesso!",
          });
        }
      } catch (error) {
        console.error('Error polling status:', error);
      }
    }, 3000);

    // Clear interval after 5 minutes
    setTimeout(() => clearInterval(interval), 300000);
  };

  const getStatusBadge = () => {
    switch (connectionStatus) {
      case 'connected':
        return <Badge variant="default" className="bg-success text-success-foreground"><CheckCircle className="w-3 h-3 mr-1" />Conectado</Badge>;
      case 'connecting':
        return <Badge variant="secondary"><Loader2 className="w-3 h-3 mr-1 animate-spin" />Conectando</Badge>;
      default:
        return <Badge variant="destructive"><AlertCircle className="w-3 h-3 mr-1" />Desconectado</Badge>;
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Smartphone className="w-5 h-5" />
              WhatsApp Evolution API
            </CardTitle>
            <CardDescription>
              Conecte seu WhatsApp usando Evolution API v2
            </CardDescription>
          </div>
          {getStatusBadge()}
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {connectionStatus === 'disconnected' && (
          <div className="text-center space-y-4">
            <p className="text-muted-foreground">
              Clique no botão abaixo para criar uma nova instância e conectar seu WhatsApp.
            </p>
            <Button 
              onClick={createInstance} 
              disabled={loading}
              className="w-full"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <QrCode className="w-4 h-4 mr-2" />
              )}
              Conectar WhatsApp
            </Button>
          </div>
        )}

        {connectionStatus === 'connecting' && qrCode && (
          <div className="text-center space-y-4">
            <p className="text-muted-foreground">
              Escaneie o QR Code abaixo com seu WhatsApp:
            </p>
            <div className="flex justify-center">
              <div className="bg-white p-4 rounded-lg">
                <img 
                  src={`data:image/png;base64,${qrCode}`} 
                  alt="QR Code WhatsApp"
                  className="max-w-64 max-h-64"
                />
              </div>
            </div>
            <div className="flex gap-2 justify-center">
              <Button 
                variant="outline" 
                onClick={refreshQRCode} 
                disabled={loading}
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Atualizar QR Code
              </Button>
              <Button 
                variant="destructive" 
                onClick={disconnect} 
                disabled={loading}
              >
                Cancelar
              </Button>
            </div>
          </div>
        )}

        {connectionStatus === 'connected' && profileInfo && (
          <div className="space-y-4">
            <div className="text-center space-y-2">
              <CheckCircle className="w-12 h-12 text-success mx-auto" />
              <h3 className="text-lg font-semibold text-success">WhatsApp Conectado!</h3>
            </div>
            
            <div className="bg-muted/50 p-4 rounded-lg space-y-2">
              <h4 className="font-medium">Informações da conta:</h4>
              {profileInfo.profile_name && (
                <p><strong>Nome:</strong> {profileInfo.profile_name}</p>
              )}
              {profileInfo.phone_number && (
                <p><strong>Número:</strong> +{profileInfo.phone_number}</p>
              )}
              <p><strong>Instância:</strong> {instanceName}</p>
            </div>

            <Button 
              variant="destructive" 
              onClick={disconnect} 
              disabled={loading}
              className="w-full"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <AlertCircle className="w-4 h-4 mr-2" />
              )}
              Desconectar WhatsApp
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};