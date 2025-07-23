import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, MessageSquare, Smartphone, Settings, Loader2, AlertCircle, ExternalLink, TestTube } from 'lucide-react';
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
  const [connectionType, setConnectionType] = useState<'official' | 'test' | null>(null);
  
  // Formulário de configuração manual
  const [formData, setFormData] = useState({
    access_token: '',
    phone_number_id: '',
    business_account_id: '',
    app_id: '',
    webhook_url: 'https://apmsbgwnnmbdzphrhmgf.supabase.co/functions/v1/whatsapp-webhook'
  });

  const steps = [
    {
      id: 1,
      title: 'Bem-vindo ao Setup',
      description: 'Escolha como conectar seu WhatsApp Business',
      icon: MessageSquare,
      color: 'text-secondary'
    },
    {
      id: 2,
      title: 'Conectar WhatsApp',
      description: connectionType === 'official' ? 'Conectando número oficial' : 'Configuração manual para teste',
      icon: connectionType === 'official' ? Smartphone : TestTube,
      color: connectionType === 'official' ? 'text-accent' : 'text-warning'
    },
    {
      id: 3,
      title: 'Configuração Concluída',
      description: 'Sua conta está configurada e pronta para uso',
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
      const { data, error } = await supabase
        .from('whatsapp_settings')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();
      
      if (error) {
        console.error('Error querying WhatsApp settings:', error);
        return;
      }
      
      if (!data) {
        const { error: insertError } = await supabase
          .from('whatsapp_settings')
          .insert({
            user_id: user.id,
            connection_status: 'disconnected',
            is_connected: false,
            webhook_url: formData.webhook_url
          });
        
        if (insertError) {
          console.error('Error creating initial WhatsApp settings:', insertError);
        }
        return;
      }
      
      // Preencher formulário com dados existentes
      setFormData({
        access_token: data.access_token || '',
        phone_number_id: data.phone_number_id || '',
        business_account_id: data.business_account_id || '',
        app_id: data.app_id || '',
        webhook_url: data.webhook_url || formData.webhook_url
      });
      
      if (data.is_connected) {
        setConnectionStatus('connected');
        setCurrentStep(3);
      }
    } catch (error) {
      console.error('Error checking connection status:', error);
    }
  };

  const saveConfiguration = async () => {
    if (!user) {
      console.error('User not authenticated');
      return;
    }
    
    setLoading(true);
    setConnectionStatus('connecting');
    
    try {
      console.log('Saving configuration for user:', user.id);
      
      const { error } = await supabase
        .from('whatsapp_settings')
        .upsert({
          user_id: user.id,
          access_token: formData.access_token,
          phone_number_id: formData.phone_number_id,
          business_account_id: formData.business_account_id,
          app_id: formData.app_id,
          webhook_url: formData.webhook_url,
          connection_status: 'connected',
          is_connected: true,
          last_sync: new Date().toISOString()
        }, { onConflict: 'user_id' });
      
      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }
      
      console.log('Configuration saved successfully');
      setConnectionStatus('connected');
      setCurrentStep(3);
      
      toast({
        title: "Configuração salva!",
        description: "Sua configuração WhatsApp Business foi salva com sucesso.",
      });
      
    } catch (error) {
      console.error('Error saving configuration:', error);
      toast({
        title: "Erro na configuração",
        description: "Falha ao salvar configuração. Verifique os dados e tente novamente.",
        variant: "destructive",
      });
      setConnectionStatus('disconnected');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const initiateEmbeddedSignup = async () => {
    setLoading(true);
    
    try {
      // Carregar SDK do Facebook
      await loadFacebookSDK();
      
      // Configurar o SDK
      window.FB.init({
        appId: '563089436547671', // App ID do Facebook
        version: 'v18.0',
        xfbml: true
      });
      
      // Iniciar fluxo do Embedded Signup
      window.FB.login((response: any) => {
        console.log('Facebook login response:', response);
        
        if (response.status === 'connected') {
          handleEmbeddedSignupCallback(response.authResponse.code);
        } else {
          toast({
            title: "Erro na conexão",
            description: "Não foi possível conectar com o Facebook. Tente novamente.",
            variant: "destructive",
          });
        }
        setLoading(false);
      }, {
        config_id: '1588250595418862',
        response_type: 'code',
        override_default_response_type: true,
        extras: {
          setup: {},
          featureType: '',
          sessionInfoVersion: '3'
        }
      });
    } catch (error) {
      console.error('Error initiating embedded signup:', error);
      toast({
        title: "Erro na configuração",
        description: "Falha ao iniciar conexão automática. Tente novamente.",
        variant: "destructive",
      });
      setLoading(false);
    }
  };

  const loadFacebookSDK = (): Promise<void> => {
    return new Promise((resolve) => {
      if (window.FB) {
        resolve();
        return;
      }
      
      const script = document.createElement('script');
      script.src = 'https://connect.facebook.net/pt_BR/sdk.js';
      script.async = true;
      script.defer = true;
      script.crossOrigin = 'anonymous';
      script.onload = () => resolve();
      document.head.appendChild(script);
    });
  };

  const handleEmbeddedSignupCallback = async (code: string) => {
    if (!user) return;
    
    setConnectionStatus('connecting');
    
    try {
      const { data, error } = await supabase.functions.invoke('whatsapp-oauth', {
        body: { code, user_id: user.id }
      });
      
      if (error) throw error;
      
      console.log('OAuth callback success:', data);
      
      setConnectionStatus('connected');
      setCurrentStep(3);
      
      toast({
        title: "Conectado com sucesso!",
        description: "Seu número oficial do WhatsApp foi conectado.",
      });
      
    } catch (error) {
      console.error('Error in embedded signup callback:', error);
      toast({
        title: "Erro na configuração",
        description: "Falha ao configurar WhatsApp. Tente novamente.",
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

    if (currentStep === 1) {
      if (!connectionType) return;
      
      if (connectionType === 'official') {
        setCurrentStep(2);
        await initiateEmbeddedSignup();
      } else {
        setCurrentStep(2);
      }
      return;
    }

    if (currentStep === 2 && connectionType === 'test') {
      await saveConfiguration();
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

  const isFormValid = () => {
    return formData.access_token.trim() !== '' && formData.phone_number_id.trim() !== '';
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
              <div className="space-y-8">
                <div className="text-center space-y-4">
                  <h3 className="text-xl font-semibold">
                    Como você quer conectar seu WhatsApp?
                  </h3>
                  <p className="text-muted-foreground">
                    Escolha a opção que melhor se adequa às suas necessidades.
                  </p>
                </div>

                {/* Opção Principal - Número Oficial */}
                <div className="space-y-4">
                  <Card 
                    className={`cursor-pointer transition-all hover:shadow-md border-2 ${
                      connectionType === 'official' 
                        ? 'border-primary bg-primary/5' 
                        : 'border-border hover:border-primary/50'
                    }`}
                    onClick={() => setConnectionType('official')}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-start space-x-4">
                        <div className="bg-primary/10 p-3 rounded-full">
                          <Smartphone className="w-6 h-6 text-primary" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            <h4 className="text-lg font-semibold">Conectar Número Oficial do WhatsApp</h4>
                            <Badge variant="default">Recomendado</Badge>
                          </div>
                          <p className="text-muted-foreground mb-3">
                            Conecte automaticamente seu número oficial do WhatsApp Business através do Facebook. 
                            Processo rápido e seguro com apenas alguns cliques.
                          </p>
                          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                            <ExternalLink className="w-4 h-4" />
                            <span>Autorização via Facebook</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Opção Secundária - Número de Teste */}
                  <Card 
                    className={`cursor-pointer transition-all hover:shadow-md border-2 ${
                      connectionType === 'test' 
                        ? 'border-warning bg-warning/5' 
                        : 'border-border hover:border-warning/50'
                    }`}
                    onClick={() => setConnectionType('test')}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-start space-x-4">
                        <div className="bg-warning/10 p-3 rounded-full">
                          <TestTube className="w-6 h-6 text-warning" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            <h4 className="text-lg font-semibold">Ativar com Número de Teste</h4>
                            <Badge variant="secondary">Desenvolvimento</Badge>
                          </div>
                          <p className="text-muted-foreground mb-3">
                            Configure manualmente usando credenciais de teste do Facebook Developer Dashboard. 
                            Ideal para desenvolvimento e demonstração.
                          </p>
                          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                            <Settings className="w-4 h-4" />
                            <span>Configuração manual</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Benefícios */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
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

            {currentStep === 2 && connectionType === 'official' && (
              <div className="space-y-6">
                <div className="text-center space-y-4">
                  <div className="bg-primary/10 p-4 rounded-full w-fit mx-auto">
                    <Smartphone className="w-12 h-12 text-primary" />
                  </div>
                  <h3 className="text-xl font-semibold">
                    Conectando com o Facebook
                  </h3>
                  <p className="text-muted-foreground">
                    Uma janela do Facebook será aberta para você autorizar a conexão do seu WhatsApp Business.
                  </p>
                </div>

                {connectionStatus === 'connecting' && (
                  <div className="text-center space-y-4">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
                    <p className="text-muted-foreground">
                      Processando autorização...
                    </p>
                  </div>
                )}

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-start space-x-3">
                    <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-blue-800">Instruções</h4>
                      <div className="text-sm text-blue-700 space-y-2 mt-2">
                        <p>1. Clique em "Conectar" para abrir a janela do Facebook</p>
                        <p>2. Faça login com sua conta do Facebook Business</p>
                        <p>3. Selecione a conta do WhatsApp Business que deseja conectar</p>
                        <p>4. Autorize as permissões necessárias</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {currentStep === 2 && connectionType === 'test' && (
              <div className="space-y-6">
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                  <h4 className="font-medium text-amber-800 mb-2">Instruções de Configuração</h4>
                  <div className="text-sm text-amber-700 space-y-2">
                    <p>1. Acesse o <strong>Facebook Developer Dashboard</strong></p>
                    <p>2. Vá para seu app WhatsApp Business</p>
                    <p>3. Copie o <strong>Access Token</strong> e <strong>Phone Number ID</strong></p>
                    <p>4. Configure o webhook: <code className="bg-amber-100 px-1 rounded">{formData.webhook_url}</code></p>
                    <p>5. Use o verify token: <code className="bg-amber-100 px-1 rounded">whatsapp_verify_2025_harmoniza_crm_secure_token</code></p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="access_token">Access Token *</Label>
                    <Input
                      id="access_token"
                      type="password"
                      placeholder="Seu Access Token do WhatsApp Business"
                      value={formData.access_token}
                      onChange={(e) => handleInputChange('access_token', e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone_number_id">Phone Number ID *</Label>
                    <Input
                      id="phone_number_id"
                      placeholder="ID do número de telefone"
                      value={formData.phone_number_id}
                      onChange={(e) => handleInputChange('phone_number_id', e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="business_account_id">Business Account ID</Label>
                    <Input
                      id="business_account_id"
                      placeholder="ID da conta business (opcional)"
                      value={formData.business_account_id}
                      onChange={(e) => handleInputChange('business_account_id', e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="app_id">App ID</Label>
                    <Input
                      id="app_id"
                      placeholder="ID do app no Facebook Developer Dashboard"
                      value={formData.app_id}
                      onChange={(e) => handleInputChange('app_id', e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="webhook_url">Webhook URL</Label>
                    <Textarea
                      id="webhook_url"
                      value={formData.webhook_url}
                      onChange={(e) => handleInputChange('webhook_url', e.target.value)}
                      rows={2}
                      className="resize-none"
                    />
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
                    Seu WhatsApp Business está configurado e pronto para receber mensagens. Cada mensagem recebida será automaticamente convertida em um lead.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <span className="font-medium">Pipeline Padrão</span>
                    <Badge variant="secondary">Criado</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <span className="font-medium">WhatsApp Business</span>
                    <Badge variant="secondary">Configurado</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <span className="font-medium">Webhook</span>
                    <Badge variant="secondary">Ativo</Badge>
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
                disabled={
                  loading || 
                  (currentStep === 1 && !connectionType) ||
                  (currentStep === 2 && connectionType === 'test' && !isFormValid())
                }
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {connectionType === 'official' ? 'Conectando...' : 'Salvando...'}
                  </>
                ) : (
                  currentStep === 3 
                    ? 'Começar' 
                    : currentStep === 2 && connectionType === 'test'
                    ? 'Salvar Configuração'
                    : currentStep === 2 && connectionType === 'official'
                    ? 'Conectar'
                    : connectionType
                    ? 'Próximo'
                    : 'Selecione uma opção'
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};