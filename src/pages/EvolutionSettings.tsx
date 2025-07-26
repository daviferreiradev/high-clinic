import { useState } from "react";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Settings, ArrowLeft, Home, AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { EvolutionConnection } from "@/components/whatsapp/EvolutionConnection";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function EvolutionSettings() {
    const [isConnected, setIsConnected] = useState(false);

    return (
        <div className="min-h-screen bg-gradient-background">
            {/* Header */}
            <div className="bg-card border-b border-border">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center py-4">
                        <div className="flex items-center space-x-4">
                            <Link to="/">
                                <Button variant="ghost" size="sm">
                                    <ArrowLeft className="w-4 h-4 mr-2" />
                                    Voltar
                                </Button>
                            </Link>
                            <div>
                                <h1 className="text-2xl font-bold">
                                    WhatsApp Evolution API
                                </h1>
                                <p className="text-muted-foreground">
                                    Conecte seu WhatsApp usando Evolution API
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center space-x-4">
                            <Link to="/">
                                <Button variant="outline">
                                    <Home className="w-4 h-4 mr-2" />
                                    Dashboard
                                </Button>
                            </Link>
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="space-y-6">
                    {/* Informações sobre configuração backend */}
                    <Alert>
                        <Settings className="w-4 h-4" />
                        <AlertDescription>
                            <strong>Configuração automática:</strong> A
                            Evolution API está configurada para usar
                            localhost:8080. Certifique-se de que sua instância
                            da Evolution API esteja rodando nesse endereço.
                        </AlertDescription>
                    </Alert>

                    {/* Componente principal de conexão */}
                    <EvolutionConnection onConnectionChange={setIsConnected} />

                    {/* Instruções */}

                    {/* Card de sucesso quando conectado */}
                    {isConnected && (
                        <Card>
                            <CardHeader>
                                <CardTitle>
                                    WhatsApp Conectado com Sucesso!
                                </CardTitle>
                                <CardDescription>
                                    Sua instância está configurada e funcionando
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-4">
                                    <div className="bg-success/10 border border-success/20 rounded-lg p-4">
                                        <h4 className="font-medium text-success mb-2">
                                            Próximos passos:
                                        </h4>
                                        <ul className="list-disc list-inside space-y-1 text-sm text-success/80">
                                            <li>
                                                Teste o envio e recebimento de
                                                mensagens
                                            </li>
                                            <li>
                                                Configure automações se
                                                necessário
                                            </li>
                                            <li>
                                                Monitore os logs da aplicação
                                            </li>
                                        </ul>
                                    </div>

                                    <div className="flex gap-4">
                                        <Link
                                            to="/whatsapp-test"
                                            className="flex-1"
                                        >
                                            <Button className="w-full">
                                                Testar WhatsApp
                                            </Button>
                                        </Link>
                                        <Link to="/" className="flex-1">
                                            <Button
                                                variant="outline"
                                                className="w-full"
                                            >
                                                Ir para Dashboard
                                            </Button>
                                        </Link>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </div>
        </div>
    );
}
