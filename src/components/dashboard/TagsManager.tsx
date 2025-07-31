import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, Tags, Edit, Trash2, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

interface Tag {
    id: string;
    name: string;
    color: string;
    user_id: string;
    created_at: string;
}

export const TagsManager = () => {
    const { user } = useAuth();
    const { toast } = useToast();
    const [tags, setTags] = useState<Tag[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingTag, setEditingTag] = useState<Tag | null>(null);
    const [newTagName, setNewTagName] = useState("");
    const [newTagColor, setNewTagColor] = useState("#3b82f6");

    const colors = [
        "#3b82f6", // blue
        "#10b981", // green
        "#f59e0b", // yellow
        "#ef4444", // red
        "#8b5cf6", // purple
        "#06b6d4", // cyan
        "#f97316", // orange
        "#84cc16", // lime
        "#ec4899", // pink
        "#6b7280", // gray
    ];

    const fetchTags = useCallback(async () => {
        if (!user?.id) return;

        try {
            setLoading(true);
            const { data, error } = await supabase
                .from("tags")
                .select("*")
                .eq("user_id", user.id)
                .order("created_at", { ascending: false });

            if (error) {
                console.error("Error fetching tags:", error);
                return;
            }

            setTags(data || []);
        } catch (error) {
            console.error("Error fetching tags:", error);
        } finally {
            setLoading(false);
        }
    }, [user?.id]);

    useEffect(() => {
        if (user) {
            fetchTags();
        }
    }, [user, fetchTags]);

    const handleCreateTag = async () => {
        if (!newTagName.trim() || !user?.id) return;

        try {
            const { data, error } = await supabase
                .from("tags")
                .insert([
                    {
                        name: newTagName.trim(),
                        color: newTagColor,
                        user_id: user.id,
                    },
                ])
                .select()
                .single();

            if (error) throw error;

            setTags([data, ...tags]);
            setNewTagName("");
            setNewTagColor("#3b82f6");
            setIsDialogOpen(false);

            toast({
                title: "Tag criada!",
                description: "A nova tag foi criada com sucesso.",
            });
        } catch (error) {
            console.error("Error creating tag:", error);
            toast({
                title: "Erro ao criar tag",
                description: "Não foi possível criar a tag. Tente novamente.",
                variant: "destructive",
            });
        }
    };

    const handleUpdateTag = async () => {
        if (!newTagName.trim() || !editingTag?.id || !user?.id) return;

        try {
            const { data, error } = await supabase
                .from("tags")
                .update({
                    name: newTagName.trim(),
                    color: newTagColor,
                })
                .eq("id", editingTag.id)
                .eq("user_id", user.id)
                .select()
                .single();

            if (error) throw error;

            setTags(tags.map((tag) => (tag.id === editingTag.id ? data : tag)));
            setEditingTag(null);
            setNewTagName("");
            setNewTagColor("#3b82f6");
            setIsDialogOpen(false);

            toast({
                title: "Tag atualizada!",
                description: "A tag foi atualizada com sucesso.",
            });
        } catch (error) {
            console.error("Error updating tag:", error);
            toast({
                title: "Erro ao atualizar tag",
                description:
                    "Não foi possível atualizar a tag. Tente novamente.",
                variant: "destructive",
            });
        }
    };

    const handleDeleteTag = async (tagId: string) => {
        if (!user?.id) return;

        try {
            const { error } = await supabase
                .from("tags")
                .delete()
                .eq("id", tagId)
                .eq("user_id", user.id);

            if (error) throw error;

            setTags(tags.filter((tag) => tag.id !== tagId));

            toast({
                title: "Tag excluída!",
                description: "A tag foi excluída com sucesso.",
            });
        } catch (error) {
            console.error("Error deleting tag:", error);
            toast({
                title: "Erro ao excluir tag",
                description: "Não foi possível excluir a tag. Tente novamente.",
                variant: "destructive",
            });
        }
    };

    const openCreateDialog = () => {
        setEditingTag(null);
        setNewTagName("");
        setNewTagColor("#3b82f6");
        setIsDialogOpen(true);
    };

    const openEditDialog = (tag: Tag) => {
        setEditingTag(tag);
        setNewTagName(tag.name);
        setNewTagColor(tag.color);
        setIsDialogOpen(true);
    };

    const filteredTags = tags.filter((tag) =>
        tag.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6 min-w-0 p-8">
            <div>
                <h2 className="text-2xl font-semibold tracking-tight mb-1">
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
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                        <Button
                            variant="default"
                            size="sm"
                            onClick={openCreateDialog}
                        >
                            <Plus className="w-4 h-4 mr-2" />
                            Nova Tag
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>
                                {editingTag ? "Editar Tag" : "Nova Tag"}
                            </DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                            <div>
                                <label className="text-sm font-medium">
                                    Nome da Tag
                                </label>
                                <Input
                                    placeholder="Digite o nome da tag..."
                                    value={newTagName}
                                    onChange={(e) =>
                                        setNewTagName(e.target.value)
                                    }
                                    maxLength={30}
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium">
                                    Cor
                                </label>
                                <div className="flex gap-2 mt-2">
                                    {colors.map((color) => (
                                        <button
                                            key={color}
                                            className={`w-8 h-8 rounded-full border-2 ${
                                                newTagColor === color
                                                    ? "border-gray-400"
                                                    : "border-gray-200"
                                            }`}
                                            style={{ backgroundColor: color }}
                                            onClick={() =>
                                                setNewTagColor(color)
                                            }
                                        />
                                    ))}
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <Button
                                    onClick={
                                        editingTag
                                            ? handleUpdateTag
                                            : handleCreateTag
                                    }
                                    disabled={!newTagName.trim()}
                                    className="flex-1"
                                >
                                    {editingTag ? "Atualizar" : "Criar"}
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() => setIsDialogOpen(false)}
                                >
                                    Cancelar
                                </Button>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>
            </div>

            {loading ? (
                <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    <span className="ml-3 text-muted-foreground">
                        Carregando tags...
                    </span>
                </div>
            ) : filteredTags.length === 0 ? (
                <div className="text-center py-12">
                    <Tags className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                    {searchTerm ? (
                        <>
                            <h3 className="text-2xl font-bold mb-2">
                                Nenhuma tag encontrada
                            </h3>
                            <p className="text-muted-foreground">
                                Tente buscar com termos diferentes ou{" "}
                                <button
                                    onClick={() => setSearchTerm("")}
                                    className="text-primary underline"
                                >
                                    limpe o filtro
                                </button>
                                .
                            </p>
                        </>
                    ) : (
                        <>
                            <h3 className="text-2xl font-bold mb-2">
                                Nenhuma tag criada
                            </h3>
                            <p className="text-muted-foreground mb-4">
                                Crie tags para organizar seus contatos e
                                conversas.
                            </p>
                            <Button onClick={openCreateDialog}>
                                <Plus className="w-4 h-4 mr-2" />
                                Criar primeira tag
                            </Button>
                        </>
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filteredTags.map((tag) => (
                        <Card
                            key={tag.id}
                            className="hover:shadow-md transition-shadow"
                        >
                            <CardHeader className="pb-3">
                                <CardTitle className="flex items-center justify-between">
                                    <div className="flex items-center min-w-0">
                                        <div
                                            className="w-3 h-3 rounded-full mr-2 flex-shrink-0"
                                            style={{
                                                backgroundColor: tag.color,
                                            }}
                                        ></div>
                                        <span className="truncate">
                                            {tag.name}
                                        </span>
                                    </div>
                                    <div className="flex items-center space-x-1 flex-shrink-0 ml-2">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => openEditDialog(tag)}
                                            className="h-8 w-8 p-0"
                                        >
                                            <Edit className="w-3 h-3" />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() =>
                                                handleDeleteTag(tag.id)
                                            }
                                            className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                                        >
                                            <Trash2 className="w-3 h-3" />
                                        </Button>
                                    </div>
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="pt-0">
                                <p className="text-xs text-muted-foreground">
                                    Criada em{" "}
                                    {new Date(
                                        tag.created_at
                                    ).toLocaleDateString("pt-BR")}
                                </p>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
};
