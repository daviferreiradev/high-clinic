import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Plus, Edit2, Trash2, MoreVertical, Briefcase } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Plus, Edit2, Trash2, MoreVertical, Briefcase } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import { Service } from "@/types/database.types";

export const ServicesManager = () => {
    const { user } = useAuth();
    const { toast } = useToast();
    const [services, setServices] = useState<Service[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isNewServiceOpen, setIsNewServiceOpen] = useState(false);
    const [isEditServiceOpen, setIsEditServiceOpen] = useState(false);
    const [editingService, setEditingService] = useState<Service | null>(null);
    const [newServiceName, setNewServiceName] = useState("");

    const fetchServices = useCallback(async () => {
        if (!user) return;

        setIsLoading(true);
        try {
            const response = await fetch(
                `${supabase.supabaseUrl}/rest/v1/services?user_id=eq.${user.id}&select=*&order=name.asc`,
                {
                    headers: {
                        apikey: supabase.supabaseKey,
                        Authorization: `Bearer ${
                            (
                                await supabase.auth.getSession()
                            ).data.session?.access_token
                        }`,
                        "Content-Type": "application/json",
                    },
                }
            );

            if (response.ok) {
                const servicesData = await response.json();
                setServices(servicesData);
            } else {
                throw new Error("Failed to fetch services");
            }
        } catch (error) {
            console.error("Error fetching services:", error);
            toast({
                title: "Erro",
                description: "Erro ao carregar serviços.",
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    }, [user, toast]);

    useEffect(() => {
        if (user) {
            fetchServices();
        }
    }, [user, fetchServices]);

    const handleCreateService = async () => {
        if (!user || !newServiceName.trim()) return;

        try {
            const response = await fetch(
                `${supabase.supabaseUrl}/rest/v1/services`,
                {
                    method: "POST",
                    headers: {
                        apikey: supabase.supabaseKey,
                        Authorization: `Bearer ${
                            (
                                await supabase.auth.getSession()
                            ).data.session?.access_token
                        }`,
                        "Content-Type": "application/json",
                        Prefer: "return=representation",
                    },
                    body: JSON.stringify({
                        name: newServiceName.trim(),
                        user_id: user.id,
                    }),
                }
            );

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(
                    errorData.message || "Failed to create service"
                );
            }

            const newService = await response.json();
            setServices((prev) =>
                [...prev, newService[0]].sort((a, b) =>
                    a.name.localeCompare(b.name)
                )
            );
            setNewServiceName("");
            setIsNewServiceOpen(false);

            toast({
                title: "Sucesso",
                description: "Serviço criado com sucesso!",
            });
        } catch (error: unknown) {
            console.error("Error creating service:", error);
            const errorMessage =
                error instanceof Error ? error.message : "Erro desconhecido";

            if (
                errorMessage.includes("duplicate") ||
                errorMessage.includes("unique")
            ) {
                toast({
                    title: "Erro",
                    description: "Já existe um serviço com este nome.",
                    variant: "destructive",
                });
            } else {
                toast({
                    title: "Erro",
                    description: "Erro ao criar serviço.",
                    variant: "destructive",
                });
            }
        }
    };

    const handleEditService = (service: Service) => {
        setEditingService(service);
        setIsEditServiceOpen(true);
    };

    const handleUpdateService = async () => {
        if (!editingService || !editingService.name.trim()) return;

        try {
            const response = await fetch(
                `${supabase.supabaseUrl}/rest/v1/services?id=eq.${editingService.id}`,
                {
                    method: "PATCH",
                    headers: {
                        apikey: supabase.supabaseKey,
                        Authorization: `Bearer ${
                            (
                                await supabase.auth.getSession()
                            ).data.session?.access_token
                        }`,
                        "Content-Type": "application/json",
                        Prefer: "return=representation",
                    },
                    body: JSON.stringify({
                        name: editingService.name.trim(),
                    }),
                }
            );

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(
                    errorData.message || "Failed to update service"
                );
            }

            const updatedService = await response.json();
            setServices((prev) =>
                prev
                    .map((service) =>
                        service.id === editingService.id
                            ? updatedService[0]
                            : service
                    )
                    .sort((a, b) => a.name.localeCompare(b.name))
            );
            setIsEditServiceOpen(false);
            setEditingService(null);

            toast({
                title: "Sucesso",
                description: "Serviço atualizado com sucesso!",
            });
        } catch (error: unknown) {
            console.error("Error updating service:", error);
            const errorMessage =
                error instanceof Error ? error.message : "Erro desconhecido";

            if (
                errorMessage.includes("duplicate") ||
                errorMessage.includes("unique")
            ) {
                toast({
                    title: "Erro",
                    description: "Já existe um serviço com este nome.",
                    variant: "destructive",
                });
            } else {
                toast({
                    title: "Erro",
                    description: "Erro ao atualizar serviço.",
                    variant: "destructive",
                });
            }
        }
    };

    const handleDeleteService = async (serviceId: string) => {
        if (!window.confirm("Tem certeza que deseja excluir este serviço?")) {
            return;
        }

        try {
            const response = await fetch(
                `${supabase.supabaseUrl}/rest/v1/services?id=eq.${serviceId}`,
                {
                    method: "DELETE",
                    headers: {
                        apikey: supabase.supabaseKey,
                        Authorization: `Bearer ${
                            (
                                await supabase.auth.getSession()
                            ).data.session?.access_token
                        }`,
                        "Content-Type": "application/json",
                    },
                }
            );

            if (!response.ok) {
                throw new Error("Failed to delete service");
            }

            setServices((prev) =>
                prev.filter((service) => service.id !== serviceId)
            );

            toast({
                title: "Sucesso",
                description: "Serviço excluído com sucesso!",
            });
        } catch (error) {
            console.error("Error deleting service:", error);
            toast({
                title: "Erro",
                description: "Erro ao excluir serviço.",
                variant: "destructive",
            });
        }
    };

    if (isLoading) {
        return (
            <div className="h-full flex items-center justify-center">
                <p className="text-muted-foreground">Carregando serviços...</p>
            </div>
        );
    }

    return (
        <div className="h-full flex flex-col">
            {/* Header */}
            <div className="p-6 border-b border-border">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold">Serviços</h1>
                        <p className="text-muted-foreground">
                            Gerencie os serviços oferecidos pela sua clínica
                        </p>
                    </div>
                    <Dialog
                        open={isNewServiceOpen}
                        onOpenChange={setIsNewServiceOpen}
                    >
                        <DialogTrigger asChild>
                            <Button>
                                <Plus className="w-4 h-4 mr-2" />
                                Novo Serviço
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[425px]">
                            <DialogHeader>
                                <DialogTitle>Criar Novo Serviço</DialogTitle>
                            </DialogHeader>
                            <div className="grid gap-4 py-4">
                                <div className="grid gap-2">
                                    <Label htmlFor="service-name">
                                        Nome do Serviço
                                    </Label>
                                    <Input
                                        id="service-name"
                                        value={newServiceName}
                                        onChange={(e) =>
                                            setNewServiceName(e.target.value)
                                        }
                                        placeholder="Ex: Botox facial"
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter") {
                                                handleCreateService();
                                            }
                                        }}
                                    />
                                </div>
                            </div>
                            <div className="flex justify-end space-x-2">
                                <Button
                                    variant="outline"
                                    onClick={() => setIsNewServiceOpen(false)}
                                >
                                    Cancelar
                                </Button>
                                <Button
                                    onClick={handleCreateService}
                                    disabled={!newServiceName.trim()}
                                >
                                    Criar Serviço
                                </Button>
                            </div>
                        </DialogContent>
                    </Dialog>
                </div>
            </div>

            {/* Content */}
            <div className="flex-1 p-6">
                {services.length === 0 ? (
                    <Card className="h-full flex items-center justify-center">
                        <CardContent className="text-center py-12">
                            <Briefcase className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                            <h3 className="text-lg font-semibold mb-2">
                                Nenhum serviço cadastrado
                            </h3>
                            <p className="text-muted-foreground mb-4">
                                Comece criando o primeiro serviço da sua clínica
                            </p>
                            <Button onClick={() => setIsNewServiceOpen(true)}>
                                <Plus className="w-4 h-4 mr-2" />
                                Criar Primeiro Serviço
                            </Button>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {services.map((service) => (
                            <Card key={service.id}>
                                <CardHeader className="pb-3">
                                    <div className="flex items-start justify-between">
                                        <div className="flex items-center space-x-2">
                                            <Briefcase className="w-5 h-5 text-primary" />
                                            <CardTitle className="text-base">
                                                {service.name}
                                            </CardTitle>
                                        </div>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-8 w-8 p-0"
                                                >
                                                    <MoreVertical className="w-4 h-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem
                                                    onClick={() =>
                                                        handleEditService(
                                                            service
                                                        )
                                                    }
                                                    className="cursor-pointer"
                                                >
                                                    <Edit2 className="w-4 h-4 mr-2" />
                                                    Editar
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                    onClick={() =>
                                                        handleDeleteService(
                                                            service.id
                                                        )
                                                    }
                                                    className="text-red-600 cursor-pointer"
                                                >
                                                    <Trash2 className="w-4 h-4 mr-2" />
                                                    Excluir
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>
                                </CardHeader>
                            </Card>
                        ))}
                    </div>
                )}
            </div>

            {/* Edit Service Dialog */}
            <Dialog
                open={isEditServiceOpen}
                onOpenChange={setIsEditServiceOpen}
            >
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Editar Serviço</DialogTitle>
                    </DialogHeader>
                    {editingService && (
                        <div className="grid gap-4 py-4">
                            <div className="grid gap-2">
                                <Label htmlFor="edit-service-name">
                                    Nome do Serviço
                                </Label>
                                <Input
                                    id="edit-service-name"
                                    value={editingService.name}
                                    onChange={(e) =>
                                        setEditingService({
                                            ...editingService,
                                            name: e.target.value,
                                        })
                                    }
                                    placeholder="Ex: Botox facial"
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                            handleUpdateService();
                                        }
                                    }}
                                />
                            </div>
                        </div>
                    )}
                    <div className="flex justify-end space-x-2">
                        <Button
                            variant="outline"
                            onClick={() => setIsEditServiceOpen(false)}
                        >
                            Cancelar
                        </Button>
                        <Button
                            onClick={handleUpdateService}
                            disabled={!editingService?.name.trim()}
                        >
                            Salvar Alterações
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
};
