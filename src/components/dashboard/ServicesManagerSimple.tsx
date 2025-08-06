import { useState, useEffect, useCallback } from "react";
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
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Plus, Edit2, Trash2, MoreVertical, Briefcase } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/components/auth/AuthProvider";
import { supabase } from "@/integrations/supabase/client";
import { Database } from "@/types/database.types";

type Service = Database["public"]["Tables"]["services"]["Row"];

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
            const { data, error } = await supabase
                .from("services")
                .select("*")
                .eq("user_id", user.id)
                .order("name", { ascending: true });

            if (error) throw error;
            setServices(data || []);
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
            const { data, error } = await supabase
                .from("services")
                .insert([
                    {
                        name: newServiceName.trim(),
                        user_id: user.id,
                    },
                ])
                .select()
                .single();

            if (error) throw error;

            setServices((prev) =>
                [...prev, data].sort((a, b) => a.name.localeCompare(b.name))
            );
            setNewServiceName("");
            setIsNewServiceOpen(false);

            toast({
                title: "Sucesso",
                description: "Serviço criado com sucesso!",
            });
        } catch (error: unknown) {
            console.error("Error creating service:", error);
            toast({
                title: "Erro",
                description: "Erro ao criar serviço.",
                variant: "destructive",
            });
        }
    };

    const handleEditService = (service: Service) => {
        setEditingService(service);
        setIsEditServiceOpen(true);
    };

    const handleUpdateService = async () => {
        if (!editingService || !editingService.name.trim()) return;

        try {
            const { data, error } = await supabase
                .from("services")
                .update({
                    name: editingService.name.trim(),
                })
                .eq("id", editingService.id)
                .eq("user_id", editingService.user_id)
                .select()
                .single();

            if (error) throw error;

            setServices((prev) =>
                prev
                    .map((service) =>
                        service.id === editingService.id ? data : service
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
            toast({
                title: "Erro",
                description: "Erro ao atualizar serviço.",
                variant: "destructive",
            });
        }
    };

    const handleDeleteService = async (serviceId: string) => {
        if (!window.confirm("Tem certeza que deseja excluir este serviço?")) {
            return;
        }

        try {
            const { error } = await supabase
                .from("services")
                .delete()
                .eq("id", serviceId)
                .eq("user_id", user?.id);

            if (error) throw error;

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
            <div className="p-8 border-b border-border">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold mb-1">
                            Serviços
                        </h1>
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
                    <div className="h-full flex items-center justify-center">
                        <div className="text-center py-12">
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
                        </div>
                    </div>
                ) : (
                    <div className="bg-white rounded-lg border border-border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-12"></TableHead>
                                    <TableHead>Nome do Serviço</TableHead>
                                    <TableHead className="text-right">
                                        Criado em
                                    </TableHead>
                                    <TableHead className="w-12"></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {services.map((service) => (
                                    <TableRow key={service.id}>
                                        <TableCell>
                                            <Briefcase className="w-5 h-5 text-primary" />
                                        </TableCell>
                                        <TableCell className="font-medium">
                                            {service.name}
                                        </TableCell>
                                        <TableCell className="text-right text-muted-foreground">
                                            {new Date(
                                                service.created_at
                                            ).toLocaleDateString("pt-BR")}
                                        </TableCell>
                                        <TableCell>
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
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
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
