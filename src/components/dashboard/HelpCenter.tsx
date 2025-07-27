import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    Users,
    MessageSquare,
    TrendingUp,
    BarChart3,
    Settings,
    HelpCircle,
    Bell,
} from "lucide-react";

export const HelpCenter = () => {
    return (
        <div className="space-y-6 min-w-0">
            <div>
                <h2 className="text-3xl font-bold tracking-tight">
                    Central de Ajuda
                </h2>
                <p className="text-muted-foreground">
                    Encontre respostas para suas dúvidas e aprenda a usar o
                    HighClinic
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 min-w-0">
                <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                    <CardHeader>
                        <CardTitle className="flex items-center">
                            <Users className="w-5 h-5 text-primary mr-2" />
                            Primeiros Passos
                        </CardTitle>
                        <CardDescription>
                            Como começar a usar o HighClinic
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ul className="space-y-2 text-sm">
                            <li>• Conectar WhatsApp Business</li>
                            <li>• Configurar perfil da clínica</li>
                            <li>• Importar contatos existentes</li>
                            <li>• Criar primeiro funil de vendas</li>
                        </ul>
                    </CardContent>
                </Card>

                <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                    <CardHeader>
                        <CardTitle className="flex items-center">
                            <MessageSquare className="w-5 h-5 text-primary mr-2" />
                            WhatsApp
                        </CardTitle>
                        <CardDescription>
                            Integração e automações
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ul className="space-y-2 text-sm">
                            <li>• Configurar webhook</li>
                            <li>• Mensagens automáticas</li>
                            <li>• Templates de mensagens</li>
                            <li>• Chatbot inteligente</li>
                        </ul>
                    </CardContent>
                </Card>

                <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                    <CardHeader>
                        <CardTitle className="flex items-center">
                            <TrendingUp className="w-5 h-5 text-primary mr-2" />
                            Vendas & CRM
                        </CardTitle>
                        <CardDescription>
                            Gestão de leads e negociações
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ul className="space-y-2 text-sm">
                            <li>• Organizar leads por status</li>
                            <li>• Acompanhar negociações</li>
                            <li>• Relatórios de performance</li>
                            <li>• Metas e conversões</li>
                        </ul>
                    </CardContent>
                </Card>

                <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                    <CardHeader>
                        <CardTitle className="flex items-center">
                            <BarChart3 className="w-5 h-5 text-primary mr-2" />
                            Relatórios
                        </CardTitle>
                        <CardDescription>
                            Analytics e métricas importantes
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ul className="space-y-2 text-sm">
                            <li>• Dashboards personalizados</li>
                            <li>• Métricas de conversão</li>
                            <li>• Análise de funil</li>
                            <li>• ROI por campanha</li>
                        </ul>
                    </CardContent>
                </Card>

                <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                    <CardHeader>
                        <CardTitle className="flex items-center">
                            <Settings className="w-5 h-5 text-primary mr-2" />
                            Configurações
                        </CardTitle>
                        <CardDescription>
                            Personalização e ajustes
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ul className="space-y-2 text-sm">
                            <li>• Perfil da empresa</li>
                            <li>• Usuários e permissões</li>
                            <li>• Integrações externas</li>
                            <li>• Backup e segurança</li>
                        </ul>
                    </CardContent>
                </Card>

                <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                    <CardHeader>
                        <CardTitle className="flex items-center">
                            <HelpCircle className="w-5 h-5 text-primary mr-2" />
                            Suporte
                        </CardTitle>
                        <CardDescription>
                            Precisa de ajuda personalizada?
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-3">
                            <Button
                                variant="outline"
                                className="w-full justify-start"
                                size="sm"
                            >
                                <MessageSquare className="w-4 h-4 mr-2" />
                                Chat ao vivo
                            </Button>
                            <Button
                                variant="outline"
                                className="w-full justify-start"
                                size="sm"
                            >
                                <Bell className="w-4 h-4 mr-2" />
                                Abrir ticket
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};
