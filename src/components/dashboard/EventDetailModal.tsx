import React from "react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
    Clock,
    DollarSign,
    User,
    Phone,
    Edit,
    Trash2,
    FileText,
} from "lucide-react";

interface Deal {
    id: string;
    title: string;
    value: number | null;
    status: string;
    created_at: string;
    appointment_datetime: string | null;
    notes: string | null;
    contact_id: string;
    professional_id: string | null;
    service_id: string | null;
    contacts?: {
        name: string | null;
        whatsapp_number: string;
    };
    professionals?: {
        name: string;
    };
    services?: {
        name: string;
    };
}

interface EventDetailModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    event: Deal | null;
    onEdit: (deal: Deal) => void;
    onDelete: (deal: Deal) => void;
}

export const EventDetailModal = ({
    open,
    onOpenChange,
    event,
    onEdit,
    onDelete,
}: EventDetailModalProps) => {
    const formatCurrency = (value: number | null) => {
        if (!value) return "R$ 0,00";
        return new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL",
        }).format(value);
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case "won":
                return "bg-green-100 border-green-300 text-green-800";
            case "lost":
                return "bg-red-100 border-red-300 text-red-800";
            default:
                return "bg-blue-100 border-blue-300 text-blue-800";
        }
    };

    const getStatusLabel = (status: string) => {
        switch (status) {
            case "won":
                return "Ganho";
            case "lost":
                return "Perdido";
            default:
                return "Em Andamento";
        }
    };

    if (!event) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg max-h-[85vh] overflow-hidden">
                <DialogHeader className="pb-1">
                    <DialogTitle className="flex items-center gap-2 text-lg font-semibold">
                        Detalhes do Negócio
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4">
                    {/* Título e Status */}
                    <div className="flex items-center justify-between">
                        <h2 className="text-md font-medium text-foreground truncate">
                            {event.title}
                        </h2>
                        <Badge
                            className={`${getStatusColor(
                                event.status
                            )} text-xs`}
                        >
                            {getStatusLabel(event.status)}
                        </Badge>
                    </div>

                    {/* Informações principais em layout compacto */}
                    <div className="space-y-3 text-sm">
                        {/* Data e horário sempre aparece */}
                        <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-muted-foreground" />
                            <div>
                                {event.appointment_datetime ? (
                                    <>
                                        <span className="text-muted-foreground">
                                            {format(
                                                parseISO(
                                                    event.appointment_datetime
                                                ),
                                                "dd/MM/yyyy",
                                                { locale: ptBR }
                                            )}
                                        </span>
                                        <span className="ml-2 font-medium">
                                            {format(
                                                parseISO(
                                                    event.appointment_datetime
                                                ),
                                                "HH:mm",
                                                { locale: ptBR }
                                            )}
                                        </span>
                                    </>
                                ) : (
                                    <span className="text-muted-foreground opacity-50">
                                        Sem agendamento definido
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Valor sempre aparece */}
                        <div className="flex items-center gap-2">
                            <DollarSign className="w-4 h-4 text-green-600" />
                            {event.value ? (
                                <span className="text-sm font-semibold text-green-600">
                                    {formatCurrency(event.value)}
                                </span>
                            ) : (
                                <span className="text-muted-foreground opacity-50">
                                    Valor não definido
                                </span>
                            )}
                        </div>

                        {/* Contato sempre aparece */}
                        <div className="flex items-center gap-2">
                            <Phone className="w-4 h-4 text-muted-foreground" />
                            {event.contacts ? (
                                <div className="min-w-0">
                                    <span className="font-medium">
                                        {event.contacts.name || "Sem nome"}
                                    </span>
                                    <span className="text-muted-foreground ml-2">
                                        {event.contacts.whatsapp_number}
                                    </span>
                                </div>
                            ) : (
                                <span className="text-muted-foreground opacity-50">
                                    Contato não informado
                                </span>
                            )}
                        </div>

                        {/* Profissional sempre aparece */}
                        <div className="flex items-center gap-2">
                            <User className="w-4 h-4 text-muted-foreground" />
                            {event.professionals ? (
                                <span className="font-medium">
                                    {event.professionals.name}
                                </span>
                            ) : (
                                <span className="text-muted-foreground opacity-50">
                                    Profissional não atribuído
                                </span>
                            )}
                        </div>

                        {/* Serviço sempre aparece */}
                        <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-muted-foreground" />
                            {event.services ? (
                                <span className="font-medium">
                                    {event.services.name}
                                </span>
                            ) : (
                                <span className="text-muted-foreground opacity-50">
                                    Serviço não especificado
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Observações sempre aparece */}
                    <div className="space-y-2">
                        <p className="text-sm font-medium text-foreground">
                            Observações
                        </p>
                        <div className="bg-muted/30 rounded-md p-3">
                            {event.notes ? (
                                <p className="text-sm text-muted-foreground">
                                    {event.notes}
                                </p>
                            ) : (
                                <p className="text-sm text-muted-foreground opacity-50 italic">
                                    Nenhuma observação adicionada
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Ações */}
                    <div className="flex gap-2 pt-2">
                        <Button
                            onClick={() => onEdit(event)}
                            size="sm"
                            className="flex-1"
                        >
                            <Edit className="w-3 h-3 mr-1" />
                            Editar
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() => onDelete(event)}
                            size="sm"
                            className="flex-1"
                        >
                            <Trash2 className="w-3 h-3 mr-1" />
                            Excluir
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};
