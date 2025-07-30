import { Settings, Columns } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PipelineColumnsManager } from "./PipelineColumnsManager";

export const SettingsView = () => {
    return (
        <div className="space-y-6 min-w-0 p-6">
            <div className="space-y-2">
                <h1 className="text-3xl font-bold tracking-tight">
                    Configurações
                </h1>
                <p className="text-muted-foreground">
                    Gerencie as configurações do seu sistema.
                </p>
            </div>

            <Tabs defaultValue="pipeline" className="space-y-4">
                <TabsList>
                    <TabsTrigger
                        value="pipeline"
                        className="flex items-center space-x-2"
                    >
                        <Columns className="w-4 h-4" />
                        <span>Pipeline</span>
                    </TabsTrigger>
                    <TabsTrigger
                        value="general"
                        className="flex items-center space-x-2"
                    >
                        <Settings className="w-4 h-4" />
                        <span>Geral</span>
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="pipeline" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center space-x-2">
                                <Columns className="w-5 h-5" />
                                <span>Gerenciar Colunas do Pipeline</span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <PipelineColumnsManager />
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="general" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Configurações Gerais</CardTitle>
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
