import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, MessageSquare, Smartphone, Settings, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/auth/AuthProvider';

interface WhatsAppOnboardingProps {
  onComplete: () => void;
}

export const WhatsAppOnboarding = ({ onComplete }: WhatsAppOnboardingProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected');

  const steps = [
    {
      id: 1,
      title: 'Bem-vindo ao Setup',
      description: 'Vamos conectar sua conta do WhatsApp Business',
      icon: MessageSquare,
      color: 'text-secondary'
    },
    {
      id: 2,
      title: 'Conectar WhatsApp Business',
      description: 'Conecte sua conta usando o sistema seguro da Meta',
      icon: Smartphone,
      color: 'text-accent'
    },
    {
      id: 3,
      title: 'Configuração Concluída',
      description: 'Sua conta está conectada e pronta para uso',
      icon: CheckCircle,
      color: 'text-success'
    }
  ];

  useEffect(() => {
    checkConnectionStatus();
  }, [user]);

  const checkConnectionStatus = async () => {
    if (!user) return;
    
    try {
      console.log('Checking WhatsApp connection status for user:', user.id);
      
      const { data, error } = await supabase
        .from('whatsapp_settings')
        .select('connection_status, is_connected')
        .eq('user_id', user.id)
        .maybeSingle();
      
      if (error) {
        console.error('Error querying WhatsApp settings:', error);
        return;
      }
      
      // If no record exists, create one with default values
      if (!data) {
        console.log('No WhatsApp settings found, creating initial record');
        
        const { error: insertError } = await supabase
          .from('whatsapp_settings')
          .insert({
            user_id: user.id,
            connection_status: 'disconnected',
            is_connected: false
          });
        
        if (insertError) {
          console.error('Error creating initial WhatsApp settings:', insertError);
        } else {
          console.log('Initial WhatsApp settings created successfully');
        }
        
        return;
      }
      
      console.log('WhatsApp settings found:', data);
      
      if (data.is_connected) {
        setConnectionStatus('connected');
        setCurrentStep(3);
      }
    } catch (error) {
      console.error('Error checking connection status:', error);
    }
  };

  const connectWhatsApp = async () => {
    if (!user) return;
    
    setLoading(true);
    setConnectionStatus('connecting');
    
    try {
      // Mostrar mensagem de configuração necessária
      toast({
        title: "Configuração Necessária",
        description: "O WhatsApp Business API precisa ser configurado no Facebook Developer Dashboard antes do uso. Entre em contato com o suporte para mais informações.",
        variant: "destructive",
      });
      
      setConnectionStatus('disconnected');
      
      // Código de exemplo para quando a configuração estiver pronta:
      /*
      // Initialize Facebook SDK
      await new Promise<void>((resolve, reject) => {
        if (typeof window.FB !== 'undefined') {
          resolve();
          return;
        }
        
        const script = document.createElement('script');
        script.src = 'https://connect.facebook.net/en_US/sdk.js';
        script.async = true;
        script.defer = true;
        script.crossOrigin = 'anonymous';
        
        script.onload = () => {
          window.FB.init({
            appId: 'SEU_APP_ID_AQUI', // App ID do Facebook Developer Dashboard
            version: 'v23.0', // Versão mais recente da API
            xfbml: true,
            autoLogAppEvents: true,
          });
          resolve();
        };
        
        script.onerror = reject;
        document.head.appendChild(script);
      });
      
      // Adicionar listener para eventos de sessão
      window.addEventListener('message', (event) => {
        if (!event.origin.endsWith('facebook.com')) return;
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'WA_EMBEDDED_SIGNUP') {
            console.log('WhatsApp Embedded Signup event: ', data);
            // Processar dados do evento aqui
          }
        } catch (error) {
          console.log('WhatsApp Embedded Signup event: ', event.data);
        }
      });
      
      // Launch WhatsApp Embedded Signup
      window.FB.login((response: any) => {
        if (response.authResponse) {
          handleAuthSuccess(response.authResponse.code);
        } else {
          toast({
            title: "Erro na conexão",
            description: "Falha ao conectar com WhatsApp Business. Tente novamente.",
            variant: "destructive",
          });
          setConnectionStatus('disconnected');
        }
      }, {
        config_id: 'SEU_CONFIG_ID_AQUI', // Configuration ID do Facebook Login for Business
        response_type: 'code',
        override_default_response_type: true,
        extras: {
          setup: {},
          featureType: 'STANDARD', // ou 'ADVANCED' dependendo da configuração
          sessionInfoVersion: '3'
        }
      });
      */
      
    } catch (error) {
      console.error('Error connecting WhatsApp:', error);
      toast({
        title: "Erro na conexão",
        description: "Falha ao conectar com WhatsApp Business. Tente novamente.",
        variant: "destructive",
      });
      setConnectionStatus('disconnected');
    } finally {
      setLoading(false);
    }
  };

  const handleAuthSuccess = async (code: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('whatsapp-oauth', {
        body: {
          code,
          user_id: user?.id,
        }
      });
      
      if (error) throw error;
      
      setConnectionStatus('connected');
      setCurrentStep(3);
      
      toast({
        title: "WhatsApp conectado!",
        description: "Sua conta WhatsApp Business foi conectada com sucesso.",
      });
      
    } catch (error) {
      console.error('Error processing auth:', error);
      toast({
        title: "Erro na conexão",
        description: "Falha ao processar conexão. Tente novamente.",
        variant: "destructive",
      });
      setConnectionStatus('disconnected');
    }
  };

  const handleNext = async () => {
    if (currentStep === 3) {
      onComplete();
      return;
    }

    if (currentStep === 2) {
      await connectWhatsApp();
      return;
    }

    setCurrentStep(currentStep + 1);
  };

  const handleSkip = () => {
    toast({
      title: "Setup pulado",
      description: "Você pode configurar o WhatsApp mais tarde nas configurações.",
    });
    onComplete();
  };

  const currentStepData = steps[currentStep - 1];

  return (
    <div className="min-h-screen bg-gradient-background flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <Card className="shadow-elevated">
          <CardHeader className="text-center pb-8">
            <div className="flex justify-center mb-4">
              <div className="bg-secondary/10 p-3 rounded-full">
                <currentStepData.icon className={`w-8 h-8 ${currentStepData.color}`} />
              </div>
            </div>
            <CardTitle className="text-2xl">{currentStepData.title}</CardTitle>
            <CardDescription className="text-lg">
              {currentStepData.description}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Progress Steps */}
            <div className="flex justify-center mb-8">
              <div className="flex items-center space-x-4">
                {steps.map((step, index) => (
                  <div key={step.id} className="flex items-center">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                        step.id <= currentStep
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {step.id < currentStep ? (
                        <CheckCircle className="w-4 h-4" />
                      ) : (
                        step.id
                      )}
                    </div>
                    {index < steps.length - 1 && (
                      <div
                        className={`w-16 h-0.5 mx-2 transition-colors ${
                          step.id < currentStep ? 'bg-primary' : 'bg-muted'
                        }`}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Step Content */}
            {currentStep === 1 && (
              <div className="space-y-6">
                <div className="text-center space-y-4">
                  <h3 className="text-xl font-semibold">
                    Conecte seu WhatsApp Business
                  </h3>
                  <p className="text-muted-foreground">
                    Para começar a receber leads automaticamente, você precisa conectar sua conta do WhatsApp Business API.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="text-center space-y-2 p-4 bg-muted/50 rounded-lg">
                    <MessageSquare className="w-8 h-8 mx-auto text-secondary" />
                    <h4 className="font-medium">Leads Automáticos</h4>
                    <p className="text-sm text-muted-foreground">
                      Receba leads quando clientes enviam mensagens
                    </p>
                  </div>
                  <div className="text-center space-y-2 p-4 bg-muted/50 rounded-lg">
                    <Smartphone className="w-8 h-8 mx-auto text-accent" />
                    <h4 className="font-medium">Conversas Centralizadas</h4>
                    <p className="text-sm text-muted-foreground">
                      Gerencie todas as conversas em um só lugar
                    </p>
                  </div>
                  <div className="text-center space-y-2 p-4 bg-muted/50 rounded-lg">
                    <Settings className="w-8 h-8 mx-auto text-success" />
                    <h4 className="font-medium">Automação</h4>
                    <p className="text-sm text-muted-foreground">
                      Respostas automáticas e agendamento
                    </p>
                  </div>
                </div>
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-6">
                <div className="text-center space-y-4">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-start space-x-3">
                      <Smartphone className="w-5 h-5 text-blue-600 mt-0.5" />
                      <div>
                        <h4 className="font-medium text-blue-800">Conectar WhatsApp Business</h4>
                        <p className="text-sm text-blue-700">
                          Use o sistema seguro da Meta para conectar sua conta WhatsApp Business
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-muted/50 p-8 rounded-lg">
                    <MessageSquare className="mx-auto h-16 w-16 text-primary mb-4" />
                    <h4 className="font-semibold text-lg mb-2">Conectar Conta</h4>
                    <p className="text-sm text-muted-foreground mb-6">
                      Clique no botão abaixo para conectar sua conta do WhatsApp Business usando o sistema seguro da Meta
                    </p>
                    
                    {connectionStatus === 'connected' ? (
                      <div className="flex items-center justify-center space-x-2 text-green-600">
                        <CheckCircle className="h-5 w-5" />
                        <span className="font-medium">WhatsApp conectado com sucesso!</span>
                      </div>
                    ) : (
                      <Button
                        onClick={connectWhatsApp}
                        disabled={loading || connectionStatus === 'connecting'}
                        className="bg-green-600 hover:bg-green-700 text-white"
                        size="lg"
                      >
                        {loading ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Conectando...
                          </>
                        ) : (
                          <>
                            <MessageSquare className="mr-2 h-4 w-4" />
                            Conectar WhatsApp Business
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {currentStep === 3 && (
              <div className="space-y-6">
                <div className="text-center space-y-4">
                  <div className="bg-success/10 p-4 rounded-full w-fit mx-auto">
                    <CheckCircle className="w-12 h-12 text-success" />
                  </div>
                  <h3 className="text-xl font-semibold">
                    Configuração Concluída!
                  </h3>
                  <p className="text-muted-foreground">
                    Seu CRM está pronto para receber leads. Você pode finalizar a configuração do WhatsApp Business API mais tarde.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <span className="font-medium">Pipeline Padrão</span>
                    <Badge variant="secondary">Criado</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <span className="font-medium">Configurações Básicas</span>
                    <Badge variant="secondary">Configurado</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <span className="font-medium">WhatsApp Business</span>
                    <Badge variant="secondary">Conectado</Badge>
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex justify-between pt-6">
              <Button
                variant="outline"
                onClick={handleSkip}
                disabled={loading}
              >
                Pular por Agora
              </Button>
              <Button
                onClick={handleNext}
                disabled={loading || (currentStep === 2 && connectionStatus !== 'connected')}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {currentStep === 3 ? 'Finalizando...' : 'Conectando...'}
                  </>
                ) : (
                  currentStep === 3 ? 'Começar' : currentStep === 2 ? 'Conectar' : 'Próximo'
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};