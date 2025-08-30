import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    TrendingUp,
    TrendingDown,
    Clock,
    Calendar,
    User,
    Briefcase,
    Edit2,
    Trash2,
    MoreVertical,
} from "lucide-react";
import { format } from "date-fns";
import { Database } from "@/types/database.types";

type Service = Database["public"]["Tables"]["services"]["Row"];
type Professional = Database["public"]["Tables"]["professionals"]["Row"];
type DealStatus = "open" | "won" | "lost";

interface Deal {
    id: string;
    title: string;
    value: number;
    status: DealStatus;
    notes: string | null;
    appointment_datetime: string | null;
    contact_id: string;
    user_id: string;
    professional_id: string | null;
    service_id: string | null;
    created_at: string;
    updated_at: string;
}

interface DealCardProps {
    deal: Deal;
    services: Service[];
    professionals: Professional[];
    onEdit: (deal: Deal) => void;
    onDelete: (dealId: string) => void;
}

export const DealCard = ({
    deal,
    services,
    professionals,
    onEdit,
    onDelete,
}: DealCardProps) => {
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL",
        }).format(value);
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case "won":
                return <TrendingUp className="w-4 h-4 text-green-500" />;
            case "lost":
                return <TrendingDown className="w-4 h-4 text-red-500" />;
            default:
                return <Clock className="w-4 h-4 text-yellow-500" />;
        }
    };

    const getStatusLabel = (status: string) => {
        switch (status) {
            case "won":
                return "Ganho";
            case "lost":
                return "Perdido";
            default:
                return "Aberto";
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case "won":
                return "bg-green-100 text-green-800 hover:bg-green-200";
            case "lost":
                return "bg-red-100 text-red-800 hover:bg-red-200";
            default:
                return "bg-yellow-100 text-yellow-800 hover:bg-yellow-200";
        }
    };

    const getValueColor = (status: string) => {
        switch (status) {
            case "won":
                return "text-green-600";
            case "lost":
                return "text-red-600";
            default:
                return "text-green-600";
        }
    };

    const getServiceName = (serviceId: string | null) => {
        if (!serviceId) return null;
        const service = services.find((s) => s.id === serviceId);
        return service?.name || null;
    };

    const getProfessionalName = (professionalId: string | null) => {
        if (!professionalId) return null;
        const professional = professionals.find((p) => p.id === professionalId);
        return professional?.name || null;
    };

    const handleDelete = () => {
        setIsDeleteModalOpen(true);
    };

    const confirmDelete = () => {
        onDelete(deal.id);
        setIsDeleteModalOpen(false);
    };

    const cancelDelete = () => {
        setIsDeleteModalOpen(false);
    };

    return (
        <Card className="p-3">
            <div className="flex items-start justify-between">
                <div className="flex-1 space-y-2">
                    {/* Título e Status Icon */}
                    <div className="flex items-center space-x-2">
                        {getStatusIcon(deal.status)}
                        <h5 className="font-medium text-sm">{deal.title}</h5>
                    </div>

                    {/* Valor */}
                    <p
                        className={`text-sm font-semibold ${getValueColor(
                            deal.status
                        )}`}
                    >
                        {formatCurrency(deal.value)}
                    </p>

                    {/* Serviço, Profissional e Data/Horário em linha */}
                    {(getServiceName(deal.service_id) ||
                        getProfessionalName(deal.professional_id) ||
                        deal.appointment_datetime) && (
                        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                            {/* Serviço */}
                            {getServiceName(deal.service_id) && (
                                <div className="flex items-center space-x-1">
                                    <Briefcase className="w-3 h-3 text-muted-foreground" />
                                    <span className="text-xs text-muted-foreground">
                                        {getServiceName(deal.service_id)}
                                    </span>
                                </div>
                            )}

                            {/* Profissional */}
                            {getProfessionalName(deal.professional_id) && (
                                <div className="flex items-center space-x-1">
                                    <User className="w-3 h-3 text-muted-foreground" />
                                    <span className="text-xs text-muted-foreground">
                                        {getProfessionalName(
                                            deal.professional_id
                                        )}
                                    </span>
                                </div>
                            )}

                            {/* Data e Horário do Agendamento */}
                            {deal.appointment_datetime && (
                                <div className="flex items-center space-x-1">
                                    <Calendar className="w-3 h-3 text-muted-foreground" />
                                    <span className="text-xs text-muted-foreground">
                                        {format(
                                            new Date(deal.appointment_datetime),
                                            "dd/MM/yyyy HH:mm"
                                        )}
                                    </span>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Observações */}
                    {deal.notes && (
                        <div className="flex text-xs text-muted-foreground mt-2">
                            <p className="font-semibold mr-1">Observação:</p>
                            <p>{deal.notes}</p>
                        </div>
                    )}
                </div>

                {/* Actions */}
                <div className="flex items-center space-x-2">
                    <Badge className={getStatusColor(deal.status)}>
                        {getStatusLabel(deal.status)}
                    </Badge>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0"
                            >
                                <MoreVertical className="w-4 h-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem
                                onClick={() => onEdit(deal)}
                                className="cursor-pointer"
                            >
                                <Edit2 className="w-4 h-4 mr-2" />
                                Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                onClick={handleDelete}
                                className="text-red-600 cursor-pointer"
                            >
                                <Trash2 className="w-4 h-4 mr-2" />
                                Excluir
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>

            {/* Modal de Confirmação de Exclusão */}
            <Dialog
                open={isDeleteModalOpen}
                onOpenChange={setIsDeleteModalOpen}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="mb-2">Confirmar Exclusão</DialogTitle>
                        <DialogDescription>
                            Tem certeza que deseja excluir o negócio "
                            {deal.title}"?
                            <br />
                            <strong>Esta ação não pode ser desfeita.</strong>
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={cancelDelete}>
                            Cancelar
                        </Button>
                        <Button variant="destructive" onClick={confirmDelete}>
                            Excluir
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </Card>
    );
};
