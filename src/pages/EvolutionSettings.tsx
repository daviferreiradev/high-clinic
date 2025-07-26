import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Settings, ArrowLeft, Home } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EvolutionApiConfig } from '@/components/whatsapp/EvolutionApiConfig';
import { EvolutionConnection } from '@/components/whatsapp/EvolutionConnection';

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
                <h1 className="text-2xl font-bold">Configurações Evolution API</h1>
                <p className="text-muted-foreground">
                  Configure e gerencie sua instância da Evolution API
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
        <Tabs defaultValue="config" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="config">Configuração da API</TabsTrigger>
            <TabsTrigger value="connection">Conexão WhatsApp</TabsTrigger>
          </TabsList>

          <TabsContent value="config" className="space-y-6">
            <EvolutionApiConfig />
            
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="w-5 h-5" />
                  Instruções de Configuração
                </CardTitle>
                <CardDescription>
                  Como configurar sua Evolution API
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-muted/50 p-4 rounded-lg">
                  <h4 className="font-medium mb-2">Passos para configurar:</h4>
                  <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
                    <li>Instale ou acesse sua instância da Evolution API v2</li>
                    <li>Obtenha a URL da API e a chave global de acesso</li>
                    <li>Configure a URL e a chave nos campos acima</li>
                    <li>Salve a configuração para testar a conexão</li>
                    <li>Vá para a aba "Conexão WhatsApp" para conectar seu número</li>
                  </ol>
                </div>
                
                <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                  <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">
                    Evolution API v2 - Funcionalidades:
                  </h4>
                  <ul className="list-disc list-inside space-y-1 text-sm text-blue-800 dark:text-blue-200">
                    <li>Multi-tenant: Cada usuário tem sua própria instância isolada</li>
                    <li>QR Code automático para conexão do WhatsApp</li>
                    <li>Webhook configurado automaticamente</li>
                    <li>Recebimento de mensagens em tempo real</li>
                    <li>Criação automática de leads a partir das mensagens</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="connection" className="space-y-6">
            <EvolutionConnection onConnectionChange={setIsConnected} />
            
            {isConnected && (
              <Card>
                <CardHeader>
                  <CardTitle>WhatsApp Conectado com Sucesso!</CardTitle>
                  <CardDescription>
                    Sua instância está configurada e funcionando
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="bg-success/10 border border-success/20 rounded-lg p-4">
                      <h4 className="font-medium text-success mb-2">Próximos passos:</h4>
                      <ul className="list-disc list-inside space-y-1 text-sm text-success/80">
                        <li>Teste o envio e recebimento de mensagens</li>
                        <li>Configure automações se necessário</li>
                        <li>Monitore os logs da aplicação</li>
                      </ul>
                    </div>
                    
                    <div className="flex gap-4">
                      <Link to="/whatsapp-test" className="flex-1">
                        <Button className="w-full">
                          Testar WhatsApp
                        </Button>
                      </Link>
                      <Link to="/" className="flex-1">
                        <Button variant="outline" className="w-full">
                          Ir para Dashboard
                        </Button>
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}