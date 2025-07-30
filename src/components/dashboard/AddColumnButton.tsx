import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import { useToast } from "@/hooks/use-toast";

interface AddColumnButtonProps {
    onColumnAdded: () => void;
    columnsCount: number;
}

const COLUMN_COLORS = [
    "#3B82F6", // blue
    "#10B981", // green
    "#F59E0B", // yellow
    "#EF4444", // red
    "#8B5CF6", // purple
    "#F97316", // orange
    "#06B6D4", // cyan
    "#84CC16", // lime
    "#EC4899", // pink
    "#6B7280", // gray
];

export const AddColumnButton = ({
    onColumnAdded,
    columnsCount,
}: AddColumnButtonProps) => {
    const { user } = useAuth();
    const { toast } = useToast();
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [columnName, setColumnName] = useState("");
    const [selectedColor, setSelectedColor] = useState(COLUMN_COLORS[0]);
    const [isLoading, setIsLoading] = useState(false);

    const handleCreateColumn = async () => {
        if (!columnName.trim()) {
            toast({
                title: "Nome inválido",
                description: "O nome da coluna não pode estar vazio.",
                variant: "destructive",
            });
            return;
        }

        setIsLoading(true);
        try {
            const { error } = await supabase.from("pipeline_columns").insert({
                name: columnName.trim(),
                color: selectedColor,
                position: columnsCount,
                user_id: user?.id,
            });

            if (error) {
                console.error("Error creating column:", error);
                toast({
                    title: "Erro ao criar coluna",
                    description: "Não foi possível criar a coluna.",
                    variant: "destructive",
                });
                return;
            }

            toast({
                title: "Coluna criada",
                description: "A nova coluna foi criada com sucesso!",
            });

            setIsDialogOpen(false);
            setColumnName("");
            setSelectedColor(COLUMN_COLORS[0]);
            onColumnAdded();
        } catch (error) {
            console.error("Error creating column:", error);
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
            <div className="flex-shrink-0 w-80">
                <Card
                    className="border-dashed border-2 border-muted-foreground/30 hover:border-primary/50 transition-colors cursor-pointer"
                    onClick={() => setIsDialogOpen(true)}
                >
                    <CardContent className="p-8">
                        <div className="text-center text-muted-foreground">
                            <Plus className="w-8 h-8 mx-auto mb-3 opacity-60" />
                            <h3 className="font-medium mb-1">
                                Adicionar nova coluna
                            </h3>
                            <p className="text-sm">
                                Clique para criar uma nova etapa
                            </p>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Create Column Dialog */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Nova coluna</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="column-name" className="text-right">
                                Nome
                            </Label>
                            <Input
                                id="column-name"
                                value={columnName}
                                onChange={(e) => setColumnName(e.target.value)}
                                className="col-span-3"
                                placeholder="Digite o nome da coluna"
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        handleCreateColumn();
                                    }
                                }}
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label className="text-right">Cor</Label>
                            <div className="col-span-3 flex flex-wrap gap-2">
                                {COLUMN_COLORS.map((color) => (
                                    <button
                                        key={color}
                                        type="button"
                                        className={`w-8 h-8 rounded-full border-2 transition-all ${
                                            selectedColor === color
                                                ? "border-foreground scale-110"
                                                : "border-muted-foreground/30 hover:border-muted-foreground/60"
                                        }`}
                                        style={{ backgroundColor: color }}
                                        onClick={() => setSelectedColor(color)}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsDialogOpen(false)}
                            disabled={isLoading}
                        >
                            Cancelar
                        </Button>
                        <Button
                            onClick={handleCreateColumn}
                            disabled={isLoading}
                        >
                            {isLoading ? "Criando..." : "Criar coluna"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
};
