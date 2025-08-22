import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Plus, TrendingUp, Clock, DollarSign, FileText } from "lucide-react";
import { Database } from "@/types/database.types";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import { DealCard } from "./DealCard";
import { formatLocalDateTime } from "@/lib/date-time-utils";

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
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [newDeal, setNewDeal] = useState({
        title: "",
        value: "",
        status: "open" as DealStatus,
        notes: "",
        appointment_datetime: "",
        professional_id: "",
        service_id: "",
    });

    const validateNewDeal = (): boolean => {
        const newErrors: Record<string, string> = {};

        if (!newDeal.title.trim()) {
            newErrors.title = "Título é obrigatório";
        }

        if (!newDeal.value.trim() || parseFloat(newDeal.value) <= 0) {
            newErrors.value = "Valor deve ser maior que zero";
        }

        if (!newDeal.status) {
            newErrors.status = "Status é obrigatório";
        }

        if (!newDeal.service_id) {
            newErrors.service_id = "Serviço é obrigatório";
        }

        if (!newDeal.professional_id) {
            newErrors.professional_id = "Profissional é obrigatório";
        }

        if (!newDeal.appointment_datetime) {
            newErrors.appointment_datetime = "Data e horário são obrigatórios";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleCreateDeal = () => {
        if (!validateNewDeal()) {
            return;
        }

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
        setErrors({});
        setIsNewDealOpen(false);
    };

    const clearFieldError = (fieldName: string) => {
        if (errors[fieldName]) {
            setErrors((prev) => {
                const newErrors = { ...prev };
                delete newErrors[fieldName];
                return newErrors;
            });
        }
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
        onDeleteDeal(dealId);
    };

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL",
        }).format(value);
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
                                        Título do Negócio *
                                    </Label>
                                    <Input
                                        id="title"
                                        value={newDeal.title}
                                        onChange={(e) => {
                                            setNewDeal({
                                                ...newDeal,
                                                title: e.target.value,
                                            });
                                            clearFieldError("title");
                                        }}
                                        placeholder="Ex: Botox facial"
                                        className={
                                            errors.title ? "border-red-500" : ""
                                        }
                                    />
                                    {errors.title && (
                                        <p className="text-sm text-red-600">
                                            {errors.title}
                                        </p>
                                    )}
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="value">Valor (R$) *</Label>
                                    <Input
                                        id="value"
                                        type="number"
                                        step="0.01"
                                        min="0.01"
                                        value={newDeal.value}
                                        onChange={(e) => {
                                            setNewDeal({
                                                ...newDeal,
                                                value: e.target.value,
                                            });
                                            clearFieldError("value");
                                        }}
                                        placeholder="0.00"
                                        className={
                                            errors.value ? "border-red-500" : ""
                                        }
                                    />
                                    {errors.value && (
                                        <p className="text-sm text-red-600">
                                            {errors.value}
                                        </p>
                                    )}
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="status">Status *</Label>
                                    <Select
                                        value={newDeal.status}
                                        onValueChange={(value) => {
                                            setNewDeal({
                                                ...newDeal,
                                                status: value as DealStatus,
                                            });
                                            clearFieldError("status");
                                        }}
                                    >
                                        <SelectTrigger
                                            className={
                                                errors.status
                                                    ? "border-red-500"
                                                    : ""
                                            }
                                        >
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
                                    {errors.status && (
                                        <p className="text-sm text-red-600">
                                            {errors.status}
                                        </p>
                                    )}
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="service">Serviço *</Label>
                                    <Select
                                        value={newDeal.service_id}
                                        onValueChange={(value) => {
                                            setNewDeal({
                                                ...newDeal,
                                                service_id: value,
                                            });
                                            clearFieldError("service_id");
                                        }}
                                        disabled={services.length === 0}
                                    >
                                        <SelectTrigger
                                            className={
                                                errors.service_id
                                                    ? "border-red-500"
                                                    : ""
                                            }
                                        >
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
                                    {errors.service_id && (
                                        <p className="text-sm text-red-600">
                                            {errors.service_id}
                                        </p>
                                    )}
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="professional">
                                        Profissional *
                                    </Label>
                                    <Select
                                        value={newDeal.professional_id}
                                        onValueChange={(value) => {
                                            setNewDeal({
                                                ...newDeal,
                                                professional_id: value,
                                            });
                                            clearFieldError("professional_id");
                                        }}
                                        disabled={professionals.length === 0}
                                    >
                                        <SelectTrigger
                                            className={
                                                errors.professional_id
                                                    ? "border-red-500"
                                                    : ""
                                            }
                                        >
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
                                    {errors.professional_id && (
                                        <p className="text-sm text-red-600">
                                            {errors.professional_id}
                                        </p>
                                    )}
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="appointment_datetime">
                                        Data e Horário do Agendamento *
                                    </Label>
                                    <DateTimePicker
                                        selected={
                                            newDeal.appointment_datetime
                                                ? new Date(
                                                      newDeal.appointment_datetime
                                                  )
                                                : null
                                        }
                                        onChange={(date) => {
                                            setNewDeal({
                                                ...newDeal,
                                                appointment_datetime: date
                                                    ? formatLocalDateTime(date)
                                                    : "",
                                            });
                                            clearFieldError(
                                                "appointment_datetime"
                                            );
                                        }}
                                        placeholder="Selecione data e horário"
                                        className={
                                            errors.appointment_datetime
                                                ? "border-red-500"
                                                : ""
                                        }
                                    />
                                    {errors.appointment_datetime && (
                                        <p className="text-sm text-red-600">
                                            {errors.appointment_datetime}
                                        </p>
                                    )}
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
                                            selected={
                                                editingDeal.appointment_datetime
                                                    ? new Date(
                                                          editingDeal.appointment_datetime
                                                      )
                                                    : null
                                            }
                                            onChange={(date) => {
                                                setEditingDeal({
                                                    ...editingDeal,
                                                    appointment_datetime: date
                                                        ? formatLocalDateTime(
                                                              date
                                                          )
                                                        : null,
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
                                            <DealCard
                                                key={deal.id}
                                                deal={deal}
                                                services={services}
                                                professionals={professionals}
                                                onEdit={handleEditDeal}
                                                onDelete={handleDeleteDeal}
                                            />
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
                                                <DealCard
                                                    key={deal.id}
                                                    deal={deal}
                                                    services={services}
                                                    professionals={
                                                        professionals
                                                    }
                                                    onEdit={handleEditDeal}
                                                    onDelete={handleDeleteDeal}
                                                />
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
                                                <DealCard
                                                    key={deal.id}
                                                    deal={deal}
                                                    services={services}
                                                    professionals={
                                                        professionals
                                                    }
                                                    onEdit={handleEditDeal}
                                                    onDelete={handleDeleteDeal}
                                                />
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
