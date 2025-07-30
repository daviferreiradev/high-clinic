import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MoreHorizontal, Edit, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import { useToast } from "@/hooks/use-toast";

interface Deal {
    id: string;
    title: string;
    value: number;
    status: string;
    created_at: string;
    expected_close_date: string | null;
    notes: string | null;
    currency: string;
    pipeline_column_id: string;
    contact: {
        id: string;
        name: string | null;
        whatsapp_number: string;
        profile_picture_url: string | null;
        email: string | null;
        notes: string | null;
    };
    deal_tags?: {
        id: string;
        deal_id: string;
        tag_id: string;
        tag: {
            id: string;
            name: string;
            color: string;
            user_id: string;
            created_at: string;
        };
    }[];
}

interface PipelineColumn {
    id: string;
    name: string;
    color: string;
    position: number;
    deals: Deal[];
}

interface ColumnMenuActionsProps {
    column: PipelineColumn;
    onColumnUpdated: () => void;
}

export const ColumnMenuActions = ({
    column,
    onColumnUpdated,
}: ColumnMenuActionsProps) => {
    const { user } = useAuth();
    const { toast } = useToast();
    const [isRenameDialogOpen, setIsRenameDialogOpen] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [newName, setNewName] = useState(column.name);
    const [isLoading, setIsLoading] = useState(false);

    const handleRename = async () => {
        if (!newName.trim()) {
            toast({
                title: "Nome inválido",
                description: "O nome da coluna não pode estar vazio.",
                variant: "destructive",
            });
            return;
        }

        setIsLoading(true);
        try {
            const { error } = await supabase
                .from("pipeline_columns")
                .update({ name: newName.trim() })
                .eq("id", column.id)
                .eq("user_id", user?.id);

            if (error) {
                console.error("Error renaming column:", error);
                toast({
                    title: "Erro ao renomear",
                    description: "Não foi possível renomear a coluna.",
                    variant: "destructive",
                });
                return;
            }

            toast({
                title: "Coluna renomeada",
                description: "A coluna foi renomeada com sucesso!",
            });

            setIsRenameDialogOpen(false);
            onColumnUpdated();
        } catch (error) {
            console.error("Error renaming column:", error);
            toast({
                title: "Erro inesperado",
                description: "Ocorreu um erro inesperado. Tente novamente.",
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async () => {
        if (column.deals.length > 0) {
            toast({
                title: "Não é possível excluir",
                description: "A coluna possui cards e não pode ser excluída.",
                variant: "destructive",
            });
            return;
        }

        setIsLoading(true);
        try {
            const { error } = await supabase
                .from("pipeline_columns")
                .delete()
                .eq("id", column.id)
                .eq("user_id", user?.id);

            if (error) {
                console.error("Error deleting column:", error);
                toast({
                    title: "Erro ao excluir",
                    description: "Não foi possível excluir a coluna.",
                    variant: "destructive",
                });
                return;
            }

            toast({
                title: "Coluna excluída",
                description: "A coluna foi excluída com sucesso!",
            });

            setIsDeleteDialogOpen(false);
            onColumnUpdated();
        } catch (error) {
            console.error("Error deleting column:", error);
            toast({
                title: "Erro inesperado",
                description: "Ocorreu um erro inesperado. Tente novamente.",
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm">
                        <MoreHorizontal className="w-4 h-4" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuItem
                        onClick={() => setIsRenameDialogOpen(true)}
                        className="cursor-pointer"
                    >
                        <Edit className="w-4 h-4 mr-2" />
                        Renomear
                    </DropdownMenuItem>
                    <DropdownMenuItem
                        onClick={() => setIsDeleteDialogOpen(true)}
                        className="text-destructive focus:text-destructive cursor-pointer"
                    >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Excluir
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            {/* Rename Dialog */}
            <Dialog
                open={isRenameDialogOpen}
                onOpenChange={setIsRenameDialogOpen}
            >
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Renomear coluna</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="name" className="text-right">
                                Nome
                            </Label>
                            <Input
                                id="name"
                                value={newName}
                                onChange={(e) => setNewName(e.target.value)}
                                className="col-span-3"
                                placeholder="Digite o nome da coluna"
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        handleRename();
                                    }
                                }}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsRenameDialogOpen(false)}
                            disabled={isLoading}
                        >
                            Cancelar
                        </Button>
                        <Button onClick={handleRename} disabled={isLoading}>
                            {isLoading ? "Salvando..." : "Salvar"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <AlertDialog
                open={isDeleteDialogOpen}
                onOpenChange={setIsDeleteDialogOpen}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Excluir coluna</AlertDialogTitle>
                        <AlertDialogDescription>
                            Tem certeza de que deseja excluir a coluna "
                            {column.name}"?
                            {column.deals.length > 0 && (
                                <span className="block mt-2 text-destructive font-medium">
                                    Esta coluna possui {column.deals.length}{" "}
                                    card(s) e não pode ser excluída.
                                </span>
                            )}
                            {column.deals.length === 0 && (
                                <span className="block mt-2">
                                    Esta ação não pode ser desfeita.
                                </span>
                            )}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isLoading}>
                            Cancelar
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete}
                            disabled={isLoading || column.deals.length > 0}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {isLoading ? "Excluindo..." : "Excluir"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
};
