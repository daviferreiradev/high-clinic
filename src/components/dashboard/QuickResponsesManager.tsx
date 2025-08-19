import { useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, Edit, Trash2, Copy, Smile } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import { Database } from "@/types/database.types";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import EmojiPicker, { EmojiClickData } from "emoji-picker-react";

type QuickResponse = Database["public"]["Tables"]["quick_responses"]["Row"];
type QuickResponseInsert =
    Database["public"]["Tables"]["quick_responses"]["Insert"];
type QuickResponseUpdate =
    Database["public"]["Tables"]["quick_responses"]["Update"];

export const QuickResponsesManager = () => {
    const { user } = useAuth();
    const { toast } = useToast();
    const [responses, setResponses] = useState<QuickResponse[]>([]);
    const [filteredResponses, setFilteredResponses] = useState<QuickResponse[]>(
        []
    );
    const [searchTerm, setSearchTerm] = useState("");
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingResponse, setEditingResponse] =
        useState<QuickResponse | null>(null);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [responseToDelete, setResponseToDelete] =
        useState<QuickResponse | null>(null);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const contentTextareaRef = useRef<HTMLTextAreaElement>(null);
    const [formData, setFormData] = useState({
        name: "",
        shortcut: "",
        content: "",
    });

    const loadResponses = useCallback(async () => {
        if (!user?.id) return;

        try {
            setLoading(true);
            const { data, error } = await supabase
                .from("quick_responses")
                .select("*")
                .eq("user_id", user.id)
                .order("name", { ascending: true });

            if (error) throw error;
            setResponses(data || []);
        } catch (error) {
            console.error("Erro ao carregar respostas rápidas:", error);
            toast({
                title: "Erro",
                description: "Não foi possível carregar as respostas rápidas.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    }, [user?.id, toast]);

    useEffect(() => {
        loadResponses();
    }, [loadResponses]);

    useEffect(() => {
        const filtered = responses.filter(
            (response) =>
                response.name
                    .toLowerCase()
                    .includes(searchTerm.toLowerCase()) ||
                response.shortcut
                    .toLowerCase()
                    .includes(searchTerm.toLowerCase()) ||
                response.content
                    .toLowerCase()
                    .includes(searchTerm.toLowerCase())
        );
        setFilteredResponses(filtered);
    }, [responses, searchTerm]);

    const resetForm = () => {
        setFormData({
            name: "",
            shortcut: "",
            content: "",
        });
        setEditingResponse(null);
    };

    const openDialog = (response?: QuickResponse) => {
        if (response) {
            setEditingResponse(response);
            setFormData({
                name: response.name,
                shortcut: response.shortcut,
                content: response.content,
            });
        } else {
            resetForm();
        }
        setDialogOpen(true);
    };

    const closeDialog = () => {
        setDialogOpen(false);
        setShowEmojiPicker(false);
        resetForm();
    };

    const handleSave = async () => {
        if (
            !formData.name.trim() ||
            !formData.shortcut.trim() ||
            !formData.content.trim()
        ) {
            toast({
                title: "Erro",
                description: "Todos os campos são obrigatórios.",
                variant: "destructive",
            });
            return;
        }

        if (!/^[a-zA-Z0-9_-]+$/.test(formData.shortcut)) {
            toast({
                title: "Erro",
                description:
                    "O atalho deve conter apenas letras, números, hífens e sublinhados.",
                variant: "destructive",
            });
            return;
        }

        try {
            if (editingResponse) {
                // Atualizar resposta existente
                const { error } = await supabase
                    .from("quick_responses")
                    .update({
                        name: formData.name,
                        shortcut: formData.shortcut,
                        content: formData.content,
                    })
                    .eq("id", editingResponse.id);

                if (error) throw error;

                toast({
                    title: "Sucesso",
                    description: "Resposta rápida atualizada com sucesso.",
                });
            } else {
                // Criar nova resposta
                const { error } = await supabase
                    .from("quick_responses")
                    .insert({
                        name: formData.name,
                        shortcut: formData.shortcut,
                        content: formData.content,
                        user_id: user?.id as string,
                    });

                if (error) {
                    if (error.code === "23505") {
                        // unique_violation
                        toast({
                            title: "Erro",
                            description:
                                "Já existe uma resposta rápida com esse atalho.",
                            variant: "destructive",
                        });
                        return;
                    }
                    throw error;
                }

                toast({
                    title: "Sucesso",
                    description: "Resposta rápida criada com sucesso.",
                });
            }

            closeDialog();
            loadResponses();
        } catch (error) {
            console.error("Erro ao salvar resposta rápida:", error);
            toast({
                title: "Erro",
                description: "Não foi possível salvar a resposta rápida.",
                variant: "destructive",
            });
        }
    };

    const handleDelete = async () => {
        if (!responseToDelete) return;

        try {
            const { error } = await supabase
                .from("quick_responses")
                .delete()
                .eq("id", responseToDelete.id);

            if (error) throw error;

            toast({
                title: "Sucesso",
                description: "Resposta rápida excluída com sucesso.",
            });

            setDeleteDialogOpen(false);
            setResponseToDelete(null);
            loadResponses();
        } catch (error) {
            console.error("Erro ao excluir resposta rápida:", error);
            toast({
                title: "Erro",
                description: "Não foi possível excluir a resposta rápida.",
                variant: "destructive",
            });
        }
    };

    const onEmojiClick = (emojiData: EmojiClickData) => {
        const textarea = contentTextareaRef.current;
        if (!textarea) {
            // Fallback para quando não conseguir acessar o textarea
            setFormData((prev) => ({
                ...prev,
                content: prev.content + emojiData.emoji,
            }));
            return;
        }

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const currentValue = formData.content;

        // Insere o emoji na posição do cursor
        const newValue =
            currentValue.slice(0, start) +
            emojiData.emoji +
            currentValue.slice(end);

        setFormData((prev) => ({ ...prev, content: newValue }));

        // Restore cursor position after emoji
        setTimeout(() => {
            const newCursorPosition = start + emojiData.emoji.length;
            textarea.focus();
            textarea.setSelectionRange(newCursorPosition, newCursorPosition);
        }, 0);
    };

    // Close emoji picker when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as HTMLElement;

            // Verifica se o clique foi fora do emoji picker e fora do botão de emoji
            if (
                showEmojiPicker &&
                !target.closest(".emoji-picker-react") &&
                !target.closest('[title="Adicionar emoji"]') &&
                !target.closest(".epr-emoji-category") &&
                !target.closest(".epr-emoji") &&
                !target.closest(".epr-search") &&
                !target.closest(".epr-category-nav")
            ) {
                setShowEmojiPicker(false);
            }
        };

        document.addEventListener("click", handleClickOutside);
        return () => {
            document.removeEventListener("click", handleClickOutside);
        };
    }, [showEmojiPicker]);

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
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>
                <Button onClick={() => openDialog()}>
                    <Plus className="w-4 h-4 mr-2" />
                    Nova Resposta
                </Button>
            </div>

            {loading ? (
                <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {filteredResponses.length === 0 ? (
                        <div className="col-span-full text-center py-12">
                            <div className="text-muted-foreground">
                                {searchTerm ? (
                                    <>
                                        <Search className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                        <p>
                                            Nenhuma resposta rápida encontrada
                                            para "{searchTerm}"
                                        </p>
                                    </>
                                ) : (
                                    <>
                                        <Plus className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                        <p>
                                            Nenhuma resposta rápida cadastrada
                                        </p>
                                        <p className="text-sm mt-1">
                                            Clique em "Nova Resposta" para
                                            começar
                                        </p>
                                    </>
                                )}
                            </div>
                        </div>
                    ) : (
                        filteredResponses.map((response) => (
                            <Card key={response.id}>
                                <CardHeader>
                                    <CardTitle className="flex items-center justify-between">
                                        <span className="text-base">
                                            {response.name}
                                        </span>
                                        <Badge variant="outline">
                                            /{response.shortcut}
                                        </Badge>
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-sm text-muted-foreground mb-3 line-clamp-3">
                                        {response.content}
                                    </p>
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs text-muted-foreground">
                                            Usado {response.usage_count} vezes
                                        </span>
                                        <div className="flex space-x-1">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => {
                                                    navigator.clipboard.writeText(
                                                        response.content
                                                    );
                                                    toast({
                                                        title: "Copiado!",
                                                        description:
                                                            "Conteúdo copiado para a área de transferência.",
                                                    });
                                                }}
                                            >
                                                <Copy className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                    openDialog(response)
                                                }
                                            >
                                                <Edit className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => {
                                                    setResponseToDelete(
                                                        response
                                                    );
                                                    setDeleteDialogOpen(true);
                                                }}
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))
                    )}
                </div>
            )}

            {/* Dialog para criar/editar resposta rápida */}
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>
                            {editingResponse ? "Editar" : "Nova"} Resposta
                            Rápida
                        </DialogTitle>
                    </DialogHeader>

                    <div className="space-y-4">
                        <div>
                            <Label htmlFor="name">Nome</Label>
                            <Input
                                id="name"
                                placeholder="Ex: Boas-vindas"
                                value={formData.name}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        name: e.target.value,
                                    })
                                }
                                maxLength={100}
                            />
                        </div>

                        <div>
                            <Label htmlFor="shortcut">Atalho</Label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">
                                    /
                                </span>
                                <Input
                                    id="shortcut"
                                    placeholder="Ex: ola"
                                    value={formData.shortcut}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            shortcut: e.target.value,
                                        })
                                    }
                                    className="pl-8"
                                    maxLength={50}
                                />
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                                Apenas letras, números, hífens e sublinhados
                            </p>
                        </div>

                        <div>
                            <Label htmlFor="content">Conteúdo</Label>
                            <div className="relative">
                                {/* Emoji Picker */}
                                {showEmojiPicker && (
                                    <div className="absolute bottom-full left-0 mb-2 z-50">
                                        <EmojiPicker
                                            onEmojiClick={onEmojiClick}
                                            width={350}
                                            height={400}
                                            searchDisabled={false}
                                            skinTonesDisabled={false}
                                            previewConfig={{
                                                showPreview: false,
                                            }}
                                            lazyLoadEmojis={true}
                                        />
                                    </div>
                                )}

                                <Textarea
                                    id="content"
                                    ref={contentTextareaRef}
                                    placeholder="Digite o conteúdo da resposta rápida..."
                                    value={formData.content}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            content: e.target.value,
                                        })
                                    }
                                    rows={4}
                                    maxLength={2000}
                                />

                                {/* Botão de emoji */}
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="absolute top-2 right-2 h-8 w-8 p-0"
                                    onClick={() =>
                                        setShowEmojiPicker(!showEmojiPicker)
                                    }
                                    title="Adicionar emoji"
                                >
                                    <Smile className="w-4 h-4" />
                                </Button>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                                {formData.content.length}/2000 caracteres
                            </p>
                        </div>
                    </div>

                    <div className="flex justify-end space-x-2 mt-6">
                        <Button variant="outline" onClick={closeDialog}>
                            Cancelar
                        </Button>
                        <Button onClick={handleSave}>
                            {editingResponse ? "Salvar" : "Criar"}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Dialog de confirmação para excluir */}
            <AlertDialog
                open={deleteDialogOpen}
                onOpenChange={setDeleteDialogOpen}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Excluir Resposta Rápida
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            Tem certeza que deseja excluir a resposta rápida "
                            {responseToDelete?.name}"? Esta ação não pode ser
                            desfeita.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete}>
                            Excluir
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
};
