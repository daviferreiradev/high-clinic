import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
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
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
    Plus,
    TrendingUp,
    TrendingDown,
    Clock,
    DollarSign,
    Calendar,
    FileText,
    Edit2,
    Trash2,
    MoreVertical,
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Database } from "@/types/database.types";
import { DateTimePicker } from "@/components/ui/date-time-picker";

type Service = Database["public"]["Tables"]["services"]["Row"];
type Professional = Database["public"]["Tables"]["professionals"]["Row"];
type DealStatus = "open" | "won" | "lost";

interface Contact {
    id: string;
    name: string | null;
    whatsapp_number: string;
    profile_picture_url: string | null;
    created_at: string;
}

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

interface DealsPanelProps {
    contact: Contact;
    deals: Deal[];
    services: Service[];
    professionals: Professional[];
    onCreateDeal: (
        dealData: Omit<
            Deal,
            "id" | "contact_id" | "user_id" | "created_at" | "updated_at"
        >
    ) => void;
    onUpdateDeal: (
        dealId: string,
        dealData: Partial<
            Omit<
                Deal,
                "id" | "contact_id" | "user_id" | "created_at" | "updated_at"
            >
        >
    ) => void;
    onDeleteDeal: (dealId: string) => void;
}

export const DealsPanel = ({
    contact,
    deals,
    services,
    professionals,
    onCreateDeal,
    onUpdateDeal,
    onDeleteDeal,
}: DealsPanelProps) => {
    const [isNewDealOpen, setIsNewDealOpen] = useState(false);
    const [isEditDealOpen, setIsEditDealOpen] = useState(false);
    const [editingDeal, setEditingDeal] = useState<Deal | null>(null);
    const [newDeal, setNewDeal] = useState({
        title: "",
        value: "",
        status: "open" as DealStatus,
        notes: "",
        appointment_datetime: "",
        professional_id: "",
        service_id: "",
    });

    const handleCreateDeal = () => {
        if (!newDeal.title.trim() || !newDeal.value) return;

        const dealData = {
            title: newDeal.title.trim(),
            value: parseFloat(newDeal.value),
            status: newDeal.status,
            notes: newDeal.notes.trim() || null,
            appointment_datetime: newDeal.appointment_datetime || null,
            professional_id: newDeal.professional_id || null,
            service_id: newDeal.service_id || null,
        };

        onCreateDeal(dealData);

        // Reset form
        setNewDeal({
            title: "",
            value: "",
            status: "open",
            notes: "",
            appointment_datetime: "",
            professional_id: "",
            service_id: "",
        });
        setIsNewDealOpen(false);
    };

    const handleEditDeal = (deal: Deal) => {
        setEditingDeal(deal);
        setIsEditDealOpen(true);
    };

    const handleUpdateDeal = () => {
        if (!editingDeal) return;

        const updatedData: Partial<Deal> = {};

        // Só incluir campos que foram modificados
        if (editingDeal.title.trim())
            updatedData.title = editingDeal.title.trim();
        if (editingDeal.value !== undefined)
            updatedData.value = editingDeal.value;
        if (editingDeal.status) updatedData.status = editingDeal.status;
        if (editingDeal.notes !== undefined)
            updatedData.notes = editingDeal.notes?.trim() || null;
        if (editingDeal.appointment_datetime !== undefined)
            updatedData.appointment_datetime =
                editingDeal.appointment_datetime || null;
        if (editingDeal.professional_id !== undefined)
            updatedData.professional_id = editingDeal.professional_id || null;
        if (editingDeal.service_id !== undefined)
            updatedData.service_id = editingDeal.service_id || null;

        onUpdateDeal(editingDeal.id, updatedData);
        setIsEditDealOpen(false);
        setEditingDeal(null);
    };

    const handleDeleteDeal = (dealId: string) => {
        if (window.confirm("Tem certeza que deseja excluir este negócio?")) {
            onDeleteDeal(dealId);
        }
    };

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

    const openDeals = deals.filter((deal) => deal.status === "open");
    const wonDeals = deals.filter((deal) => deal.status === "won");
    const lostDeals = deals.filter((deal) => deal.status === "lost");

    const totalValue = deals.reduce((sum, deal) => sum + deal.value, 0);
    const wonValue = wonDeals.reduce((sum, deal) => sum + deal.value, 0);

    return (
        <div className="h-full flex flex-col">
            {/* Header do painel */}
            <div className="p-4 border-b border-border">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold">Negócios</h3>
                    <Dialog
                        open={isNewDealOpen}
                        onOpenChange={setIsNewDealOpen}
                    >
                        <DialogTrigger asChild>
                            <Button size="sm">
                                <Plus className="w-4 h-4" />
                                Novo Negócio
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                            <DialogHeader>
                                <DialogTitle>Criar Novo Negócio</DialogTitle>
                            </DialogHeader>
                            <div className="grid gap-4 py-4">
                                <div className="grid gap-2">
                                    <Label htmlFor="title">
                                        Título do Negócio
                                    </Label>
                                    <Input
                                        id="title"
                                        value={newDeal.title}
                                        onChange={(e) =>
                                            setNewDeal({
                                                ...newDeal,
                                                title: e.target.value,
                                            })
                                        }
                                        placeholder="Ex: Botox facial"
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="value">Valor (R$)</Label>
                                    <Input
                                        id="value"
                                        type="number"
                                        step="0.01"
                                        value={newDeal.value}
                                        onChange={(e) =>
                                            setNewDeal({
                                                ...newDeal,
                                                value: e.target.value,
                                            })
                                        }
                                        placeholder="0.00"
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="status">Status</Label>
                                    <Select
                                        value={newDeal.status}
                                        onValueChange={(value) =>
                                            setNewDeal({
                                                ...newDeal,
                                                status: value as DealStatus,
                                            })
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="open">
                                                Aberto
                                            </SelectItem>
                                            <SelectItem value="won">
                                                Ganho
                                            </SelectItem>
                                            <SelectItem value="lost">
                                                Perdido
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="service">Serviço</Label>
                                    <Select
                                        value={newDeal.service_id}
                                        onValueChange={(value) =>
                                            setNewDeal({
                                                ...newDeal,
                                                service_id: value,
                                            })
                                        }
                                        disabled={services.length === 0}
                                    >
                                        <SelectTrigger>
                                            <SelectValue
                                                placeholder={
                                                    services.length === 0
                                                        ? "Nenhum serviço cadastrado. Cadastre no menu 'Serviços'."
                                                        : "Selecione um serviço"
                                                }
                                            />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {services.length > 0 ? (
                                                [...services]
                                                    .sort((a, b) =>
                                                        a.name.localeCompare(
                                                            b.name
                                                        )
                                                    )
                                                    .map((service) => (
                                                        <SelectItem
                                                            key={service.id}
                                                            value={service.id}
                                                        >
                                                            {service.name}
                                                        </SelectItem>
                                                    ))
                                            ) : (
                                                <SelectItem
                                                    value="no-service"
                                                    disabled
                                                >
                                                    Nenhum serviço disponível
                                                </SelectItem>
                                            )}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="professional">
                                        Profissional
                                    </Label>
                                    <Select
                                        value={newDeal.professional_id}
                                        onValueChange={(value) =>
                                            setNewDeal({
                                                ...newDeal,
                                                professional_id: value,
                                            })
                                        }
                                        disabled={professionals.length === 0}
                                    >
                                        <SelectTrigger>
                                            <SelectValue
                                                placeholder={
                                                    professionals.length === 0
                                                        ? "Nenhum profissional cadastrado"
                                                        : "Selecione um profissional"
                                                }
                                            />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {professionals.length > 0 ? (
                                                [...professionals]
                                                    .sort((a, b) =>
                                                        a.name.localeCompare(
                                                            b.name
                                                        )
                                                    )
                                                    .map((professional) => (
                                                        <SelectItem
                                                            key={
                                                                professional.id
                                                            }
                                                            value={
                                                                professional.id
                                                            }
                                                        >
                                                            {professional.name}
                                                        </SelectItem>
                                                    ))
                                            ) : (
                                                <SelectItem
                                                    value="no-professional"
                                                    disabled
                                                >
                                                    Nenhum profissional
                                                    disponível
                                                </SelectItem>
                                            )}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="appointment_datetime">
                                        Data e Horário do Agendamento
                                    </Label>
                                    <DateTimePicker
                                        selected={newDeal.appointment_datetime ? new Date(newDeal.appointment_datetime) : null}
                                        onChange={(date) => {
                                            setNewDeal({
                                                ...newDeal,
                                                appointment_datetime: date ? date.toISOString() : "",
                                            });
                                        }}
                                        placeholder="Selecione data e horário"
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="notes">Observações</Label>
                                    <Textarea
                                        id="notes"
                                        value={newDeal.notes}
                                        onChange={(e) =>
                                            setNewDeal({
                                                ...newDeal,
                                                notes: e.target.value,
                                            })
                                        }
                                        placeholder="Informações adicionais..."
                                        rows={3}
                                    />
                                </div>
                            </div>
                            <div className="flex justify-end space-x-2">
                                <Button
                                    variant="outline"
                                    onClick={() => setIsNewDealOpen(false)}
                                >
                                    Cancelar
                                </Button>
                                <Button onClick={handleCreateDeal}>
                                    Criar Negócio
                                </Button>
                            </div>
                        </DialogContent>
                    </Dialog>

                    {/* Diálogo para editar deal */}
                    <Dialog
                        open={isEditDealOpen}
                        onOpenChange={setIsEditDealOpen}
                    >
                        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                            <DialogHeader>
                                <DialogTitle>Editar Negócio</DialogTitle>
                            </DialogHeader>
                            {editingDeal && (
                                <div className="grid gap-4 py-4">
                                    <div className="grid gap-2">
                                        <Label htmlFor="edit-title">
                                            Título do Negócio
                                        </Label>
                                        <Input
                                            id="edit-title"
                                            value={editingDeal.title}
                                            onChange={(e) =>
                                                setEditingDeal({
                                                    ...editingDeal,
                                                    title: e.target.value,
                                                })
                                            }
                                            placeholder="Ex: Botox facial"
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="edit-value">
                                            Valor (R$)
                                        </Label>
                                        <Input
                                            id="edit-value"
                                            type="number"
                                            step="0.01"
                                            value={editingDeal.value}
                                            onChange={(e) =>
                                                setEditingDeal({
                                                    ...editingDeal,
                                                    value:
                                                        parseFloat(
                                                            e.target.value
                                                        ) || 0,
                                                })
                                            }
                                            placeholder="0.00"
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="edit-status">
                                            Status
                                        </Label>
                                        <Select
                                            value={editingDeal.status}
                                            onValueChange={(value) =>
                                                setEditingDeal({
                                                    ...editingDeal,
                                                    status: value as DealStatus,
                                                })
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="open">
                                                    Aberto
                                                </SelectItem>
                                                <SelectItem value="won">
                                                    Ganho
                                                </SelectItem>
                                                <SelectItem value="lost">
                                                    Perdido
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="edit-service">
                                            Serviço
                                        </Label>
                                        <Select
                                            value={editingDeal.service_id || ""}
                                            onValueChange={(value) =>
                                                setEditingDeal({
                                                    ...editingDeal,
                                                    service_id: value || null,
                                                })
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Selecione um serviço" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {[...services]
                                                    .sort((a, b) =>
                                                        a.name.localeCompare(
                                                            b.name
                                                        )
                                                    )
                                                    .map((service) => (
                                                        <SelectItem
                                                            key={service.id}
                                                            value={service.id}
                                                        >
                                                            {service.name}
                                                        </SelectItem>
                                                    ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="edit-professional">
                                            Profissional
                                        </Label>
                                        <Select
                                            value={
                                                editingDeal.professional_id ||
                                                ""
                                            }
                                            onValueChange={(value) =>
                                                setEditingDeal({
                                                    ...editingDeal,
                                                    professional_id:
                                                        value || null,
                                                })
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Selecione um profissional" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {[...professionals]
                                                    .sort((a, b) =>
                                                        a.name.localeCompare(
                                                            b.name
                                                        )
                                                    )
                                                    .map((professional) => (
                                                        <SelectItem
                                                            key={
                                                                professional.id
                                                            }
                                                            value={
                                                                professional.id
                                                            }
                                                        >
                                                            {professional.name}
                                                        </SelectItem>
                                                    ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="edit-appointment_datetime">
                                            Data e Horário do Agendamento
                                        </Label>
                                        <DateTimePicker
                                            selected={editingDeal.appointment_datetime ? new Date(editingDeal.appointment_datetime) : null}
                                            onChange={(date) => {
                                                setEditingDeal({
                                                    ...editingDeal,
                                                    appointment_datetime: date ? date.toISOString() : null,
                                                });
                                            }}
                                            placeholder="Selecione data e horário"
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="edit-notes">
                                            Observações
                                        </Label>
                                        <Textarea
                                            id="edit-notes"
                                            value={editingDeal.notes || ""}
                                            onChange={(e) =>
                                                setEditingDeal({
                                                    ...editingDeal,
                                                    notes: e.target.value,
                                                })
                                            }
                                            placeholder="Informações adicionais..."
                                            rows={3}
                                        />
                                    </div>
                                </div>
                            )}
                            <div className="flex justify-end space-x-2">
                                <Button
                                    variant="outline"
                                    onClick={() => setIsEditDealOpen(false)}
                                >
                                    Cancelar
                                </Button>
                                <Button onClick={handleUpdateDeal}>
                                    Salvar Alterações
                                </Button>
                            </div>
                        </DialogContent>
                    </Dialog>
                </div>

                {/* Estatísticas rápidas */}
                <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="bg-muted/50 rounded-lg p-2">
                        <div className="flex items-center space-x-1">
                            <DollarSign className="w-3 h-3 text-green-500" />
                            <span className="text-xs text-muted-foreground">
                                Total
                            </span>
                        </div>
                        <p className="font-semibold text-sm">
                            {formatCurrency(totalValue)}
                        </p>
                    </div>
                    <div className="bg-muted/50 rounded-lg p-2">
                        <div className="flex items-center space-x-1">
                            <TrendingUp className="w-3 h-3 text-green-500" />
                            <span className="text-xs text-muted-foreground">
                                Ganhos
                            </span>
                        </div>
                        <p className="font-semibold text-sm">
                            {formatCurrency(wonValue)}
                        </p>
                    </div>
                </div>
            </div>

            {/* Lista de negócios */}
            <ScrollArea className="flex-1">
                <div className="p-4 space-y-4">
                    {deals.length === 0 ? (
                        <div className="text-center text-muted-foreground py-8">
                            <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
                            <p>Nenhum negócio ainda</p>
                            <p className="text-sm">
                                Crie o primeiro negócio para este contato
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Negócios Abertos */}
                            {openDeals.length > 0 && (
                                <div>
                                    <h4 className="text-sm font-medium mb-2 text-muted-foreground">
                                        Abertos ({openDeals.length})
                                    </h4>
                                    <div className="space-y-2">
                                        {openDeals.map((deal) => (
                                            <Card key={deal.id} className="p-3">
                                                <div className="flex items-start justify-between">
                                                    <div className="flex-1">
                                                        <div className="flex items-center space-x-2 mb-1">
                                                            {getStatusIcon(
                                                                deal.status
                                                            )}
                                                            <h5 className="font-medium text-sm">
                                                                {deal.title}
                                                            </h5>
                                                        </div>
                                                        <p className="text-sm font-semibold text-green-600">
                                                            {formatCurrency(
                                                                deal.value
                                                            )}
                                                        </p>
                                                        {deal.appointment_datetime && (
                                                            <div className="flex items-center space-x-1 mt-1">
                                                                <Calendar className="w-3 h-3 text-muted-foreground" />
                                                                <span className="text-xs text-muted-foreground">
                                                                    {format(
                                                                        new Date(
                                                                            deal.appointment_datetime
                                                                        ),
                                                                        "dd/MM/yyyy HH:mm"
                                                                    )}
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center space-x-2">
                                                        <Badge
                                                            className={getStatusColor(
                                                                deal.status
                                                            )}
                                                        >
                                                            {getStatusLabel(
                                                                deal.status
                                                            )}
                                                        </Badge>
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger
                                                                asChild
                                                            >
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
                                                                    onClick={() =>
                                                                        handleEditDeal(
                                                                            deal
                                                                        )
                                                                    }
                                                                    className="cursor-pointer"
                                                                >
                                                                    <Edit2 className="w-4 h-4 mr-2" />
                                                                    Editar
                                                                </DropdownMenuItem>
                                                                <DropdownMenuItem
                                                                    onClick={() =>
                                                                        handleDeleteDeal(
                                                                            deal.id
                                                                        )
                                                                    }
                                                                    className="text-red-600 cursor-pointer"
                                                                >
                                                                    <Trash2 className="w-4 h-4 mr-2" />
                                                                    Excluir
                                                                </DropdownMenuItem>
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    </div>
                                                </div>
                                                {deal.notes && (
                                                    <p className="text-xs text-muted-foreground mt-2">
                                                        {deal.notes}
                                                    </p>
                                                )}
                                            </Card>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Negócios Ganhos */}
                            {wonDeals.length > 0 && (
                                <>
                                    {openDeals.length > 0 && <Separator />}
                                    <div>
                                        <h4 className="text-sm font-medium mb-2 text-muted-foreground">
                                            Ganhos ({wonDeals.length})
                                        </h4>
                                        <div className="space-y-2">
                                            {wonDeals.map((deal) => (
                                                <Card
                                                    key={deal.id}
                                                    className="p-3"
                                                >
                                                    <div className="flex items-start justify-between">
                                                        <div className="flex-1">
                                                            <div className="flex items-center space-x-2 mb-1">
                                                                {getStatusIcon(
                                                                    deal.status
                                                                )}
                                                                <h5 className="font-medium text-sm">
                                                                    {deal.title}
                                                                </h5>
                                                            </div>
                                                            <p className="text-sm font-semibold text-green-600">
                                                                {formatCurrency(
                                                                    deal.value
                                                                )}
                                                            </p>
                                                        </div>
                                                        <div className="flex items-center space-x-2">
                                                            <Badge
                                                                className={getStatusColor(
                                                                    deal.status
                                                                )}
                                                            >
                                                                {getStatusLabel(
                                                                    deal.status
                                                                )}
                                                            </Badge>
                                                            <DropdownMenu>
                                                                <DropdownMenuTrigger
                                                                    asChild
                                                                >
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
                                                                        onClick={() =>
                                                                            handleEditDeal(
                                                                                deal
                                                                            )
                                                                        }
                                                                        className="cursor-pointer"
                                                                    >
                                                                        <Edit2 className="w-4 h-4 mr-2" />
                                                                        Editar
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuItem
                                                                        onClick={() =>
                                                                            handleDeleteDeal(
                                                                                deal.id
                                                                            )
                                                                        }
                                                                        className="text-red-600 cursor-pointer"
                                                                    >
                                                                        <Trash2 className="w-4 h-4 mr-2" />
                                                                        Excluir
                                                                    </DropdownMenuItem>
                                                                </DropdownMenuContent>
                                                            </DropdownMenu>
                                                        </div>
                                                    </div>
                                                    {deal.notes && (
                                                        <p className="text-xs text-muted-foreground mt-2">
                                                            {deal.notes}
                                                        </p>
                                                    )}
                                                </Card>
                                            ))}
                                        </div>
                                    </div>
                                </>
                            )}

                            {/* Negócios Perdidos */}
                            {lostDeals.length > 0 && (
                                <>
                                    {(openDeals.length > 0 ||
                                        wonDeals.length > 0) && <Separator />}
                                    <div>
                                        <h4 className="text-sm font-medium mb-2 text-muted-foreground">
                                            Perdidos ({lostDeals.length})
                                        </h4>
                                        <div className="space-y-2">
                                            {lostDeals.map((deal) => (
                                                <Card
                                                    key={deal.id}
                                                    className="p-3"
                                                >
                                                    <div className="flex items-start justify-between">
                                                        <div className="flex-1">
                                                            <div className="flex items-center space-x-2 mb-1">
                                                                {getStatusIcon(
                                                                    deal.status
                                                                )}
                                                                <h5 className="font-medium text-sm">
                                                                    {deal.title}
                                                                </h5>
                                                            </div>
                                                            <p className="text-sm font-semibold text-red-600">
                                                                {formatCurrency(
                                                                    deal.value
                                                                )}
                                                            </p>
                                                        </div>
                                                        <div className="flex items-center space-x-2">
                                                            <Badge
                                                                className={getStatusColor(
                                                                    deal.status
                                                                )}
                                                            >
                                                                {getStatusLabel(
                                                                    deal.status
                                                                )}
                                                            </Badge>
                                                            <DropdownMenu>
                                                                <DropdownMenuTrigger
                                                                    asChild
                                                                >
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
                                                                        onClick={() =>
                                                                            handleEditDeal(
                                                                                deal
                                                                            )
                                                                        }
                                                                        className="cursor-pointer"
                                                                    >
                                                                        <Edit2 className="w-4 h-4 mr-2" />
                                                                        Editar
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuItem
                                                                        onClick={() =>
                                                                            handleDeleteDeal(
                                                                                deal.id
                                                                            )
                                                                        }
                                                                        className="text-red-600 cursor-pointer"
                                                                    >
                                                                        <Trash2 className="w-4 h-4 mr-2" />
                                                                        Excluir
                                                                    </DropdownMenuItem>
                                                                </DropdownMenuContent>
                                                            </DropdownMenu>
                                                        </div>
                                                    </div>
                                                    {deal.notes && (
                                                        <p className="text-xs text-muted-foreground mt-2">
                                                            {deal.notes}
                                                        </p>
                                                    )}
                                                </Card>
                                            ))}
                                        </div>
                                    </div>
                                </>
                            )}
                        </>
                    )}
                </div>
            </ScrollArea>
        </div>
    );
};
