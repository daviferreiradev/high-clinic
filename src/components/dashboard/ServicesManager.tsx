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
import {
    Plus,
    Edit2,
    Trash2,
    MoreVertical,
    Briefcase,
    Search,
    ArrowUpDown,
    ArrowUp,
    ArrowDown,
} from "lucide-react";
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
    const [newServicePrice, setNewServicePrice] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [sortBy, setSortBy] = useState<"name" | "price">("name");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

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
                        price: parseFloat(newServicePrice) || 0,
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
            setNewServicePrice("");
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
        if (!editingService?.name?.trim()) return;

        try {
            const { data, error } = await supabase
                .from("services")
                .update({
                    name: editingService.name.trim(),
                    price: editingService.price || 0,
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

    // Função para filtrar e ordenar serviços
    const getFilteredAndSortedServices = () => {
        const filtered = services.filter((service) =>
            service.name.toLowerCase().includes(searchTerm.toLowerCase())
        );

        return filtered.sort((a, b) => {
            if (sortBy === "name") {
                const comparison = a.name.localeCompare(b.name);
                return sortOrder === "asc" ? comparison : -comparison;
            } else {
                const aPrice = a.price || 0;
                const bPrice = b.price || 0;
                const comparison = aPrice - bPrice;
                return sortOrder === "asc" ? comparison : -comparison;
            }
        });
    };

    const handleSort = (field: "name" | "price") => {
        if (sortBy === field) {
            setSortOrder(sortOrder === "asc" ? "desc" : "asc");
        } else {
            setSortBy(field);
            setSortOrder("asc");
        }
    };

    if (isLoading) {
        return (
            <div className="h-full flex items-center justify-center">
                <p className="text-muted-foreground">Carregando serviços...</p>
            </div>
        );
    }

    const filteredServices = getFilteredAndSortedServices();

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
                    <div className="flex items-center space-x-4">
                        {/* Barra de busca */}
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                            <Input
                                placeholder="Buscar serviços..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10 w-64"
                            />
                        </div>

                        {/* Controles de ordenação */}
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" size="sm">
                                    <ArrowUpDown className="w-4 h-4 mr-2" />
                                    Ordenar
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                    onClick={() => handleSort("name")}
                                    className="cursor-pointer"
                                >
                                    <div className="flex items-center justify-between w-full">
                                        <span>Nome</span>
                                        {sortBy === "name" &&
                                            (sortOrder === "asc" ? (
                                                <ArrowUp className="w-4 h-4" />
                                            ) : (
                                                <ArrowDown className="w-4 h-4" />
                                            ))}
                                    </div>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onClick={() => handleSort("price")}
                                    className="cursor-pointer"
                                >
                                    <div className="flex items-center justify-between w-full">
                                        <span>Preço</span>
                                        {sortBy === "price" &&
                                            (sortOrder === "asc" ? (
                                                <ArrowUp className="w-4 h-4" />
                                            ) : (
                                                <ArrowDown className="w-4 h-4" />
                                            ))}
                                    </div>
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>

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
                                    <DialogTitle>
                                        Criar Novo Serviço
                                    </DialogTitle>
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
                                                setNewServiceName(
                                                    e.target.value
                                                )
                                            }
                                            placeholder="Ex: Botox facial"
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="service-price">
                                            Preço (R$)
                                        </Label>
                                        <Input
                                            id="service-price"
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            value={newServicePrice}
                                            onChange={(e) =>
                                                setNewServicePrice(
                                                    e.target.value
                                                )
                                            }
                                            placeholder="0.00"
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
                                        onClick={() =>
                                            setIsNewServiceOpen(false)
                                        }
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
            </div>

            {/* Content */}
            <div className="flex-1 p-6">
                {filteredServices.length === 0 ? (
                    <div className="h-full flex items-center justify-center">
                        <div className="text-center py-12">
                            <Briefcase className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                            <h3 className="text-lg font-semibold mb-2">
                                {searchTerm
                                    ? "Nenhum serviço encontrado"
                                    : "Nenhum serviço cadastrado"}
                            </h3>
                            <p className="text-muted-foreground mb-4">
                                {searchTerm
                                    ? `Não encontramos serviços com o termo "${searchTerm}"`
                                    : "Comece criando o primeiro serviço da sua clínica"}
                            </p>
                            {!searchTerm && (
                                <Button
                                    onClick={() => setIsNewServiceOpen(true)}
                                >
                                    <Plus className="w-4 h-4 mr-2" />
                                    Criar Primeiro Serviço
                                </Button>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="bg-white rounded-lg border border-border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-12"></TableHead>
                                    <TableHead
                                        className="cursor-pointer hover:bg-muted/50"
                                        onClick={() => handleSort("name")}
                                    >
                                        <div className="flex items-center space-x-2">
                                            <span>Nome do Serviço</span>
                                            {sortBy === "name" &&
                                                (sortOrder === "asc" ? (
                                                    <ArrowUp className="w-4 h-4" />
                                                ) : (
                                                    <ArrowDown className="w-4 h-4" />
                                                ))}
                                        </div>
                                    </TableHead>
                                    <TableHead
                                        className="cursor-pointer hover:bg-muted/50"
                                        onClick={() => handleSort("price")}
                                    >
                                        <div className="flex items-center space-x-2">
                                            <span>Preço</span>
                                            {sortBy === "price" &&
                                                (sortOrder === "asc" ? (
                                                    <ArrowUp className="w-4 h-4" />
                                                ) : (
                                                    <ArrowDown className="w-4 h-4" />
                                                ))}
                                        </div>
                                    </TableHead>
                                    <TableHead className="text-right">
                                        Criado em
                                    </TableHead>
                                    <TableHead className="w-12"></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredServices.map((service) => (
                                    <TableRow key={service.id}>
                                        <TableCell>
                                            <Briefcase className="w-5 h-5 text-primary" />
                                        </TableCell>
                                        <TableCell className="font-medium">
                                            {service.name}
                                        </TableCell>
                                        <TableCell>
                                            <span className="text-green-600 font-medium">
                                                R${" "}
                                                {service.price?.toFixed(2) ||
                                                    "0.00"}
                                            </span>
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
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="edit-service-price">
                                    Preço (R$)
                                </Label>
                                <Input
                                    id="edit-service-price"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={editingService.price || 0}
                                    onChange={(e) =>
                                        setEditingService({
                                            ...editingService,
                                            price:
                                                parseFloat(e.target.value) || 0,
                                        })
                                    }
                                    placeholder="0.00"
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
