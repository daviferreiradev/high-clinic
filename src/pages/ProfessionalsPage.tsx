import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
import { Textarea } from "@/components/ui/textarea";
import {
    Plus,
    Users,
    Edit2,
    Trash2,
    MoreVertical,
    Mail,
    Phone,
    User,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import { toast } from "@/hooks/use-toast";
import { Database } from "@/types/database.types";
import { formatPhoneNumber } from "@/lib/phone-utils";

type Professional = Database["public"]["Tables"]["professionals"]["Row"];

export const ProfessionalsPage = () => {
    const { user } = useAuth();
    const [professionals, setProfessionals] = useState<Professional[]>([]);
    const [isNewProfessionalOpen, setIsNewProfessionalOpen] = useState(false);
    const [isEditProfessionalOpen, setIsEditProfessionalOpen] = useState(false);
    const [editingProfessional, setEditingProfessional] =
        useState<Professional | null>(null);
    const [loading, setLoading] = useState(true);

    const [newProfessional, setNewProfessional] = useState({
        name: "",
        email: "",
        phone: "",
    });

    // Buscar profissionais
    const fetchProfessionals = async () => {
        if (!user?.id) return;

        try {
            setLoading(true);
            const { data, error } = await supabase
                .from("professionals")
                .select("*")
                .eq("user_id", user.id)
                .order("name");

            if (error) throw error;
            setProfessionals(data || []);
        } catch (error) {
            console.error("Erro ao carregar profissionais:", error);
            toast({
                title: "Erro",
                description: "Não foi possível carregar os profissionais",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const loadProfessionals = async () => {
            if (!user?.id) return;

            try {
                setLoading(true);
                const { data, error } = await supabase
                    .from("professionals")
                    .select("*")
                    .eq("user_id", user.id)
                    .order("name");

                if (error) throw error;
                setProfessionals(data || []);
            } catch (error) {
                console.error("Erro ao carregar profissionais:", error);
                toast({
                    title: "Erro",
                    description: "Não foi possível carregar os profissionais",
                    variant: "destructive",
                });
            } finally {
                setLoading(false);
            }
        };

        loadProfessionals();
    }, [user?.id]);

    // Criar profissional
    const handleCreateProfessional = async () => {
        if (!newProfessional.name.trim() || !user?.id) return;

        try {
            const { error } = await supabase.from("professionals").insert({
                name: newProfessional.name.trim(),
                email: newProfessional.email.trim() || null,
                phone: newProfessional.phone.trim() || null,
                user_id: user.id,
            });

            if (error) throw error;

            toast({
                title: "Sucesso",
                description: "Profissional criado com sucesso",
            });

            setNewProfessional({
                name: "",
                email: "",
                phone: "",
            });
            setIsNewProfessionalOpen(false);
            fetchProfessionals();
        } catch (error) {
            console.error("Erro ao criar profissional:", error);
            toast({
                title: "Erro",
                description: "Não foi possível criar o profissional",
                variant: "destructive",
            });
        }
    };

    // Editar profissional
    const handleEditProfessional = (professional: Professional) => {
        setEditingProfessional(professional);
        setIsEditProfessionalOpen(true);
    };

    const handleUpdateProfessional = async () => {
        if (!editingProfessional?.name.trim()) return;

        try {
            const { error } = await supabase
                .from("professionals")
                .update({
                    name: editingProfessional.name.trim(),
                    email: editingProfessional.email?.trim() || null,
                    phone: editingProfessional.phone?.trim() || null,
                })
                .eq("id", editingProfessional.id);

            if (error) throw error;

            toast({
                title: "Sucesso",
                description: "Profissional atualizado com sucesso",
            });

            setIsEditProfessionalOpen(false);
            setEditingProfessional(null);
            fetchProfessionals();
        } catch (error) {
            console.error("Erro ao atualizar profissional:", error);
            toast({
                title: "Erro",
                description: "Não foi possível atualizar o profissional",
                variant: "destructive",
            });
        }
    };

    // Excluir profissional
    const handleDeleteProfessional = async (professionalId: string) => {
        if (
            !window.confirm("Tem certeza que deseja excluir este profissional?")
        ) {
            return;
        }

        try {
            const { error } = await supabase
                .from("professionals")
                .delete()
                .eq("id", professionalId);

            if (error) throw error;

            toast({
                title: "Sucesso",
                description: "Profissional excluído com sucesso",
            });

            fetchProfessionals();
        } catch (error) {
            console.error("Erro ao excluir profissional:", error);
            toast({
                title: "Erro",
                description: "Não foi possível excluir o profissional",
                variant: "destructive",
            });
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-96">
                <div className="text-muted-foreground">Carregando...</div>
            </div>
        );
    }

    return (
        <div className="space-y-6 p-8">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight mb-1">
                        Equipe
                    </h1>
                    <p className="text-muted-foreground">
                        Gerencie os profissionais da sua clínica
                    </p>
                </div>
                <Dialog
                    open={isNewProfessionalOpen}
                    onOpenChange={setIsNewProfessionalOpen}
                >
                    <DialogTrigger asChild>
                        <Button>
                            <Plus className="w-4 h-4" />
                            Novo Profissional
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px]">
                        <DialogHeader>
                            <DialogTitle>
                                Adicionar Novo Profissional
                            </DialogTitle>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="grid gap-2">
                                <Label htmlFor="name">Nome *</Label>
                                <Input
                                    id="name"
                                    value={newProfessional.name}
                                    onChange={(e) =>
                                        setNewProfessional({
                                            ...newProfessional,
                                            name: e.target.value,
                                        })
                                    }
                                    placeholder="Nome do profissional"
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="email">Email</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    value={newProfessional.email}
                                    onChange={(e) =>
                                        setNewProfessional({
                                            ...newProfessional,
                                            email: e.target.value,
                                        })
                                    }
                                    placeholder="email@exemplo.com"
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="phone">Telefone</Label>
                                <Input
                                    id="phone"
                                    value={newProfessional.phone}
                                    onChange={(e) =>
                                        setNewProfessional({
                                            ...newProfessional,
                                            phone: e.target.value,
                                        })
                                    }
                                    placeholder="(11) 99999-9999"
                                />
                            </div>
                        </div>
                        <div className="flex justify-end space-x-2">
                            <Button
                                variant="outline"
                                onClick={() => setIsNewProfessionalOpen(false)}
                            >
                                Cancelar
                            </Button>
                            <Button onClick={handleCreateProfessional}>
                                Criar Profissional
                            </Button>
                        </div>
                    </DialogContent>
                </Dialog>
            </div>

            {/* Lista de profissionais */}
            {professionals.length === 0 ? (
                <Card className="p-8 text-center">
                    <Users className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                    <h3 className="text-lg font-medium mb-2">
                        Nenhum profissional cadastrado
                    </h3>
                    <p className="text-muted-foreground mb-4">
                        Comece adicionando o primeiro profissional da sua equipe
                    </p>
                    <Button onClick={() => setIsNewProfessionalOpen(true)}>
                        <Plus className="w-4 h-4 mr-2" />
                        Adicionar Profissional
                    </Button>
                </Card>
            ) : (
                <div className="grid gap-4">
                    {professionals.map((professional) => (
                        <Card key={professional.id} className="p-6">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-4">
                                    <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                                        <User className="w-6 h-6 text-primary" />
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-lg">
                                            {professional.name}
                                        </h3>
                                        <div className="flex items-center space-x-4 mt-1">
                                            {professional.email && (
                                                <div className="flex items-center space-x-1 text-sm text-muted-foreground">
                                                    <Mail className="w-4 h-4" />
                                                    <span>
                                                        {professional.email}
                                                    </span>
                                                </div>
                                            )}
                                            {professional.phone && (
                                                <div className="flex items-center space-x-1 text-sm text-muted-foreground">
                                                    <Phone className="w-4 h-4" />
                                                    <span>
                                                        {formatPhoneNumber(professional.phone)}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <Badge variant="secondary">Ativo</Badge>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="sm">
                                                <MoreVertical className="w-4 h-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem
                                                onClick={() =>
                                                    handleEditProfessional(
                                                        professional
                                                    )
                                                }
                                                className="cursor-pointer"
                                            >
                                                <Edit2 className="w-4 h-4 mr-2" />
                                                Editar
                                            </DropdownMenuItem>
                                            <DropdownMenuItem
                                                onClick={() =>
                                                    handleDeleteProfessional(
                                                        professional.id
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
                            </div>
                        </Card>
                    ))}
                </div>
            )}

            {/* Diálogo de edição */}
            <Dialog
                open={isEditProfessionalOpen}
                onOpenChange={setIsEditProfessionalOpen}
            >
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Editar Profissional</DialogTitle>
                    </DialogHeader>
                    {editingProfessional && (
                        <div className="grid gap-4 py-4">
                            <div className="grid gap-2">
                                <Label htmlFor="edit-name">Nome *</Label>
                                <Input
                                    id="edit-name"
                                    value={editingProfessional.name}
                                    onChange={(e) =>
                                        setEditingProfessional({
                                            ...editingProfessional,
                                            name: e.target.value,
                                        })
                                    }
                                    placeholder="Nome do profissional"
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="edit-email">Email</Label>
                                <Input
                                    id="edit-email"
                                    type="email"
                                    value={editingProfessional.email || ""}
                                    onChange={(e) =>
                                        setEditingProfessional({
                                            ...editingProfessional,
                                            email: e.target.value,
                                        })
                                    }
                                    placeholder="email@exemplo.com"
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="edit-phone">Telefone</Label>
                                <Input
                                    id="edit-phone"
                                    value={editingProfessional.phone || ""}
                                    onChange={(e) =>
                                        setEditingProfessional({
                                            ...editingProfessional,
                                            phone: e.target.value,
                                        })
                                    }
                                    placeholder="(11) 99999-9999"
                                />
                            </div>
                        </div>
                    )}
                    <div className="flex justify-end space-x-2">
                        <Button
                            variant="outline"
                            onClick={() => setIsEditProfessionalOpen(false)}
                        >
                            Cancelar
                        </Button>
                        <Button onClick={handleUpdateProfessional}>
                            Salvar Alterações
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
};
