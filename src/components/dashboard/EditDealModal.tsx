import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
    Loader2,
    Check,
    ChevronsUpDown,
    User,
    Phone,
    CalendarPlus,
    AlertCircle,
} from "lucide-react";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import { useAuth } from "@/components/auth/AuthProvider";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { formatLocalDateTime } from "@/lib/date-time-utils";
import { cn } from "@/lib/utils";

type DealStatus = "open" | "won" | "lost";

interface Service {
    id: string;
    name: string;
    price: number | null;
}

interface Professional {
    id: string;
    name: string;
}

interface Contact {
    id: string;
    name: string | null;
    whatsapp_number: string;
}

interface Deal {
    id: string;
    title: string;
    value: number | null;
    status: DealStatus;
    created_at: string;
    updated_at: string;
    appointment_datetime: string | null;
    notes: string | null;
    contact_id: string;
    professional_id: string | null;
    service_id: string | null;
    user_id: string;
    contacts?: {
        id?: string;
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

interface EditDealModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    deal: Deal | null;
    services: Service[];
    professionals: Professional[];
    contacts: Contact[];
    onSuccess?: (deal: Deal) => void;
}

export const EditDealModal = ({
    open,
    onOpenChange,
    deal,
    services,
    professionals,
    contacts,
    onSuccess,
}: EditDealModalProps) => {
    const { user } = useAuth();
    const { toast } = useToast();

    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    // Google Calendar update state - COMMENTED OUT
    // const [updateCalendarEvent, setUpdateCalendarEvent] = useState(false);

    // Form state
    const [formData, setFormData] = useState({
        title: "",
        value: "",
        status: "open" as DealStatus,
        notes: "",
        appointment_datetime: null as Date | null,
        contact_id: "",
        professional_id: "",
        service_id: "",
    });

    // Contact selection states
    const [contactSearchOpen, setContactSearchOpen] = useState(false);
    const [contactSearch, setContactSearch] = useState("");

    // Professional selection states
    const [professionalSearchOpen, setProfessionalSearchOpen] = useState(false);
    const [professionalSearch, setProfessionalSearch] = useState("");

    // Initialize form data when deal changes
    useEffect(() => {
        if (deal && open) {
            setFormData({
                title: deal.title,
                value: deal.value?.toString() || "",
                status: deal.status,
                notes: deal.notes || "",
                appointment_datetime: deal.appointment_datetime
                    ? new Date(deal.appointment_datetime)
                    : null,
                contact_id: deal.contact_id,
                professional_id: deal.professional_id || "",
                service_id: deal.service_id || "",
            });
            setErrors({});
            // Google Calendar reset - COMMENTED OUT
            // setUpdateCalendarEvent(false);
            setContactSearch("");
            setProfessionalSearch("");
        }
    }, [deal, open]);

    const validateForm = () => {
        const newErrors: Record<string, string> = {};

        if (!formData.title.trim()) {
            newErrors.title = "Título é obrigatório";
        }

        if (!formData.contact_id) {
            newErrors.contact_id = "Contato é obrigatório";
        }

        if (formData.value && isNaN(Number(formData.value))) {
            newErrors.value = "Valor deve ser um número válido";
        }

        if (Number(formData.value) < 0) {
            newErrors.value = "Valor não pode ser negativo";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateForm() || !user?.id || !deal) return;

        setLoading(true);
        try {
            const dealData = {
                title: formData.title.trim(),
                value: formData.value ? parseFloat(formData.value) : null,
                status: formData.status,
                notes: formData.notes.trim() || null,
                appointment_datetime:
                    formData.appointment_datetime ? formatLocalDateTime(formData.appointment_datetime) : null,
                contact_id: formData.contact_id,
                professional_id: formData.professional_id || null,
                service_id: formData.service_id || null,
                updated_at: new Date().toISOString(),
            };

            const { data, error } = await supabase
                .from("deals")
                .update(dealData)
                .eq("id", deal.id)
                .eq("user_id", user.id)
                .select(
                    `
                    *,
                    contacts!deals_contact_id_fkey (
                        id,
                        name,
                        whatsapp_number
                    ),
                    professionals!deals_professional_id_fkey (
                        name
                    ),
                    services!deals_service_id_fkey (
                        name
                    )
                `
                )
                .single();

            if (error) throw error;

            // Google Calendar integration - COMMENTED OUT
            /* Update Google Calendar event if requested and appointment datetime is set
            if (updateCalendarEvent && formData.appointment_datetime) {
                try {
                    const contact = contacts.find(c => c.id === formData.contact_id);
                    const professional = professionals.find(p => p.id === formData.professional_id);
                    
                    const eventData = {
                        summary: formData.title,
                        description: `Negócio: ${formData.title}${formData.notes ? `\n\nObservações: ${formData.notes}` : ''}${contact ? `\n\nContato: ${contact.name || 'Sem nome'} (${contact.whatsapp_number})` : ''}${professional ? `\n\nProfissional: ${professional.name}` : ''}`,
                        start: formData.appointment_datetime,
                        end: new Date(formData.appointment_datetime.getTime() + 60 * 60 * 1000), // 1 hour duration
                        attendees: contact ? [`${contact.name || 'Cliente'} <${contact.whatsapp_number}@whatsapp.com>`] : []
                    };

                    // Here you would call your Google Calendar API to update the event
                    // For now, we'll just show a success message
                    console.log("Calendar event data:", eventData);
                } catch (calendarError) {
                    console.error("Error updating calendar event:", calendarError);
                    toast({
                        title: "Aviso",
                        description: "Negócio atualizado, mas houve um erro ao atualizar o evento no calendário.",
                        variant: "destructive",
                    });
                }
            } */

            toast({
                title: "Negócio atualizado",
                description: "O negócio foi atualizado com sucesso.",
            });

            if (onSuccess) {
                onSuccess({
                    ...data,
                    status: data.status as DealStatus,
                    value: data.value || 0,
                });
            }

            onOpenChange(false);
        } catch (error) {
            console.error("Error updating deal:", error);
            toast({
                title: "Erro",
                description: "Não foi possível atualizar o negócio.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const handleServiceChange = (serviceId: string) => {
        setFormData((prev) => ({ ...prev, service_id: serviceId }));

        // Auto-fill value if service has a price
        const service = services.find((s) => s.id === serviceId);
        if (service?.price && !formData.value) {
            setFormData((prev) => ({
                ...prev,
                value: service.price.toString(),
            }));
        }
    };

    const getContactDisplay = (contactId: string) => {
        const contact = contacts.find((c) => c.id === contactId);
        if (!contact) return "Selecione um contato";
        return `${contact.name || "Sem nome"} (${contact.whatsapp_number})`;
    };

    const getProfessionalDisplay = (professionalId: string) => {
        const professional = professionals.find((p) => p.id === professionalId);
        return professional?.name || "Selecione um profissional";
    };

    const filteredContacts = contacts.filter(
        (contact) =>
            contact.name?.toLowerCase().includes(contactSearch.toLowerCase()) ||
            contact.whatsapp_number.includes(contactSearch)
    );

    const filteredProfessionals = professionals.filter((professional) =>
        professional.name
            .toLowerCase()
            .includes(professionalSearch.toLowerCase())
    );

    if (!deal) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Editar Negócio</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                    {/* Título */}
                    <div className="grid gap-2">
                        <Label htmlFor="title">Título do Negócio *</Label>
                        <Input
                            id="title"
                            value={formData.title}
                            onChange={(e) =>
                                setFormData((prev) => ({
                                    ...prev,
                                    title: e.target.value,
                                }))
                            }
                            placeholder="Ex: Botox facial"
                            className={errors.title ? "border-red-500" : ""}
                        />
                        {errors.title && (
                            <p className="text-sm text-red-500">
                                {errors.title}
                            </p>
                        )}
                    </div>

                    {/* Valor e Status */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="value">Valor</Label>
                            <Input
                                id="value"
                                type="number"
                                step="0.01"
                                min="0"
                                value={formData.value}
                                onChange={(e) =>
                                    setFormData((prev) => ({
                                        ...prev,
                                        value: e.target.value,
                                    }))
                                }
                                placeholder="0,00"
                                className={errors.value ? "border-red-500" : ""}
                            />
                            {errors.value && (
                                <p className="text-sm text-red-500">
                                    {errors.value}
                                </p>
                            )}
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="status">Status</Label>
                            <Select
                                value={formData.status}
                                onValueChange={(value) =>
                                    setFormData((prev) => ({
                                        ...prev,
                                        status: value as DealStatus,
                                    }))
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="open">
                                        Em Andamento
                                    </SelectItem>
                                    <SelectItem value="won">Ganho</SelectItem>
                                    <SelectItem value="lost">
                                        Perdido
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {/* Contato */}
                    <div className="grid gap-2">
                        <Label>Contato *</Label>
                        <Popover
                            open={contactSearchOpen}
                            onOpenChange={setContactSearchOpen}
                        >
                            <PopoverTrigger asChild>
                                <Button
                                    variant="outline"
                                    role="combobox"
                                    aria-expanded={contactSearchOpen}
                                    className={cn(
                                        "justify-between font-normal",
                                        errors.contact_id
                                            ? "border-red-500"
                                            : ""
                                    )}
                                >
                                    <div className="flex items-center">
                                        <User className="mr-2 h-4 w-4 opacity-50" />
                                        {getContactDisplay(formData.contact_id)}
                                    </div>
                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-full p-0">
                                <Command>
                                    <CommandInput
                                        placeholder="Buscar contato..."
                                        value={contactSearch}
                                        onValueChange={setContactSearch}
                                    />
                                    <CommandEmpty>
                                        Nenhum contato encontrado.
                                    </CommandEmpty>
                                    <CommandGroup>
                                        <CommandList>
                                            {filteredContacts.map((contact) => (
                                                <CommandItem
                                                    key={contact.id}
                                                    value={contact.id}
                                                    onSelect={() => {
                                                        setFormData((prev) => ({
                                                            ...prev,
                                                            contact_id:
                                                                contact.id,
                                                        }));
                                                        setContactSearchOpen(
                                                            false
                                                        );
                                                        setContactSearch("");
                                                    }}
                                                >
                                                    <div className="flex items-center">
                                                        <User className="mr-2 h-4 w-4" />
                                                        <div>
                                                            <div className="font-medium">
                                                                {contact.name ||
                                                                    "Sem nome"}
                                                            </div>
                                                            <div className="text-sm text-muted-foreground flex items-center">
                                                                <Phone className="mr-1 h-3 w-3" />
                                                                {
                                                                    contact.whatsapp_number
                                                                }
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <Check
                                                        className={cn(
                                                            "ml-auto h-4 w-4",
                                                            formData.contact_id ===
                                                                contact.id
                                                                ? "opacity-100"
                                                                : "opacity-0"
                                                        )}
                                                    />
                                                </CommandItem>
                                            ))}
                                        </CommandList>
                                    </CommandGroup>
                                </Command>
                            </PopoverContent>
                        </Popover>
                        {errors.contact_id && (
                            <p className="text-sm text-red-500">
                                {errors.contact_id}
                            </p>
                        )}
                    </div>

                    {/* Serviço e Profissional */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="service">Serviço</Label>
                            <Select
                                value={formData.service_id}
                                onValueChange={handleServiceChange}
                            >
                                <SelectTrigger>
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
                                                    {service.price && (
                                                        <span className="text-muted-foreground ml-2">
                                                            - R${" "}
                                                            {service.price.toFixed(
                                                                2
                                                            )}
                                                        </span>
                                                    )}
                                                </SelectItem>
                                            ))
                                    ) : (
                                        <SelectItem value="no-service" disabled>
                                            Nenhum serviço disponível
                                        </SelectItem>
                                    )}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid gap-2">
                            <Label>Profissional</Label>
                            <Popover
                                open={professionalSearchOpen}
                                onOpenChange={setProfessionalSearchOpen}
                            >
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        role="combobox"
                                        aria-expanded={professionalSearchOpen}
                                        className="justify-between font-normal"
                                    >
                                        {getProfessionalDisplay(
                                            formData.professional_id
                                        )}
                                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-full p-0">
                                    <Command>
                                        <CommandInput
                                            placeholder="Buscar profissional..."
                                            value={professionalSearch}
                                            onValueChange={
                                                setProfessionalSearch
                                            }
                                        />
                                        <CommandEmpty>
                                            Nenhum profissional encontrado.
                                        </CommandEmpty>
                                        <CommandGroup>
                                            <CommandList>
                                                {filteredProfessionals.map(
                                                    (professional) => (
                                                        <CommandItem
                                                            key={
                                                                professional.id
                                                            }
                                                            value={
                                                                professional.id
                                                            }
                                                            onSelect={() => {
                                                                setFormData(
                                                                    (prev) => ({
                                                                        ...prev,
                                                                        professional_id:
                                                                            professional.id,
                                                                    })
                                                                );
                                                                setProfessionalSearchOpen(
                                                                    false
                                                                );
                                                                setProfessionalSearch(
                                                                    ""
                                                                );
                                                            }}
                                                        >
                                                            {professional.name}
                                                            <Check
                                                                className={cn(
                                                                    "ml-auto h-4 w-4",
                                                                    formData.professional_id ===
                                                                        professional.id
                                                                        ? "opacity-100"
                                                                        : "opacity-0"
                                                                )}
                                                            />
                                                        </CommandItem>
                                                    )
                                                )}
                                            </CommandList>
                                        </CommandGroup>
                                    </Command>
                                </PopoverContent>
                            </Popover>
                        </div>
                    </div>

                    {/* Data e Horário */}
                    <div className="grid gap-2">
                        <Label htmlFor="appointment_datetime">
                            Data e Horário do Agendamento
                        </Label>
                        <DateTimePicker
                            selected={formData.appointment_datetime}
                            onChange={(date) =>
                                setFormData((prev) => ({
                                    ...prev,
                                    appointment_datetime: date,
                                }))
                            }
                        />
                        {/* Google Calendar Integration - COMMENTED OUT */}
                        {/* {formData.appointment_datetime && (
                            <div className="flex items-center space-x-2 mt-2">
                                <Checkbox
                                    id="update-calendar"
                                    checked={updateCalendarEvent}
                                    onCheckedChange={(checked) => setUpdateCalendarEvent(!!checked)}
                                />
                                <Label 
                                    htmlFor="update-calendar" 
                                    className="text-sm font-normal cursor-pointer"
                                >
                                    <CalendarPlus className="w-4 h-4 inline mr-1" />
                                    Atualizar evento no Google Calendar
                                </Label>
                            </div>
                        )} */}
                    </div>

                    {/* Observações */}
                    <div className="grid gap-2">
                        <Label htmlFor="notes">Observações</Label>
                        <Textarea
                            id="notes"
                            value={formData.notes}
                            onChange={(e) =>
                                setFormData((prev) => ({
                                    ...prev,
                                    notes: e.target.value,
                                }))
                            }
                            placeholder="Observações sobre o negócio..."
                            rows={3}
                        />
                    </div>

                    {/* Google Calendar Alert - COMMENTED OUT */}
                    {/* {updateCalendarEvent && (
                        <Alert>
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>
                                O evento será atualizado no seu Google Calendar com as novas informações do negócio.
                            </AlertDescription>
                        </Alert>
                    )} */}

                    {/* Ações */}
                    <div className="flex justify-end space-x-2 pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            Cancelar
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Salvando...
                                </>
                            ) : (
                                "Atualizar Negócio"
                            )}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
};
