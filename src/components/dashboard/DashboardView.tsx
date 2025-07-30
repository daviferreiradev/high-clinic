import { Button } from "@/components/ui/button";
import { Filter, Calendar } from "lucide-react";
import { KanbanBoard } from "./KanbanBoard";

export const DashboardView = () => {
    return (
        <div className="space-y-6 min-w-0">
            <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="min-w-0">
                    <h2 className="text-3xl font-bold tracking-tight">
                        Pipeline de Vendas
                    </h2>
                    <p className="text-muted-foreground">
                        Gerencie seus leads e acompanhe o progresso dos seus
                        negócios
                    </p>
                </div>
                <div className="flex items-center space-x-2 flex-shrink-0">
                    <Button variant="outline" size="sm">
                        <Filter className="w-4 h-4 mr-2" />
                        Filtrar
                    </Button>
                    <Button variant="outline" size="sm">
                        <Calendar className="w-4 h-4 mr-2" />
                        Período
                    </Button>
                </div>
            </div>

            <div className="min-w-0">
                <KanbanBoard />
            </div>
        </div>
    );
};
