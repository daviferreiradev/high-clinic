import { memo } from "react";
import {
    useSortable,
    SortableContext,
    verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useDroppable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MessageSquare } from "lucide-react";
import { ColumnMenuActions } from "./ColumnMenuActions";
import { DraggableCard } from "./DraggableCard";
import { PipelineColumn, Contact } from "@/types/dashboard";

interface SortableColumnProps {
    column: PipelineColumn;
    onOpenChat?: (contact: Contact) => void;
    onContactDetails: (contact: Contact) => void;
    onColumnUpdated: () => void;
    formatCurrency: (value: number) => string;
    getContactInitials: (name: string) => string;
    formatWhatsAppNumber: (number: string) => string;
}

export const SortableColumn = memo(
    ({
        column,
        onOpenChat,
        onContactDetails,
        onColumnUpdated,
        formatCurrency,
        getContactInitials,
        formatWhatsAppNumber,
    }: SortableColumnProps) => {
        const {
            attributes,
            listeners,
            setNodeRef,
            transform,
            transition,
            isDragging,
        } = useSortable({ id: column.id });

        const { setNodeRef: setDroppableRef, isOver } = useDroppable({
            id: column.id,
        });

        const style = {
            transform: CSS.Transform.toString(transform),
            transition,
            opacity: isDragging ? 0.5 : 1,
        };

        const getEmptyStateText = () => {
            if (isOver) return "Solte o card aqui";
            if (column.name === "Novo Lead" || column.position === 0) {
                return "Nenhum contato/lead";
            }
            return "Nenhum deal nesta etapa";
        };

        const getEmptyStateSubtext = () => {
            if (column.name === "Novo Lead" || column.position === 0) {
                return "Contatos aparecerão aqui";
            }
            return "Arraste cards aqui";
        };

        return (
            <div
                ref={(node) => {
                    setNodeRef(node);
                    setDroppableRef(node);
                }}
                style={style}
                className={`flex-shrink-0 w-80 h-full flex flex-col transition-colors ${
                    isOver ? "bg-primary/5" : ""
                }`}
            >
                <div className="flex flex-col h-full space-y-4">
                    {/* Column Header */}
                    <div
                        className="cursor-grab active:cursor-grabbing"
                        {...attributes}
                        {...listeners}
                    >
                        <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center space-x-2">
                                <div
                                    className="w-3 h-3 rounded-full"
                                    style={{
                                        backgroundColor: column.color,
                                    }}
                                />
                                <h3 className="font-semibold text-lg">
                                    {column.name}
                                </h3>
                                <Badge variant="secondary" className="text-xs">
                                    {column.deals.length}
                                </Badge>
                            </div>
                            <button
                                onClick={(e) => e.stopPropagation()}
                                className="focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded"
                            >
                                <ColumnMenuActions
                                    column={column}
                                    onColumnUpdated={onColumnUpdated}
                                />
                            </button>
                        </div>
                        {/* Show column total value below the title */}
                        <div
                            className={`text-sm font-medium ml-5 ${
                                column.totalValue && column.totalValue > 0
                                    ? "text-green-600"
                                    : "text-gray-400"
                            }`}
                        >
                            {formatCurrency(column.totalValue || 0)}
                        </div>
                    </div>

                    {/* Column Content */}
                    <div
                        className={`space-y-3 flex-1 p-3 rounded-lg border-2 border-dashed transition-all overflow-y-auto ${
                            isOver
                                ? "border-primary bg-primary/10"
                                : "border-transparent hover:border-muted-foreground/20"
                        }`}
                    >
                        <SortableContext
                            items={column.deals.map((deal) => deal.id)}
                            strategy={verticalListSortingStrategy}
                        >
                            {column.deals.map((deal) => (
                                <DraggableCard
                                    key={deal.id}
                                    deal={deal}
                                    onOpenChat={onOpenChat}
                                    onContactDetails={onContactDetails}
                                    formatCurrency={formatCurrency}
                                    getContactInitials={getContactInitials}
                                    formatWhatsAppNumber={formatWhatsAppNumber}
                                />
                            ))}
                        </SortableContext>

                        {/* Placeholder when column is empty */}
                        {column.deals.length === 0 && (
                            <Card
                                className={`border-dashed border-2 transition-colors ${
                                    isOver
                                        ? "border-primary bg-primary/5"
                                        : "border-muted-foreground/20"
                                }`}
                            >
                                <CardContent className="p-4">
                                    <div className="text-center text-muted-foreground py-8">
                                        <MessageSquare className="w-6 h-6 mx-auto mb-2 opacity-50" />
                                        <p className="text-sm">
                                            {getEmptyStateText()}
                                        </p>
                                        <p className="text-xs mt-1">
                                            {getEmptyStateSubtext()}
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </div>
            </div>
        );
    }
);

SortableColumn.displayName = "SortableColumn";
