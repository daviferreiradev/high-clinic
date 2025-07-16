import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, MessageSquare, Smartphone, Settings, AlertCircle } from 'lucide-react';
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
  const [formData, setFormData] = useState({
    phoneNumber: '',
    businessName: '',
    accessToken: '',
    webhookUrl: ''
  });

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
      title: 'Configurar WhatsApp Business',
      description: 'Conecte sua conta do WhatsApp Business API',
      icon: Smartphone,
      color: 'text-accent'
    },
    {
      id: 3,
      title: 'Configurações Finais',
      description: 'Finalizar configurações e webhook',
      icon: Settings,
      color: 'text-success'
    }
  ];

  const handleNext = async () => {
    if (currentStep === 2) {
      setLoading(true);
      try {
        // Save WhatsApp settings
        const { error } = await supabase
          .from('whatsapp_settings')
          .upsert({
            user_id: user?.id,
            webhook_url: formData.webhookUrl || `${window.location.origin}/api/whatsapp/webhook`,
            verify_token: crypto.randomUUID(),
            is_connected: false
          });

        if (error) {
          throw error;
        }

        // Update profile with WhatsApp info
        await supabase
          .from('profiles')
          .update({
            whatsapp_business_id: formData.phoneNumber,
            whatsapp_access_token: formData.accessToken
          })
          .eq('user_id', user?.id);

        toast({
          title: "Configurações salvas!",
          description: "Suas configurações do WhatsApp foram salvas com sucesso.",
        });
      } catch (error) {
        console.error('Error saving WhatsApp settings:', error);
        toast({
          title: "Erro ao salvar configurações",
          description: "Não foi possível salvar as configurações. Tente novamente.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    }

    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    } else {
      onComplete();
    }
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
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                  <div className="flex items-start space-x-3">
                    <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-amber-800">Configuração Necessária</h4>
                      <p className="text-sm text-amber-700">
                        Para usar o WhatsApp Business API, você precisa ter uma conta aprovada no Facebook Business Manager.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="businessName">Nome do Negócio</Label>
                    <Input
                      id="businessName"
                      placeholder="Ex: Clínica Estética Harmoniza"
                      value={formData.businessName}
                      onChange={(e) => setFormData({...formData, businessName: e.target.value})}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phoneNumber">Número do WhatsApp Business</Label>
                    <Input
                      id="phoneNumber"
                      placeholder="Ex: +5511999999999"
                      value={formData.phoneNumber}
                      onChange={(e) => setFormData({...formData, phoneNumber: e.target.value})}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="accessToken">Token de Acesso (Opcional)</Label>
                    <Input
                      id="accessToken"
                      type="password"
                      placeholder="Token do WhatsApp Business API"
                      value={formData.accessToken}
                      onChange={(e) => setFormData({...formData, accessToken: e.target.value})}
                    />
                    <p className="text-sm text-muted-foreground">
                      Você pode configurar isso mais tarde nas configurações
                    </p>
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
                    <Badge variant="outline">Pendente</Badge>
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
                disabled={loading}
              >
                {loading ? 'Salvando...' : currentStep === steps.length ? 'Começar' : 'Próximo'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};