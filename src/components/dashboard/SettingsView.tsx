import { Settings, Smartphone, Calendar } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { WhatsAppConnection } from "@/components/whatsapp/WhatsAppConnection";
// Google Calendar import - COMMENTED OUT
// import { GoogleCalendarConnection } from "@/components/google/GoogleCalendarConnection";
import { useState } from "react";

export const SettingsView = () => {
    const [isWhatsAppConnected, setIsWhatsAppConnected] = useState(false);
    // Google Calendar state - COMMENTED OUT
    // const [isGoogleCalendarConnected, setIsGoogleCalendarConnected] =
    //     useState(false);

    return (
        <div className="space-y-6 min-w-0 p-8">
            <div className="space-y-1">
                <h1 className="text-2xl font-semibold tracking-tight">
                    Configurações
                </h1>
                <p className="text-muted-foreground">
                    Gerencie as configurações do seu sistema
                </p>
            </div>

            <Tabs defaultValue="whatsapp" className="space-y-4">
                <TabsList>
                    <TabsTrigger
                        value="whatsapp"
                        className="flex items-center space-x-2"
                    >
                        <Smartphone className="w-4 h-4" />
                        <span>WhatsApp</span>
                    </TabsTrigger>
                    {/* Google Calendar Tab - COMMENTED OUT */}
                    {/* <TabsTrigger
                        value="calendar"
                        className="flex items-center space-x-2"
                    >
                        <Calendar className="w-4 h-4" />
                        <span>Google Calendar</span>
                    </TabsTrigger> */}
                    <TabsTrigger
                        value="general"
                        className="flex items-center space-x-2"
                    >
                        <Settings className="w-4 h-4" />
                        <span>Geral</span>
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="whatsapp" className="space-y-4">
                    <div className="space-y-4">
                        <WhatsAppConnection
                            onConnectionChange={setIsWhatsAppConnected}
                        />

                        {isWhatsAppConnected && (
                            <div className="mt-6 bg-success/10 border border-success/20 rounded-lg p-4">
                                <h4 className="font-medium text-success mb-2">
                                    WhatsApp Conectado com Sucesso!
                                </h4>
                                <p className="text-sm text-success/80">
                                    Sua instância está configurada e
                                    funcionando. Você pode agora usar o chat
                                    para conversar com seus clientes.
                                </p>
                            </div>
                        )}
                    </div>
                </TabsContent>

                {/* Google Calendar Tab Content - COMMENTED OUT */}
                {/* <TabsContent value="calendar" className="space-y-4">
                    <div className="space-y-4">
                        <GoogleCalendarConnection
                            onConnectionChange={setIsGoogleCalendarConnected}
                        />

                        {isGoogleCalendarConnected && (
                            <div className="mt-6 bg-success/10 border border-success/20 rounded-lg p-4">
                                <h4 className="font-medium text-success mb-2">
                                    Google Calendar Conectado com Sucesso!
                                </h4>
                                <p className="text-sm text-success/80">
                                    Agora você pode criar eventos
                                    automaticamente quando agendar novos
                                    negócios com data e horário.
                                </p>
                            </div>
                        )}
                    </div>
                </TabsContent> */}

                <TabsContent value="general" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg mb-1">
                                Configurações Gerais
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-center py-8 text-muted-foreground">
                                <Settings className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                <p>
                                    Configurações gerais serão implementadas em
                                    breve.
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
};
