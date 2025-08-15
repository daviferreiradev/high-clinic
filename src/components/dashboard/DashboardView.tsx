import { Button } from "@/components/ui/button";
import { Filter, Calendar } from "lucide-react";
import { KanbanBoard } from "./KanbanBoard";
import { Contact } from "@/types/dashboard";
import { memo } from "react";

interface DashboardViewProps {
    onOpenChat?: (contact: Contact) => void;
}

export const DashboardView = memo(({ onOpenChat }: DashboardViewProps) => {
    return (
        <div className="flex flex-col h-full">
            {/* Header fixo */}
            <div className="flex-shrink-0 p-8 pb-4">
                <div className="flex items-center justify-between flex-wrap gap-4">
                    <div className="min-w-0">
                        <h2 className="text-2xl font-semibold tracking-tight mb-1">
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
            </div>

            {/* Conteúdo que ocupa o resto da altura */}
            <div className="flex-1 px-8 pb-2 overflow-hidden">
                <KanbanBoard onOpenChat={onOpenChat} />
            </div>
        </div>
    );
});
