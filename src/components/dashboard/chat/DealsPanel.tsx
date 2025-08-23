import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
    AlertCircle,
    CalendarPlus,
    Loader2,
} from "lucide-react";
import { format } from "date-fns";
import { Database } from "@/types/database.types";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import { TimePicker } from "@/components/ui/time-picker";
import { DealCard } from "./DealCard";
import { formatLocalDateTime } from "@/lib/date-time-utils";
import { useAuth } from "@/components/auth/AuthProvider";
import { useToast } from "@/hooks/use-toast";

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
    const { user } = useAuth();
    const { toast } = useToast();

    const [isNewDealOpen, setIsNewDealOpen] = useState(false);
    const [isEditDealOpen, setIsEditDealOpen] = useState(false);
    const [editingDeal, setEditingDeal] = useState<Deal | null>(null);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [createCalendarEvent, setCreateCalendarEvent] = useState(false);
    const [isCreatingEvent, setIsCreatingEvent] = useState(false);

    const [newDeal, setNewDeal] = useState({
        title: "",
        value: "",
        status: "open" as DealStatus,
        notes: "",
        appointment_datetime: "",
        professional_id: "",
        event_start_time: null as Date | null,
        event_end_time: null as Date | null,
        pipeline_column_id: null,
        service_id: "",
    });

    // Automatically set start time when appointment datetime changes
    useEffect(() => {
        if (newDeal.appointment_datetime && !newDeal.event_start_time) {
            const appointmentDate = new Date(newDeal.appointment_datetime);
            // Create a new Date with the same time for the TimePicker
            const startTime = new Date();
            startTime.setHours(appointmentDate.getHours(), appointmentDate.getMinutes(), 0, 0);
            
            setNewDeal(prevDeal => ({
                ...prevDeal,
                event_start_time: startTime
            }));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [newDeal.appointment_datetime]);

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

        // Validações específicas para evento no Google Calendar
        if (createCalendarEvent) {
            if (!newDeal.event_start_time) {
                newErrors.event_start_time = "Horário de início é obrigatório para criar evento";
            }
            
            if (!newDeal.event_end_time) {
                newErrors.event_end_time = "Horário de término é obrigatório para criar evento";
            }

            // Validar se o horário de término é posterior ao de início
            if (newDeal.event_start_time && newDeal.event_end_time) {
                const startTime = newDeal.event_start_time.getTime();
                const endTime = newDeal.event_end_time.getTime();
                
                if (endTime <= startTime) {
                    newErrors.event_end_time = "Horário de término deve ser posterior ao de início";
                }
            }
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleCreateDeal = async () => {
        if (!validateNewDeal()) {
            return;
        }

        setIsCreatingEvent(
            createCalendarEvent &&
                !!newDeal.appointment_datetime &&
                !!newDeal.event_start_time &&
                !!newDeal.event_end_time
        );

        const dealData = {
            title: newDeal.title.trim(),
            value: parseFloat(newDeal.value),
            status: newDeal.status,
            notes: newDeal.notes.trim() || null,
            appointment_datetime: newDeal.appointment_datetime || null,
            professional_id: newDeal.professional_id || null,
            service_id: newDeal.service_id || null,
        };

        try {
            // Create the deal first
            onCreateDeal(dealData);

            // If calendar event is requested and we have the required fields
            if (
                createCalendarEvent &&
                newDeal.appointment_datetime &&
                newDeal.event_start_time &&
                newDeal.event_end_time &&
                user
            ) {
                await createGoogleCalendarEvent();
            }

            // Reset form
            setNewDeal({
                title: "",
                value: "",
                status: "open",
                notes: "",
                appointment_datetime: "",
                professional_id: "",
                event_start_time: null,
                event_end_time: null,
                pipeline_column_id: null,
                service_id: "",
            });
            setCreateCalendarEvent(false);
            setIsNewDealOpen(false);
        } catch (error) {
            console.error("Error creating deal:", error);
        } finally {
            setIsCreatingEvent(false);
        }
    };

    const createGoogleCalendarEvent = async () => {
        if (!user || !newDeal.appointment_datetime || !newDeal.event_start_time || !newDeal.event_end_time)
            return;

        try {
            // Extract date from appointment_datetime for event scheduling
            const appointmentDate = new Date(newDeal.appointment_datetime);
            const dateString = appointmentDate.toISOString().split('T')[0]; // YYYY-MM-DD

            // Format time from Date object to HH:mm
            const startTimeString = newDeal.event_start_time.toLocaleTimeString('en-US', { 
                hour12: false, 
                hour: '2-digit', 
                minute: '2-digit' 
            });
            
            const endTimeString = newDeal.event_end_time.toLocaleTimeString('en-US', { 
                hour12: false, 
                hour: '2-digit', 
                minute: '2-digit' 
            });
            
            const startDateTime = `${dateString}T${startTimeString}:00`;
            const endDateTime = `${dateString}T${endTimeString}:00`;

            const eventData = {
                title: `${newDeal.title} - ${
                    contact.name || contact.whatsapp_number
                }`,
                description: `Negócio: ${newDeal.title}\nCliente: ${
                    contact.name || "Sem nome"
                }\nTelefone: ${contact.whatsapp_number}\nValor: R$ ${
                    newDeal.value
                }\n\nObservações:\n${newDeal.notes || "Nenhuma observação"}`,
                start: {
                    dateTime: startDateTime,
                    timeZone: "America/Sao_Paulo",
                },
                end: {
                    dateTime: endDateTime,
                    timeZone: "America/Sao_Paulo",
                },
                tenant_id: user.id,
            };

            const webhookUrl = import.meta.env.VITE_N8N_WEBHOOK_CREATE_EVENT;
            if (!webhookUrl) {
                throw new Error("Webhook URL não configurada");
            }

            const response = await fetch(webhookUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(eventData),
            });

            if (!response.ok) {
                throw new Error("Erro ao criar evento no calendário");
            }

            toast({
                title: "Evento criado no Google Calendar!",
                description: "O evento foi adicionado ao seu calendário.",
            });
        } catch (error) {
            console.error("Error creating calendar event:", error);
            toast({
                title: "Erro ao criar evento",
                description:
                    "Não foi possível criar o evento no Google Calendar. Verifique se sua conta está conectada.",
                variant: "destructive",
            });
        }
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
                                    <Label htmlFor="value">Valor *</Label>
                                    <Input
                                        id="value"
                                        type="number"
                                        value={newDeal.value}
                                        onChange={(e) => {
                                            setNewDeal({
                                                ...newDeal,
                                                value: e.target.value,
                                            });
                                            clearFieldError("value");
                                        }}
                                        placeholder="0,00"
                                        step="0.01"
                                        min="0"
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
                                    >
                                        <SelectTrigger
                                            className={
                                                errors.service_id
                                                    ? "border-red-500"
                                                    : ""
                                            }
                                        >
                                            <SelectValue placeholder="Selecione um serviço" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {services.length > 0 ? (
                                                services
                                                    .sort((a, b) =>
                                                        (a.name || "").localeCompare(
                                                            b.name || ""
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
                                    >
                                        <SelectTrigger
                                            className={
                                                errors.professional_id
                                                    ? "border-red-500"
                                                    : ""
                                            }
                                        >
                                            <SelectValue placeholder="Selecione um profissional" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {professionals.length > 0 ? (
                                                professionals
                                                    .sort((a, b) =>
                                                        (a.name || "").localeCompare(
                                                            b.name || ""
                                                        )
                                                    )
                                                    .map((professional) => (
                                                        <SelectItem
                                                            key={professional.id}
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
                                        Data e Horário *
                                    </Label>
                                    <DateTimePicker
                                        selected={newDeal.appointment_datetime ? new Date(newDeal.appointment_datetime) : null}
                                        onChange={(date) => {
                                            setNewDeal({
                                                ...newDeal,
                                                appointment_datetime: date?.toISOString() || "",
                                            });
                                            clearFieldError("appointment_datetime");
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
                                        placeholder="Observações adicionais sobre o negócio..."
                                        rows={3}
                                    />
                                </div>

                                {/* Calendar Event Section */}
                                <Separator />

                                <div className="space-y-4">
                                    <div className="flex items-center space-x-2">
                                        <Checkbox
                                            id="create-event"
                                            checked={createCalendarEvent}
                                            onCheckedChange={(checked) =>
                                                setCreateCalendarEvent(
                                                    !!checked
                                                )
                                            }
                                        />
                                        <div className="grid gap-1 leading-none">
                                            <Label
                                                htmlFor="create-event"
                                                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                                            >
                                                <span className="flex items-center gap-2">
                                                    <CalendarPlus className="w-4 h-4" />
                                                    Criar evento no Google
                                                    Calendar
                                                </span>
                                            </Label>
                                            <p className="text-xs text-muted-foreground">
                                                Adiciona automaticamente o
                                                agendamento ao seu calendário
                                            </p>
                                        </div>
                                    </div>

                                    {createCalendarEvent && (
                                        <div className="space-y-4 p-4 bg-muted/30 rounded-lg">
                                            <Alert>
                                                <AlertCircle className="h-4 w-4" />
                                                <AlertDescription>
                                                    Para criar eventos no
                                                    calendário, certifique-se de
                                                    que sua conta Google esteja
                                                    conectada em{" "}
                                                    <strong>
                                                        Configurações &gt;
                                                        Google Calendar
                                                    </strong>
                                                    .
                                                </AlertDescription>
                                            </Alert>

                                            <div className="grid gap-2">
                                                <Label htmlFor="event_start_time">
                                                    Horário de início {createCalendarEvent && <span className="text-red-500">*</span>}
                                                </Label>
                                                <TimePicker
                                                    id="event_start_time"
                                                    selected={newDeal.event_start_time}
                                                    onChange={(time) => {
                                                        setNewDeal({
                                                            ...newDeal,
                                                            event_start_time: time,
                                                        });
                                                        clearFieldError("event_start_time");
                                                    }}
                                                    placeholder="Selecione horário de início"
                                                    className={
                                                        errors.event_start_time ? "border-red-500" : ""
                                                    }
                                                />
                                                {errors.event_start_time && (
                                                    <p className="text-sm text-red-600">
                                                        {errors.event_start_time}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="grid gap-2">
                                                <Label htmlFor="event_end_time">
                                                    Horário de término {createCalendarEvent && <span className="text-red-500">*</span>}
                                                    {!createCalendarEvent && (
                                                        <span className="text-xs text-muted-foreground ml-1">
                                                            (opcional - padrão: 1 hora)
                                                        </span>
                                                    )}
                                                </Label>
                                                <TimePicker
                                                    id="event_end_time"
                                                    selected={newDeal.event_end_time}
                                                    onChange={(time) => {
                                                        setNewDeal({
                                                            ...newDeal,
                                                            event_end_time: time,
                                                        });
                                                        clearFieldError("event_end_time");
                                                    }}
                                                    placeholder="Selecione horário de término"
                                                    className={
                                                        errors.event_end_time ? "border-red-500" : ""
                                                    }
                                                />
                                                {errors.event_end_time && (
                                                    <p className="text-sm text-red-600">
                                                        {errors.event_end_time}
                                                    </p>
                                                )}
                                            </div>

                                            {createCalendarEvent && (!newDeal.appointment_datetime ||
                                                !newDeal.event_start_time || 
                                                !newDeal.event_end_time) && (
                                                <Alert>
                                                    <AlertCircle className="h-4 w-4" />
                                                    <AlertDescription>
                                                        Para criar o evento no Google Calendar,
                                                        preencha a{" "}
                                                        <strong>
                                                            Data e Horário
                                                        </strong>
                                                        , o{" "}
                                                        <strong>
                                                            Horário de início
                                                        </strong>{" "}
                                                        e o{" "}
                                                        <strong>
                                                            Horário de término
                                                        </strong>
                                                        .
                                                    </AlertDescription>
                                                </Alert>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="flex justify-end space-x-2">
                                <Button
                                    variant="outline"
                                    onClick={() => setIsNewDealOpen(false)}
                                    disabled={isCreatingEvent}
                                >
                                    Cancelar
                                </Button>
                                <Button
                                    onClick={handleCreateDeal}
                                    disabled={isCreatingEvent}
                                >
                                    {isCreatingEvent ? (
                                        <>
                                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                            Criando...
                                        </>
                                    ) : (
                                        <>
                                            {createCalendarEvent &&
                                                newDeal.appointment_datetime &&
                                                newDeal.event_start_time &&
                                                newDeal.event_end_time && (
                                                    <CalendarPlus className="w-4 h-4 mr-2" />
                                                )}
                                            Criar Negócio
                                        </>
                                    )}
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
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="edit-value">
                                            Valor
                                        </Label>
                                        <Input
                                            id="edit-value"
                                            type="number"
                                            value={editingDeal.value}
                                            onChange={(e) =>
                                                setEditingDeal({
                                                    ...editingDeal,
                                                    value: parseFloat(
                                                        e.target.value
                                                    ),
                                                })
                                            }
                                            step="0.01"
                                            min="0"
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
                                                    service_id:
                                                        value || null,
                                                })
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Selecione um serviço" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {services.length > 0 ? (
                                                    services
                                                        .sort((a, b) =>
                                                            (
                                                                a.name || ""
                                                            ).localeCompare(
                                                                b.name || ""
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
                                                {professionals.length > 0 ? (
                                                    professionals
                                                        .sort((a, b) =>
                                                            (
                                                                a.name || ""
                                                            ).localeCompare(
                                                                b.name || ""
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
                                                                {
                                                                    professional.name
                                                                }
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
                                        <Label htmlFor="edit-appointment">
                                            Data e Horário
                                        </Label>
                                        <DateTimePicker
                                            selected={editingDeal.appointment_datetime ? new Date(editingDeal.appointment_datetime) : null}
                                            onChange={(date) =>
                                                setEditingDeal({
                                                    ...editingDeal,
                                                    appointment_datetime: date?.toISOString() || null,
                                                })
                                            }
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
                            <span className="text-muted-foreground">Total</span>
                        </div>
                        <p className="font-semibold text-sm">
                            {formatCurrency(totalValue)}
                        </p>
                    </div>
                    <div className="bg-muted/50 rounded-lg p-2">
                        <div className="flex items-center space-x-1">
                            <TrendingUp className="w-3 h-3 text-green-500" />
                            <span className="text-muted-foreground">Ganho</span>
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
                            <p className="text-sm mb-1">Nenhum negócio criado</p>
                            <p className="text-xs">
                                Crie o primeiro negócio para este contato
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Negócios Abertos */}
                            {openDeals.length > 0 && (
                                <div className="space-y-2">
                                    <h4 className="text-sm font-medium flex items-center">
                                        <Clock className="w-4 h-4 mr-2 text-blue-500" />
                                        Em Andamento ({openDeals.length})
                                    </h4>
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
                            )}

                            {/* Negócios Ganhos */}
                            {wonDeals.length > 0 && (
                                <div className="space-y-2">
                                    <h4 className="text-sm font-medium flex items-center">
                                        <TrendingUp className="w-4 h-4 mr-2 text-green-500" />
                                        Fechados ({wonDeals.length})
                                    </h4>
                                    {wonDeals.map((deal) => (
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
                            )}

                            {/* Negócios Perdidos */}
                            {lostDeals.length > 0 && (
                                <div className="space-y-2">
                                    <h4 className="text-sm font-medium flex items-center">
                                        <TrendingDown className="w-4 h-4 mr-2 text-red-500" />
                                        Perdidos ({lostDeals.length})
                                    </h4>
                                    {lostDeals.map((deal) => (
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
                            )}
                        </>
                    )}
                </div>
            </ScrollArea>
        </div>
    );
};
