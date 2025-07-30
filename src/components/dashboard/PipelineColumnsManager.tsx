import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
import {
    Plus,
    Edit2,
    Trash2,
    MoreVertical,
    GripVertical,
    ArrowUp,
    ArrowDown,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface PipelineColumn {
    id: string;
    name: string;
    color: string;
    position: number;
    is_default: boolean;
    created_at: string;
    updated_at: string;
}

interface PipelineColumnsManagerProps {
    onColumnsUpdate?: () => void;
}

const AVAILABLE_COLORS = [
    { name: "Azul", value: "#3B82F6" },
    { name: "Verde", value: "#10B981" },
    { name: "Amarelo", value: "#F59E0B" },
    { name: "Roxo", value: "#8B5CF6" },
    { name: "Rosa", value: "#EC4899" },
    { name: "Vermelho", value: "#EF4444" },
    { name: "Cinza", value: "#6B7280" },
    { name: "Índigo", value: "#6366F1" },
];

export const PipelineColumnsManager = ({
    onColumnsUpdate,
}: PipelineColumnsManagerProps) => {
    const { user } = useAuth();
    const { toast } = useToast();
    const [columns, setColumns] = useState<PipelineColumn[]>([]);
    const [loading, setLoading] = useState(true);
    const [isNewColumnOpen, setIsNewColumnOpen] = useState(false);
    const [isEditColumnOpen, setIsEditColumnOpen] = useState(false);
    const [editingColumn, setEditingColumn] = useState<PipelineColumn | null>(
        null
    );
    const [newColumn, setNewColumn] = useState({
        name: "",
        color: "#3B82F6",
    });

    const loadColumns = useCallback(async () => {
        if (!user) return;

        try {
            setLoading(true);
            const { data, error } = await supabase
                .from("pipeline_columns")
                .select("*")
                .eq("user_id", user.id)
                .order("position", { ascending: true });

            if (error) throw error;
            setColumns(data || []);
        } catch (error) {
            console.error("Erro ao carregar colunas:", error);
            toast({
                title: "Erro",
                description: "Não foi possível carregar as colunas.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    }, [user, toast]);

    useEffect(() => {
        loadColumns();
    }, [loadColumns]);

    const createColumn = async () => {
        if (!newColumn.name.trim()) {
            toast({
                title: "Erro",
                description: "O nome da coluna é obrigatório.",
                variant: "destructive",
            });
            return;
        }

        try {
            const maxPosition = Math.max(
                ...columns.map((col) => col.position),
                0
            );

            const { data, error } = await supabase
                .from("pipeline_columns")
                .insert([
                    {
                        user_id: user?.id,
                        name: newColumn.name.trim(),
                        color: newColumn.color,
                        position: maxPosition + 1,
                        is_default: false,
                    },
                ])
                .select()
                .single();

            if (error) throw error;

            setColumns((prev) => [...prev, data]);
            setNewColumn({ name: "", color: "#3B82F6" });
            setIsNewColumnOpen(false);
            onColumnsUpdate?.();

            toast({
                title: "Coluna criada",
                description: "A coluna foi criada com sucesso.",
            });
        } catch (error) {
            console.error("Erro ao criar coluna:", error);
            toast({
                title: "Erro",
                description: "Não foi possível criar a coluna.",
                variant: "destructive",
            });
        }
    };

    const updateColumn = async () => {
        if (!editingColumn) return;

        try {
            const { data, error } = await supabase
                .from("pipeline_columns")
                .update({
                    name: editingColumn.name.trim(),
                    color: editingColumn.color,
                })
                .eq("id", editingColumn.id)
                .eq("user_id", user?.id)
                .select()
                .single();

            if (error) throw error;

            setColumns((prev) =>
                prev.map((col) => (col.id === editingColumn.id ? data : col))
            );
            setIsEditColumnOpen(false);
            setEditingColumn(null);
            onColumnsUpdate?.();

            toast({
                title: "Coluna atualizada",
                description: "A coluna foi atualizada com sucesso.",
            });
        } catch (error) {
            console.error("Erro ao atualizar coluna:", error);
            toast({
                title: "Erro",
                description: "Não foi possível atualizar a coluna.",
                variant: "destructive",
            });
        }
    };

    const deleteColumn = async (columnId: string) => {
        const column = columns.find((col) => col.id === columnId);

        if (column?.is_default) {
            toast({
                title: "Erro",
                description: "Não é possível excluir colunas padrão.",
                variant: "destructive",
            });
            return;
        }

        if (
            !window.confirm(
                "Tem certeza que deseja excluir esta coluna? Todos os negócios nela serão movidos para a primeira coluna."
            )
        ) {
            return;
        }

        try {
            // Primeiro, mover todos os deals desta coluna para a primeira coluna
            const firstColumn = columns.find((col) => col.position === 1);
            if (firstColumn && firstColumn.id !== columnId) {
                await supabase
                    .from("deals")
                    .update({ pipeline_column_id: firstColumn.id })
                    .eq("pipeline_column_id", columnId)
                    .eq("user_id", user?.id);
            }

            // Depois, excluir a coluna
            const { error } = await supabase
                .from("pipeline_columns")
                .delete()
                .eq("id", columnId)
                .eq("user_id", user?.id);

            if (error) throw error;

            setColumns((prev) => prev.filter((col) => col.id !== columnId));
            onColumnsUpdate?.();

            toast({
                title: "Coluna excluída",
                description: "A coluna foi excluída com sucesso.",
            });
        } catch (error) {
            console.error("Erro ao excluir coluna:", error);
            toast({
                title: "Erro",
                description: "Não foi possível excluir a coluna.",
                variant: "destructive",
            });
        }
    };

    const moveColumn = async (columnId: string, direction: "up" | "down") => {
        const currentIndex = columns.findIndex((col) => col.id === columnId);
        if (currentIndex === -1) return;

        const newIndex =
            direction === "up" ? currentIndex - 1 : currentIndex + 1;
        if (newIndex < 0 || newIndex >= columns.length) return;

        try {
            const updatedColumns = [...columns];
            [updatedColumns[currentIndex], updatedColumns[newIndex]] = [
                updatedColumns[newIndex],
                updatedColumns[currentIndex],
            ];

            // Atualizar as posições no banco de dados
            const updates = updatedColumns.map((col, index) => ({
                id: col.id,
                position: index + 1,
            }));

            for (const update of updates) {
                await supabase
                    .from("pipeline_columns")
                    .update({ position: update.position })
                    .eq("id", update.id)
                    .eq("user_id", user?.id);
            }

            // Atualizar as posições localmente
            const reorderedColumns = updatedColumns.map((col, index) => ({
                ...col,
                position: index + 1,
            }));

            setColumns(reorderedColumns);
            onColumnsUpdate?.();

            toast({
                title: "Ordem atualizada",
                description: "A ordem das colunas foi atualizada.",
            });
        } catch (error) {
            console.error("Erro ao mover coluna:", error);
            toast({
                title: "Erro",
                description: "Não foi possível mover a coluna.",
                variant: "destructive",
            });
        }
    };

    const handleEditColumn = (column: PipelineColumn) => {
        setEditingColumn({ ...column });
        setIsEditColumnOpen(true);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center p-8">
                <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Colunas do Pipeline</h3>
                <Dialog
                    open={isNewColumnOpen}
                    onOpenChange={setIsNewColumnOpen}
                >
                    <DialogTrigger asChild>
                        <Button>
                            <Plus className="w-4 h-4 mr-2" />
                            Nova Coluna
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Criar Nova Coluna</DialogTitle>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="grid gap-2">
                                <Label htmlFor="name">Nome da Coluna</Label>
                                <Input
                                    id="name"
                                    value={newColumn.name}
                                    onChange={(e) =>
                                        setNewColumn({
                                            ...newColumn,
                                            name: e.target.value,
                                        })
                                    }
                                    placeholder="Ex: Negociação"
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label>Cor</Label>
                                <div className="flex flex-wrap gap-2">
                                    {AVAILABLE_COLORS.map((color) => (
                                        <button
                                            key={color.value}
                                            onClick={() =>
                                                setNewColumn({
                                                    ...newColumn,
                                                    color: color.value,
                                                })
                                            }
                                            className={`w-8 h-8 rounded-full border-2 ${
                                                newColumn.color === color.value
                                                    ? "border-gray-900"
                                                    : "border-gray-300"
                                            }`}
                                            style={{
                                                backgroundColor: color.value,
                                            }}
                                            title={color.name}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>
                        <div className="flex justify-end space-x-2">
                            <Button
                                variant="outline"
                                onClick={() => setIsNewColumnOpen(false)}
                            >
                                Cancelar
                            </Button>
                            <Button onClick={createColumn}>Criar Coluna</Button>
                        </div>
                    </DialogContent>
                </Dialog>
            </div>

            <ScrollArea className="h-96">
                <div className="space-y-2">
                    {columns.map((column, index) => (
                        <Card key={column.id} className="p-3">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-3">
                                    <div
                                        className="w-4 h-4 rounded-full"
                                        style={{
                                            backgroundColor: column.color,
                                        }}
                                    />
                                    <div>
                                        <h4 className="font-medium">
                                            {column.name}
                                        </h4>
                                        <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                                            <span>
                                                Posição {column.position}
                                            </span>
                                            {column.is_default && (
                                                <Badge
                                                    variant="secondary"
                                                    className="text-xs"
                                                >
                                                    Padrão
                                                </Badge>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center space-x-1">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() =>
                                            moveColumn(column.id, "up")
                                        }
                                        disabled={index === 0}
                                    >
                                        <ArrowUp className="w-4 h-4" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() =>
                                            moveColumn(column.id, "down")
                                        }
                                        disabled={index === columns.length - 1}
                                    >
                                        <ArrowDown className="w-4 h-4" />
                                    </Button>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="sm">
                                                <MoreVertical className="w-4 h-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem
                                                onClick={() =>
                                                    handleEditColumn(column)
                                                }
                                            >
                                                <Edit2 className="w-4 h-4 mr-2" />
                                                Editar
                                            </DropdownMenuItem>
                                            {!column.is_default && (
                                                <DropdownMenuItem
                                                    onClick={() =>
                                                        deleteColumn(column.id)
                                                    }
                                                    className="text-red-600"
                                                >
                                                    <Trash2 className="w-4 h-4 mr-2" />
                                                    Excluir
                                                </DropdownMenuItem>
                                            )}
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            </ScrollArea>

            {/* Diálogo para editar coluna */}
            <Dialog open={isEditColumnOpen} onOpenChange={setIsEditColumnOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Editar Coluna</DialogTitle>
                    </DialogHeader>
                    {editingColumn && (
                        <div className="grid gap-4 py-4">
                            <div className="grid gap-2">
                                <Label htmlFor="edit-name">
                                    Nome da Coluna
                                </Label>
                                <Input
                                    id="edit-name"
                                    value={editingColumn.name}
                                    onChange={(e) =>
                                        setEditingColumn({
                                            ...editingColumn,
                                            name: e.target.value,
                                        })
                                    }
                                    placeholder="Ex: Negociação"
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label>Cor</Label>
                                <div className="flex flex-wrap gap-2">
                                    {AVAILABLE_COLORS.map((color) => (
                                        <button
                                            key={color.value}
                                            onClick={() =>
                                                setEditingColumn({
                                                    ...editingColumn,
                                                    color: color.value,
                                                })
                                            }
                                            className={`w-8 h-8 rounded-full border-2 ${
                                                editingColumn.color ===
                                                color.value
                                                    ? "border-gray-900"
                                                    : "border-gray-300"
                                            }`}
                                            style={{
                                                backgroundColor: color.value,
                                            }}
                                            title={color.name}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                    <div className="flex justify-end space-x-2">
                        <Button
                            variant="outline"
                            onClick={() => setIsEditColumnOpen(false)}
                        >
                            Cancelar
                        </Button>
                        <Button onClick={updateColumn}>
                            Salvar Alterações
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
};
