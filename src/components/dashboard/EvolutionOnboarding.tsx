import { useState, useEffect } from "react";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, MessageSquare, Smartphone, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import { EvolutionConnection } from "@/components/whatsapp/EvolutionConnection";

interface WhatsAppOnboardingProps {
    onComplete: () => void;
}

export const WhatsAppOnboarding = ({ onComplete }: WhatsAppOnboardingProps) => {
    const { user } = useAuth();
    const { toast } = useToast();
    const [currentStep, setCurrentStep] = useState(1);
    const [connectionStatus, setConnectionStatus] = useState<
        "disconnected" | "connecting" | "connected"
    >("disconnected");

    const steps = [
        {
            id: 1,
            title: "Bem-vindo ao Setup",
            description: "Configure seu WhatsApp Business",
            icon: MessageSquare,
            color: "text-secondary",
        },
        {
            id: 2,
            title: "Conectar WhatsApp",
            description: "Escaneie o QR Code para conectar",
            icon: Smartphone,
            color: "text-accent",
        },
        {
            id: 3,
            title: "Configuração Concluída",
            description: "Sua conta está configurada e pronta para uso",
            icon: CheckCircle,
            color: "text-success",
        },
    ];

    useEffect(() => {
        checkConnectionStatus();
    }, [user]);

    const checkConnectionStatus = async () => {
        if (!user) return;

        try {
            const { data, error } = await supabase
                .from("whatsapp_settings")
                .select("*")
                .eq("user_id", user.id)
                .maybeSingle();

            if (error && error.code !== "PGRST116") {
                console.error("Error querying WhatsApp settings:", error);
                return;
            }

            if (data?.is_connected) {
                setConnectionStatus("connected");
                setCurrentStep(3);
            }
        } catch (error) {
            console.error("Error checking connection status:", error);
        }
    };

    const handleConnectionChange = (isConnected: boolean) => {
        if (isConnected) {
            setConnectionStatus("connected");
            setCurrentStep(3);
            toast({
                title: "WhatsApp Conectado!",
                description: "Sua conta está pronta para uso.",
            });
        } else {
            setConnectionStatus("disconnected");
            setCurrentStep(currentStep < 3 ? 2 : currentStep);
        }
    };

    const handleNext = () => {
        if (currentStep === 3) {
            onComplete();
            return;
        }

        if (currentStep === 1) {
            setCurrentStep(2);
            return;
        }
    };

    const handleSkip = () => {
        toast({
            title: "Setup pulado",
            description:
                "Você pode configurar o WhatsApp mais tarde nas configurações.",
        });
        onComplete();
    };

    const currentStepData = steps[currentStep - 1];

    return (
        <div className="min-h-screen bg-gradient-background flex items-center justify-center p-4">
            <div className="w-full max-w-4xl">
                <Card className="shadow-elevated">
                    <CardHeader className="text-center pb-8">
                        <div className="flex justify-center mb-4">
                            <div className="bg-secondary/10 p-3 rounded-full">
                                <currentStepData.icon
                                    className={`w-8 h-8 ${currentStepData.color}`}
                                />
                            </div>
                        </div>
                        <CardTitle className="text-2xl">
                            {currentStepData.title}
                        </CardTitle>
                        <CardDescription className="text-lg">
                            {currentStepData.description}
                        </CardDescription>
                    </CardHeader>

                    <CardContent className="space-y-6">
                        {/* Progress Steps */}
                        <div className="flex justify-center mb-8">
                            <div className="flex items-center space-x-4">
                                {steps.map((step, index) => (
                                    <div
                                        key={step.id}
                                        className="flex items-center"
                                    >
                                        <div
                                            className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                                                step.id <= currentStep
                                                    ? "bg-primary text-primary-foreground"
                                                    : "bg-muted text-muted-foreground"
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
                                                    step.id < currentStep
                                                        ? "bg-primary"
                                                        : "bg-muted"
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
                                        Configure seu WhatsApp Business
                                    </h3>
                                    <p className="text-muted-foreground">
                                        Conecte seu WhatsApp de forma segura e
                                        confiável para receber leads
                                        automaticamente.
                                    </p>
                                </div>

                                {/* Benefícios */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
                                    <div className="text-center space-y-2 p-4 bg-muted/50 rounded-lg">
                                        <MessageSquare className="w-8 h-8 mx-auto text-secondary" />
                                        <h4 className="font-medium">
                                            Leads Automáticos
                                        </h4>
                                        <p className="text-sm text-muted-foreground">
                                            Receba leads quando clientes enviam
                                            mensagens
                                        </p>
                                    </div>
                                    <div className="text-center space-y-2 p-4 bg-muted/50 rounded-lg">
                                        <Smartphone className="w-8 h-8 mx-auto text-accent" />
                                        <h4 className="font-medium">
                                            Conversas Centralizadas
                                        </h4>
                                        <p className="text-sm text-muted-foreground">
                                            Gerencie todas as conversas em um só
                                            lugar
                                        </p>
                                    </div>
                                    <div className="text-center space-y-2 p-4 bg-muted/50 rounded-lg">
                                        <CheckCircle className="w-8 h-8 mx-auto text-success" />
                                        <h4 className="font-medium">
                                            Multi-tenant
                                        </h4>
                                        <p className="text-sm text-muted-foreground">
                                            Cada usuário tem sua própria
                                            instância isolada
                                        </p>
                                    </div>
                                </div>

                                <div className="flex gap-4 justify-center">
                                    <Button
                                        onClick={handleSkip}
                                        variant="outline"
                                    >
                                        Pular Setup
                                    </Button>
                                    <Button onClick={handleNext}>
                                        Começar Configuração
                                    </Button>
                                </div>
                            </div>
                        )}

                        {currentStep === 2 && (
                            <div className="space-y-6">
                                <EvolutionConnection
                                    onConnectionChange={handleConnectionChange}
                                />

                                <div className="flex gap-4 justify-center">
                                    <Button
                                        onClick={handleSkip}
                                        variant="outline"
                                    >
                                        Configurar Depois
                                    </Button>
                                </div>
                            </div>
                        )}

                        {currentStep === 3 && (
                            <div className="space-y-6">
                                <div className="text-center space-y-4">
                                    <div className="bg-success/10 p-4 rounded-full w-fit mx-auto">
                                        <CheckCircle className="w-12 h-12 text-success" />
                                    </div>
                                    <h3 className="text-xl font-semibold text-success">
                                        Configuração Concluída!
                                    </h3>
                                    <p className="text-muted-foreground">
                                        Seu WhatsApp está conectado e pronto
                                        para receber mensagens.
                                    </p>
                                </div>

                                <div className="bg-muted/50 p-4 rounded-lg text-center">
                                    <h4 className="font-medium mb-2">
                                        Próximos passos:
                                    </h4>
                                    <ul className="text-sm text-muted-foreground space-y-1">
                                        <li>
                                            • As mensagens recebidas aparecerão
                                            automaticamente como leads
                                        </li>
                                        <li>
                                            • Você pode responder diretamente
                                            pelo sistema
                                        </li>
                                        <li>
                                            • Configure automações para melhorar
                                            o atendimento
                                        </li>
                                    </ul>
                                </div>

                                <div className="flex justify-center">
                                    <Button onClick={handleNext} size="lg">
                                        Ir para Dashboard
                                    </Button>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};
