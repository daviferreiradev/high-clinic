import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sparkles, Lock, Zap, MessageSquare, Brain, Crown } from "lucide-react";

export const AIView = () => {
    return (
        <div className="p-8 space-y-6">
            {/* Header */}
            <div className="space-y-1">
                <h1 className="text-2xl font-semibold text-foreground">
                    Chatbot Inteligente
                </h1>
                <p className="text-muted-foreground">
                    Configure seu assistente virtual para atender seus pacientes
                    automaticamente
                </p>
            </div>

            {/* Status Card - Não Disponível */}
            <Card className="border-dashed border-2 border-orange-200 bg-orange-50/50">
                <CardHeader className="text-center pb-4">
                    <div className="mx-auto w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mb-4">
                        <Sparkles className="w-8 h-8 text-orange-600" />
                    </div>
                    <CardTitle className="text-xl text-orange-800 flex items-center justify-center gap-2">
                        <Lock className="w-5 h-5" />
                        Em breve
                    </CardTitle>
                    <CardDescription className="text-orange-700">
                        O Chatbot Inteligente será lançado em breve para todos
                        os usuários
                    </CardDescription>
                </CardHeader>
                <CardContent className="text-center space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 bg-white rounded-lg border border-orange-200">
                            <MessageSquare className="w-6 h-6 text-orange-600 mx-auto mb-2" />
                            <h3 className="font-semibold text-orange-800 mb-1">
                                Respostas Automáticas
                            </h3>
                            <p className="text-sm text-orange-700">
                                Responda perguntas frequentes automaticamente
                            </p>
                        </div>
                        <div className="p-4 bg-white rounded-lg border border-orange-200">
                            <Brain className="w-6 h-6 text-orange-600 mx-auto mb-2" />
                            <h3 className="font-semibold text-orange-800 mb-1">
                                IA Personalizada
                            </h3>
                            <p className="text-sm text-orange-700">
                                Treine o bot com informações da sua clínica
                            </p>
                        </div>
                        <div className="p-4 bg-white rounded-lg border border-orange-200">
                            <Zap className="w-6 h-6 text-orange-600 mx-auto mb-2" />
                            <h3 className="font-semibold text-orange-800 mb-1">
                                Atendimento 24/7
                            </h3>
                            <p className="text-sm text-orange-700">
                                Atenda seus pacientes a qualquer hora
                            </p>
                        </div>
                        <div className="p-4 bg-white rounded-lg border border-orange-200">
                            <Crown className="w-6 h-6 text-orange-600 mx-auto mb-2" />
                            <h3 className="font-semibold text-orange-800 mb-1">
                                Análise Avançada
                            </h3>
                            <p className="text-sm text-orange-700">
                                Relatórios detalhados de interações
                            </p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <Badge
                            variant="outline"
                            className="text-orange-700 border-orange-300 bg-orange-50"
                        >
                            Funcionalidade em desenvolvimento
                        </Badge>

                        <div className="space-y-2">
                            <Button
                                size="lg"
                                className="w-full bg-orange-600 hover:bg-orange-700 text-white"
                                disabled
                            >
                                <Sparkles className="w-4 h-4 mr-2" />
                                Aguarde o Lançamento
                            </Button>
                            <p className="text-xs text-orange-600">
                                Em breve disponível para todos os usuários
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Preview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="opacity-50">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm flex items-center gap-2">
                            <MessageSquare className="w-4 h-4" />
                            Configurações do Bot
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-xs text-muted-foreground">
                            Personalize as respostas e comportamento do seu
                            chatbot
                        </p>
                    </CardContent>
                </Card>

                <Card className="opacity-50">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm flex items-center gap-2">
                            <Brain className="w-4 h-4" />
                            Base de Conhecimento
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-xs text-muted-foreground">
                            Adicione informações sobre sua clínica e serviços
                        </p>
                    </CardContent>
                </Card>

                <Card className="opacity-50">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm flex items-center gap-2">
                            <Zap className="w-4 h-4" />
                            Automações
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-xs text-muted-foreground">
                            Configure fluxos automáticos de atendimento
                        </p>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};
