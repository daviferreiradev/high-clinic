import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, Tags } from "lucide-react";
import { Input } from "@/components/ui/input";

export const TagsManager = () => {
    return (
        <div className="space-y-6 min-w-0">
            <div>
                <h2 className="text-3xl font-bold tracking-tight">
                    Gerenciar Tags
                </h2>
                <p className="text-muted-foreground">
                    Organize seus contatos e conversas com tags personalizadas
                </p>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center space-x-2">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                            placeholder="Buscar tags..."
                            className="pl-10 w-64"
                        />
                    </div>
                </div>
                <Button variant="default" size="sm">
                    <Plus className="w-4 h-4 mr-2" />
                    Nova Tag
                </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="flex items-center justify-between">
                            <div className="flex items-center">
                                <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
                                <span>Lead Quente</span>
                            </div>
                            <Badge variant="secondary">12</Badge>
                        </CardTitle>
                    </CardHeader>
                </Card>
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="flex items-center justify-between">
                            <div className="flex items-center">
                                <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                                <span>Cliente</span>
                            </div>
                            <Badge variant="secondary">8</Badge>
                        </CardTitle>
                    </CardHeader>
                </Card>
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="flex items-center justify-between">
                            <div className="flex items-center">
                                <div className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></div>
                                <span>Follow-up</span>
                            </div>
                            <Badge variant="secondary">5</Badge>
                        </CardTitle>
                    </CardHeader>
                </Card>
            </div>

            <div className="text-center py-8">
                <Tags className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground text-sm">
                    Sistema completo de tags será implementado em breve.
                </p>
            </div>
        </div>
    );
};
