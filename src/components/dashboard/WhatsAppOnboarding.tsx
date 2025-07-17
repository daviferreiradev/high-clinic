import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, MessageSquare, Smartphone, Settings, Loader2, AlertCircle } from 'lucide-react';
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
      description: 'Vamos configurar sua conta do WhatsApp Business',
      icon: MessageSquare,
      color: 'text-secondary'
    },
    {
      id: 2,
      title: 'Configuração Manual',
      description: 'Configure sua conta usando as informações do Facebook Developer Dashboard',
      icon: Smartphone,
      color: 'text-accent'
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

  const handleNext = async () => {
    if (currentStep === 3) {
      onComplete();
      return;
    }

    if (currentStep === 2) {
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
              <div className="space-y-6">
                <div className="text-center space-y-4">
                  <h3 className="text-xl font-semibold">
                    Configure seu WhatsApp Business
                  </h3>
                  <p className="text-muted-foreground">
                    Para começar a receber leads automaticamente, você precisa configurar sua conta do WhatsApp Business API.
                  </p>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-start space-x-3">
                    <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-blue-800">Modo Desenvolvimento</h4>
                      <p className="text-sm text-blue-700">
                        Esta é uma configuração manual para desenvolvimento. Você precisará ter acesso ao Facebook Developer Dashboard.
                      </p>
                    </div>
                  </div>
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
                disabled={loading || (currentStep === 2 && !isFormValid())}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  currentStep === 3 ? 'Começar' : currentStep === 2 ? 'Salvar Configuração' : 'Próximo'
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};