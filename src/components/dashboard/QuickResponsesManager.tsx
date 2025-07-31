import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";

export const QuickResponsesManager = () => {
    return (
        <div className="space-y-6 min-w-0 p-8">
            <div>
                <h2 className="text-2xl font-semibold tracking-tight mb-1">
                    Respostas Rápidas
                </h2>
                <p className="text-muted-foreground">
                    Crie e gerencie templates de mensagens para agilizar o
                    atendimento
                </p>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center space-x-2">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                            placeholder="Buscar respostas..."
                            className="pl-10 w-64"
                        />
                    </div>
                    <Button variant="outline" size="sm">
                        <Filter className="w-4 h-4 mr-2" />
                        Categorias
                    </Button>
                </div>
                <Button variant="default" size="sm">
                    <Plus className="w-4 h-4 mr-2" />
                    Nova Resposta
                </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center justify-between">
                            <span className="text-base">Boas-vindas</span>
                            <Badge variant="outline">Saudação</Badge>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-muted-foreground mb-3">
                            Olá! 👋 Seja bem-vindo(a) à nossa clínica. Como
                            posso ajudá-lo(a) hoje?
                        </p>
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">
                                Usado 24 vezes
                            </span>
                            <div className="flex space-x-1">
                                <Button variant="ghost" size="sm">
                                    Editar
                                </Button>
                                <Button variant="ghost" size="sm">
                                    Usar
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center justify-between">
                            <span className="text-base">Agendamento</span>
                            <Badge variant="outline">Consulta</Badge>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-muted-foreground mb-3">
                            Para agendar uma consulta, preciso de algumas
                            informações...
                        </p>
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">
                                Usado 18 vezes
                            </span>
                            <div className="flex space-x-1">
                                <Button variant="ghost" size="sm">
                                    Editar
                                </Button>
                                <Button variant="ghost" size="sm">
                                    Usar
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center justify-between">
                            <span className="text-base">Preços</span>
                            <Badge variant="outline">Informação</Badge>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-muted-foreground mb-3">
                            Nossos procedimentos têm preços que variam
                            conforme...
                        </p>
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">
                                Usado 31 vezes
                            </span>
                            <div className="flex space-x-1">
                                <Button variant="ghost" size="sm">
                                    Editar
                                </Button>
                                <Button variant="ghost" size="sm">
                                    Usar
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center justify-between">
                            <span className="text-base">
                                Horário de Funcionamento
                            </span>
                            <Badge variant="outline">Informação</Badge>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-muted-foreground mb-3">
                            Funcionamos de segunda a sexta das 8h às 18h...
                        </p>
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">
                                Usado 15 vezes
                            </span>
                            <div className="flex space-x-1">
                                <Button variant="ghost" size="sm">
                                    Editar
                                </Button>
                                <Button variant="ghost" size="sm">
                                    Usar
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};
