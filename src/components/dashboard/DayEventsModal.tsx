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
    Plus,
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

interface DayEventsModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    date: Date | null;
    events: Deal[];
    onCreateNew: () => void;
    onEditEvent: (deal: Deal) => void;
    onDeleteEvent: (deal: Deal) => void;
}

export const DayEventsModal = ({
    open,
    onOpenChange,
    date,
    events,
    onCreateNew,
    onEditEvent,
    onDeleteEvent,
}: DayEventsModalProps) => {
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

    if (!date) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-5xl max-h-[85vh] flex flex-col">
                <DialogHeader className="pb-3 shrink-0">
                    <DialogTitle className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <span className="text-lg font-semibold">
                                {format(date, "dd 'de' MMMM 'de' yyyy", {
                                    locale: ptBR,
                                })}
                            </span>
                            <Badge variant="secondary" className="text-xs ml-2">
                                {events.length} negócio(s)
                            </Badge>
                        </div>
                        <Button
                            onClick={onCreateNew}
                            className="h-10 px-5 font-medium mr-6"
                        >
                            <Plus className="w-4 h-4" />
                            Novo Negócio
                        </Button>
                    </DialogTitle>
                </DialogHeader>

                <div
                    className="flex-1 overflow-y-auto overflow-x-hidden"
                    style={{ maxHeight: "calc(85vh - 120px)" }}
                >
                    <div className="space-y-3 pr-4">
                        {events.length === 0 ? (
                            <div className="text-center py-16 text-muted-foreground">
                                <Clock className="w-12 h-12 mx-auto mb-3 opacity-30" />
                                <p className="text-sm">
                                    Nenhum negócio para esta data
                                </p>
                            </div>
                        ) : (
                            <>
                                {events
                                    .sort((a, b) => {
                                        const timeA = a.appointment_datetime
                                            ? parseISO(a.appointment_datetime)
                                            : parseISO(a.created_at);
                                        const timeB = b.appointment_datetime
                                            ? parseISO(b.appointment_datetime)
                                            : parseISO(b.created_at);
                                        return (
                                            timeA.getTime() - timeB.getTime()
                                        );
                                    })
                                    .map((event) => (
                                        <div
                                            key={event.id}
                                            className="border rounded-md p-4 hover:bg-muted/30 transition-colors"
                                        >
                                            <div className="flex items-start justify-between mb-3">
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <h3 className="font-medium text-foreground truncate">
                                                            {event.title}
                                                        </h3>
                                                        <Badge
                                                            className={`text-xs ${getStatusColor(
                                                                event.status
                                                            )}`}
                                                        >
                                                            {getStatusLabel(
                                                                event.status
                                                            )}
                                                        </Badge>
                                                    </div>
                                                </div>
                                                <div className="flex gap-1 ml-2">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() =>
                                                            onEditEvent(event)
                                                        }
                                                        className="h-7 w-7 p-0"
                                                    >
                                                        <Edit className="w-3 h-3" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() =>
                                                            onDeleteEvent(event)
                                                        }
                                                        className="h-7 w-7 p-0 text-red-600 hover:text-red-700"
                                                    >
                                                        <Trash2 className="w-3 h-3" />
                                                    </Button>
                                                </div>
                                            </div>

                                            <div className="space-y-2 text-sm">
                                                {/* Primeira linha: Data/Hora e Valor */}
                                                <div className="grid grid-cols-2 gap-3">
                                                    {event.appointment_datetime ? (
                                                        <div className="flex items-center gap-1.5">
                                                            <Clock className="w-3 h-3 text-muted-foreground" />
                                                            <span className="text-muted-foreground">
                                                                {format(
                                                                    parseISO(
                                                                        event.appointment_datetime
                                                                    ),
                                                                    "dd/MM/yyyy HH:mm",
                                                                    {
                                                                        locale: ptBR,
                                                                    }
                                                                )}
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <div className="flex items-center gap-1.5">
                                                            <Clock className="w-3 h-3 text-muted-foreground opacity-50" />
                                                            <span className="text-muted-foreground opacity-50">
                                                                Sem agendamento
                                                            </span>
                                                        </div>
                                                    )}

                                                    {event.value ? (
                                                        <div className="flex items-center gap-1.5">
                                                            <DollarSign className="w-3 h-3 text-green-600" />
                                                            <span className="font-medium text-green-600 truncate">
                                                                {formatCurrency(
                                                                    event.value
                                                                )}
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <div className="flex items-center gap-1.5">
                                                            <DollarSign className="w-3 h-3 text-muted-foreground opacity-50" />
                                                            <span className="text-muted-foreground opacity-50">
                                                                Sem valor
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Segunda linha: Contato e Profissional */}
                                                <div className="grid grid-cols-2 gap-3">
                                                    {event.contacts ? (
                                                        <div className="flex items-center gap-1.5">
                                                            <Phone className="w-3 h-3 text-muted-foreground" />
                                                            <span className="text-muted-foreground truncate">
                                                                {event.contacts
                                                                    .name ||
                                                                    event
                                                                        .contacts
                                                                        .whatsapp_number}
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <div className="flex items-center gap-1.5">
                                                            <Phone className="w-3 h-3 text-muted-foreground opacity-50" />
                                                            <span className="text-muted-foreground opacity-50">
                                                                Sem contato
                                                            </span>
                                                        </div>
                                                    )}

                                                    {event.professionals ? (
                                                        <div className="flex items-center gap-1.5">
                                                            <User className="w-3 h-3 text-muted-foreground" />
                                                            <span className="text-muted-foreground truncate">
                                                                {
                                                                    event
                                                                        .professionals
                                                                        .name
                                                                }
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <div className="flex items-center gap-1.5">
                                                            <User className="w-3 h-3 text-muted-foreground opacity-50" />
                                                            <span className="text-muted-foreground opacity-50">
                                                                Sem profissional
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Terceira linha: Serviço (linha completa) */}
                                                {event.services ? (
                                                    <div className="flex items-center gap-1.5">
                                                        <FileText className="w-3 h-3 text-muted-foreground" />
                                                        <span className="text-muted-foreground truncate">
                                                            {
                                                                event.services
                                                                    .name
                                                            }
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center gap-1.5">
                                                        <FileText className="w-3 h-3 text-muted-foreground opacity-50" />
                                                        <span className="text-muted-foreground opacity-50">
                                                            Sem serviço
                                                        </span>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Observações sempre aparecem */}
                                            <div className="mt-2 text-xs">
                                                {event.notes ? (
                                                    <p className="text-muted-foreground line-clamp-2 bg-muted/30 p-2 rounded text-xs">
                                                        {event.notes}
                                                    </p>
                                                ) : (
                                                    <p className="text-muted-foreground opacity-50 italic text-xs">
                                                        Sem observações
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                            </>
                        )}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};
