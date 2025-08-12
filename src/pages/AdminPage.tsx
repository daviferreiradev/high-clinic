import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { appConfig } from "@/lib/config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Edit, Trash2, LogOut, Plus } from "lucide-react";

interface Profile {
    id: string;
    full_name: string;
    clinic_name: string;
    user_id: string;
    created_at: string | null;
    updated_at: string | null;
}

const AdminPage = () => {
    const [profiles, setProfiles] = useState<Profile[]>([]);
    const [loading, setLoading] = useState(true);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingProfile, setEditingProfile] = useState<Profile | null>(null);
    const [formData, setFormData] = useState({
        full_name: "",
        clinic_name: "",
        email: "",
        password: "",
    });
    const { toast } = useToast();
    const navigate = useNavigate();

    const checkAdminAccess = useCallback(async () => {
        const {
            data: { user },
        } = await supabase.auth.getUser();
        if (!user || user.email !== appConfig.adminEmail) {
            toast({
                title: "Acesso negado",
                description: "Você não tem permissão para acessar esta página.",
                variant: "destructive",
            });
            navigate("/");
        }
    }, [navigate, toast]);

    const loadProfiles = useCallback(async () => {
        try {
            const { data, error } = await supabase
                .from("profiles")
                .select("*")
                .order("created_at", { ascending: false });
            if (error) throw error;
            const filtered = (data || []).filter(
                (p) => p.full_name !== "ADMIN" && p.clinic_name !== "ADMIN"
            );
            setProfiles(filtered);
        } catch (error) {
            console.error("Erro ao carregar perfis:", error);
            toast({
                title: "Erro",
                description: "Erro ao carregar perfis das clínicas.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        checkAdminAccess();
        loadProfiles();
    }, [checkAdminAccess, loadProfiles]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            if (editingProfile) {
                // Atualizar perfil existente
                const { error } = await supabase
                    .from("profiles")
                    .update({
                        full_name: formData.full_name,
                        clinic_name: formData.clinic_name,
                    })
                    .eq("id", editingProfile.id);

                if (error) throw error;

                toast({
                    title: "Sucesso",
                    description: "Perfil da clínica atualizado com sucesso!",
                });
            } else {
                // Criar nova clínica (novo usuário) via Edge Function admin (não faz login)
                const {
                    data: { session },
                } = await supabase.auth.getSession();
                if (!session) throw new Error("Sessão admin inválida.");

                const { data: fnData, error: fnError } =
                    await supabase.functions.invoke("create-user", {
                        body: {
                            email: formData.email,
                            password: formData.password,
                            full_name: formData.full_name,
                            clinic_name: formData.clinic_name,
                        },
                        headers: {
                            Authorization: `Bearer ${session.access_token}`,
                        },
                    });

                if (fnError) throw new Error(fnError.message);
                if (fnData?.error) throw new Error(fnData.error);

                toast({
                    title: "Sucesso",
                    description:
                        "Nova clínica criada com sucesso! (Conta confirmada automaticamente)",
                });
            }

            setIsDialogOpen(false);
            setEditingProfile(null);
            setFormData({
                full_name: "",
                clinic_name: "",
                email: "",
                password: "",
            });
            loadProfiles();
        } catch (error) {
            console.error("Erro ao salvar perfil:", error);

            // Mostrar mensagem de erro mais específica
            const errorMessage =
                error instanceof Error
                    ? error.message
                    : "Erro ao salvar perfil da clínica.";

            toast({
                title: "Erro",
                description: errorMessage,
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (profile: Profile) => {
        setEditingProfile(profile);
        setFormData({
            full_name: profile.full_name,
            clinic_name: profile.clinic_name,
            email: "",
            password: "",
        });
        setIsDialogOpen(true);
    };

    const handleDelete = async (id: string) => {
        if (
            !confirm(
                "Tem certeza que deseja excluir este usuário e todos os seus dados?"
            )
        )
            return;

        try {
            // Get current session to include authorization header
            const {
                data: { session },
                error: sessionError,
            } = await supabase.auth.getSession();

            if (sessionError || !session) {
                throw new Error("Usuário não autenticado");
            }

            // Call the delete-user Edge Function
            const { data, error } = await supabase.functions.invoke(
                "delete-user",
                {
                    body: { userId: id },
                    headers: {
                        Authorization: `Bearer ${session.access_token}`,
                    },
                }
            );

            if (error) {
                console.error("Erro da Edge Function:", error);
                throw new Error(error.message || "Erro ao excluir usuário");
            }

            if (data?.error) {
                throw new Error(data.error);
            }

            toast({
                title: "Sucesso",
                description: "Usuário excluído com sucesso!",
            });
            loadProfiles();
        } catch (error) {
            console.error("Erro ao excluir usuário:", error);
            toast({
                title: "Erro",
                description:
                    error instanceof Error
                        ? error.message
                        : "Erro ao excluir usuário.",
                variant: "destructive",
            });
        }
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
        navigate("/");
    };

    const resetForm = () => {
        setEditingProfile(null);
        setFormData({
            full_name: "",
            clinic_name: "",
            email: "",
            password: "",
        });
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-background flex items-center justify-center">
                <div className="text-center">
                    <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4 text-primary" />
                    <p className="text-muted-foreground">Carregando...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-background p-6">
            <div className="max-w-7xl mx-auto space-y-6">
                {/* Header */}
                <div className="flex justify-between items-center">
                    <div>
                        <h1 className="text-2xl font-semibold mb-1">
                            Painel Administrativo
                        </h1>
                        <p className="text-muted-foreground">
                            Gerenciamento de clínicas do sistema
                        </p>
                    </div>
                    <Button onClick={handleLogout} variant="outline">
                        <LogOut className="w-4 h-4 mr-2" />
                        Sair
                    </Button>
                </div>

                {/* Table */}
                <Card>
                    <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                        <div className="space-y-1">
                            <CardTitle className="text-lg font-semibold">
                                Lista de Clínicas
                            </CardTitle>
                            <CardDescription>
                                Gerencie todas as clínicas cadastradas no
                                sistema.
                            </CardDescription>
                        </div>
                        <Dialog
                            open={isDialogOpen}
                            onOpenChange={setIsDialogOpen}
                        >
                            <DialogTrigger asChild>
                                <Button
                                    size="sm"
                                    onClick={resetForm}
                                    className="mt-1"
                                >
                                    <Plus className="w-4 h-4 mr-2" />
                                    Nova Clínica
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-md">
                                <form
                                    onSubmit={handleSubmit}
                                    className="space-y-4"
                                >
                                    <DialogHeader className="space-y-1">
                                        <DialogTitle>
                                            {editingProfile
                                                ? "Editar Clínica"
                                                : "Nova Clínica"}
                                        </DialogTitle>
                                        <DialogDescription>
                                            {editingProfile
                                                ? "Edite as informações da clínica selecionada."
                                                : "Preencha as informações para criar uma nova clínica."}
                                        </DialogDescription>
                                    </DialogHeader>
                                    <div className="space-y-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="full_name">
                                                Nome Completo
                                            </Label>
                                            <Input
                                                id="full_name"
                                                value={formData.full_name}
                                                onChange={(e) =>
                                                    setFormData({
                                                        ...formData,
                                                        full_name:
                                                            e.target.value,
                                                    })
                                                }
                                                required
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="clinic_name">
                                                Nome da Clínica
                                            </Label>
                                            <Input
                                                id="clinic_name"
                                                value={formData.clinic_name}
                                                onChange={(e) =>
                                                    setFormData({
                                                        ...formData,
                                                        clinic_name:
                                                            e.target.value,
                                                    })
                                                }
                                                required
                                            />
                                        </div>
                                        {!editingProfile && (
                                            <>
                                                <div className="space-y-2">
                                                    <Label htmlFor="email">
                                                        Email
                                                    </Label>
                                                    <Input
                                                        id="email"
                                                        type="email"
                                                        value={formData.email}
                                                        onChange={(e) =>
                                                            setFormData({
                                                                ...formData,
                                                                email: e.target
                                                                    .value,
                                                            })
                                                        }
                                                        required
                                                    />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label htmlFor="password">
                                                        Senha
                                                    </Label>
                                                    <Input
                                                        id="password"
                                                        type="password"
                                                        value={
                                                            formData.password
                                                        }
                                                        onChange={(e) =>
                                                            setFormData({
                                                                ...formData,
                                                                password:
                                                                    e.target
                                                                        .value,
                                                            })
                                                        }
                                                        required
                                                        minLength={6}
                                                    />
                                                </div>
                                            </>
                                        )}
                                    </div>
                                    <DialogFooter className="gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() =>
                                                setIsDialogOpen(false)
                                            }
                                        >
                                            Cancelar
                                        </Button>
                                        <Button
                                            type="submit"
                                            disabled={loading}
                                        >
                                            {(() => {
                                                if (loading) {
                                                    return (
                                                        <>
                                                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                            {editingProfile
                                                                ? "Atualizando..."
                                                                : "Criando..."}
                                                        </>
                                                    );
                                                }
                                                return editingProfile
                                                    ? "Atualizar"
                                                    : "Criar";
                                            })()}
                                        </Button>
                                    </DialogFooter>
                                </form>
                            </DialogContent>
                        </Dialog>
                    </CardHeader>
                    <CardContent className="pt-0">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Nome do Usuário</TableHead>
                                    <TableHead>Nome da Clínica</TableHead>
                                    <TableHead>Criado em</TableHead>
                                    <TableHead className="text-right">
                                        Ações
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {profiles
                                    // Admin oculto
                                    .filter(
                                        (p) =>
                                            p.full_name !== "ADMIN" &&
                                            p.clinic_name !== "ADMIN"
                                    )
                                    .map((profile) => (
                                        <TableRow key={profile.id}>
                                            <TableCell className="font-medium">
                                                {profile.full_name}
                                            </TableCell>
                                            <TableCell>
                                                {profile.clinic_name}
                                            </TableCell>
                                            <TableCell>
                                                {profile.created_at
                                                    ? new Date(
                                                          profile.created_at
                                                      ).toLocaleDateString(
                                                          "pt-BR"
                                                      )
                                                    : "-"}
                                            </TableCell>
                                            <TableCell className="text-right space-x-2">
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() =>
                                                        handleEdit(profile)
                                                    }
                                                >
                                                    <Edit className="w-4 h-4" />
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() =>
                                                        handleDelete(profile.id)
                                                    }
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                {profiles.length === 0 && (
                                    <TableRow>
                                        <TableCell
                                            colSpan={4}
                                            className="text-center text-muted-foreground"
                                        >
                                            Nenhuma clínica encontrada.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default AdminPage;
