import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import {
    AlertCircle,
    CalendarPlus,
    Loader2,
    Check,
    ChevronsUpDown,
    User,
    Phone,
} from "lucide-react";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import { TimePicker } from "@/components/ui/time-picker";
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

interface DealData {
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

interface CreateDealModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    selectedDate?: Date | null;
    selectedContact?: Contact | null;
    services: Service[];
    professionals: Professional[];
    contacts: Contact[];
    onSuccess?: (deal: DealData) => void;
}

export const CreateDealModal = ({
    open,
    onOpenChange,
    selectedDate,
    selectedContact,
    services,
    professionals,
    contacts,
    onSuccess,
}: CreateDealModalProps) => {
    const { user } = useAuth();
    const { toast } = useToast();

    const [errors, setErrors] = useState<Record<string, string>>({});
    // Google Calendar integration - COMMENTED OUT
    // const [createCalendarEvent, setCreateCalendarEvent] = useState(false);
    // const [isCreatingEvent, setIsCreatingEvent] = useState(false);
    const [contactComboboxOpen, setContactComboboxOpen] = useState(false);

    const [newDeal, setNewDeal] = useState({
        title: "",
        value: "",
        status: "open" as DealStatus,
        notes: "",
        appointment_datetime: "",
        professional_id: "",
        service_id: "",
        contact_id: "",
        // Google Calendar integration - COMMENTED OUT
        // event_start_time: null as Date | null,
        // event_end_time: null as Date | null,
    });

    // Set initial values when modal opens
    useEffect(() => {
        if (open) {
            const initialDateTime = selectedDate
                ? formatLocalDateTime(selectedDate)
                : "";
            const initialContactId = selectedContact?.id || "";

            setNewDeal({
                title: "",
                value: "",
                status: "open",
                notes: "",
                appointment_datetime: initialDateTime,
                professional_id: "",
                service_id: "",
                contact_id: initialContactId,
                // Google Calendar integration - COMMENTED OUT
                // event_start_time: null,
                // event_end_time: null,
            });
            // Google Calendar integration - COMMENTED OUT
            // setCreateCalendarEvent(false);
            setErrors({});
        }
    }, [open, selectedDate, selectedContact]);

    // Google Calendar integration - COMMENTED OUT
    // Automatically set start time when appointment datetime changes
    // useEffect(() => {
    //     if (newDeal.appointment_datetime && !newDeal.event_start_time) {
    //         const appointmentDate = new Date(newDeal.appointment_datetime);
    //         // Create a new Date with the same time for the TimePicker
    //         const startTime = new Date();
    //         startTime.setHours(
    //             appointmentDate.getHours(),
    //             appointmentDate.getMinutes(),
    //             0,
    //             0
    //         );

    //         setNewDeal((prevDeal) => ({
    //             ...prevDeal,
    //             event_start_time: startTime,
    //         }));
    //     }
    //     // eslint-disable-next-line react-hooks/exhaustive-deps
    // }, [newDeal.appointment_datetime]);

    const validateNewDeal = (): boolean => {
        const newErrors: Record<string, string> = {};

        if (!newDeal.title.trim()) {
            newErrors.title = "Título é obrigatório";
        }

        if (!newDeal.contact_id) {
            newErrors.contact_id = "Contato é obrigatório";
        }

        if (newDeal.value && isNaN(parseFloat(newDeal.value))) {
            newErrors.value = "Valor deve ser um número válido";
        }

        if (newDeal.value && parseFloat(newDeal.value) < 0) {
            newErrors.value = "Valor não pode ser negativo";
        }

        // Google Calendar validation - COMMENTED OUT
        // Validações específicas para evento no Google Calendar
        // if (createCalendarEvent) {
        //     if (!newDeal.event_start_time) {
        //         newErrors.event_start_time =
        //             "Horário de início é obrigatório para criar evento";
        //     }

        //     if (!newDeal.event_end_time) {
        //         newErrors.event_end_time =
        //             "Horário de término é obrigatório para criar evento";
        //     }

        //     // Validar se o horário de término é posterior ao de início
        //     if (newDeal.event_start_time && newDeal.event_end_time) {
        //         const startTime = newDeal.event_start_time.getTime();
        //         const endTime = newDeal.event_end_time.getTime();

        //         if (endTime <= startTime) {
        //             newErrors.event_end_time =
        //                 "Horário de término deve ser posterior ao de início";
        //         }
        //     }
        // }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    // Google Calendar Event Creation - COMMENTED OUT
    // const createGoogleCalendarEvent = async (contact: Contact) => {
    //     if (
    //         !user ||
    //         !newDeal.appointment_datetime ||
    //         !newDeal.event_start_time ||
    //         !newDeal.event_end_time
    //     )
    //         return;

    //     try {
    //         // Extract date from appointment_datetime for event scheduling
    //         const appointmentDate = new Date(newDeal.appointment_datetime);
    //         const dateString = appointmentDate.toISOString().split("T")[0]; // YYYY-MM-DD

    //         // Format time from Date object to HH:mm
    //         const startTimeString = newDeal.event_start_time.toLocaleTimeString(
    //             "en-US",
    //             {
    //                 hour12: false,
    //                 hour: "2-digit",
    //                 minute: "2-digit",
    //             }
    //         );

    //         const endTimeString = newDeal.event_end_time.toLocaleTimeString(
    //             "en-US",
    //             {
    //                 hour12: false,
    //                 hour: "2-digit",
    //                 minute: "2-digit",
    //             }
    //         );

    //         const startDateTime = `${dateString}T${startTimeString}:00`;
    //         const endDateTime = `${dateString}T${endTimeString}:00`;

    //         const eventData = {
    //             title: `${newDeal.title} - ${
    //                 contact.name || contact.whatsapp_number
    //             }`,
    //             description: `Negócio: ${newDeal.title}\nCliente: ${
    //                 contact.name || "Sem nome"
    //             }\nTelefone: ${contact.whatsapp_number}\nValor: R$ ${
    //                 newDeal.value
    //             }\n\nObservações:\n${newDeal.notes || "Nenhuma observação"}`,
    //             start: {
    //                 dateTime: startDateTime,
    //                 timeZone: "America/Sao_Paulo",
    //             },
    //             end: {
    //                 dateTime: endDateTime,
    //                 timeZone: "America/Sao_Paulo",
    //             },
    //             tenant_id: user.id,
    //         };

    //         const webhookUrl = import.meta.env.VITE_N8N_WEBHOOK_CREATE_EVENT;
    //         if (!webhookUrl) {
    //             throw new Error("Webhook URL não configurada");
    //         }

    //         const response = await fetch(webhookUrl, {
    //             method: "POST",
    //             headers: {
    //                 "Content-Type": "application/json",
    //             },
    //             body: JSON.stringify(eventData),
    //         });

    //         if (!response.ok) {
    //             throw new Error("Erro ao criar evento no calendário");
    //         }

    //         toast({
    //             title: "Evento criado no Google Calendar!",
    //             description: "O evento foi adicionado ao seu calendário.",
    //         });
    //     } catch (error) {
    //         console.error("Error creating calendar event:", error);
    //         toast({
    //             title: "Erro ao criar evento",
    //             description:
    //                 "Não foi possível criar o evento no Google Calendar. Verifique se sua conta está conectada.",
    //             variant: "destructive",
    //         });
    //     }
    // };

    const handleCreateDeal = async () => {
        if (!validateNewDeal() || !user?.id) {
            return;
        }

        // Google Calendar event creation - COMMENTED OUT
        // setIsCreatingEvent(
        //     createCalendarEvent &&
        //         !!newDeal.appointment_datetime &&
        //         !!newDeal.event_start_time &&
        //         !!newDeal.event_end_time
        // );

        try {
            // Create the deal in database
            const { data: dealData, error: dealError } = await supabase
                .from("deals")
                .insert({
                    title: newDeal.title.trim(),
                    value: parseFloat(newDeal.value),
                    status: newDeal.status,
                    notes: newDeal.notes.trim() || null,
                    appointment_datetime: newDeal.appointment_datetime || null,
                    professional_id: newDeal.professional_id || null,
                    service_id: newDeal.service_id || null,
                    contact_id: newDeal.contact_id,
                    user_id: user.id,
                })
                .select(
                    `
                    *,
                    contacts!deals_contact_id_fkey (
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

            if (dealError) throw dealError;

            // Google Calendar event creation - COMMENTED OUT
            // If calendar event is requested and we have the required fields
            // if (
            //     createCalendarEvent &&
            //     newDeal.appointment_datetime &&
            //     newDeal.event_start_time &&
            //     newDeal.event_end_time &&
            //     dealData.contacts
            // ) {
            //     const contact: Contact = {
            //         id: newDeal.contact_id,
            //         name: dealData.contacts.name,
            //         whatsapp_number: dealData.contacts.whatsapp_number,
            //     };
            //     await createGoogleCalendarEvent(contact);
            // }

            // Call success callback
            if (onSuccess) {
                onSuccess(dealData);
            }

            // Close modal
            onOpenChange(false);
        } catch (error) {
            console.error("Error creating deal:", error);
            toast({
                title: "Erro ao criar negócio",
                description:
                    "Não foi possível criar o negócio. Tente novamente.",
                variant: "destructive",
            });
        } finally {
            // Google Calendar loading state - COMMENTED OUT
            // setIsCreatingEvent(false);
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

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Criar Novo Negócio</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="title">Título do Negócio *</Label>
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
                            className={errors.title ? "border-red-500" : ""}
                        />
                        {errors.title && (
                            <p className="text-sm text-red-600">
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
                                className={errors.value ? "border-red-500" : ""}
                            />
                            {errors.value && (
                                <p className="text-sm text-red-600">
                                    {errors.value}
                                </p>
                            )}
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="status">Status</Label>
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
                                        errors.status ? "border-red-500" : ""
                                    }
                                >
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
                            {errors.status && (
                                <p className="text-sm text-red-600">
                                    {errors.status}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="contact">Contato *</Label>
                        {contacts.length > 1 ? (
                            // Combobox para múltiplos contatos com busca
                            <Popover
                                open={contactComboboxOpen}
                                onOpenChange={setContactComboboxOpen}
                            >
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        role="combobox"
                                        aria-expanded={contactComboboxOpen}
                                        className={cn(
                                            "w-full justify-between",
                                            errors.contact_id
                                                ? "border-red-500"
                                                : "",
                                            !newDeal.contact_id &&
                                                "text-muted-foreground"
                                        )}
                                    >
                                        {newDeal.contact_id
                                            ? (() => {
                                                  const selectedContact =
                                                      contacts.find(
                                                          (contact) =>
                                                              contact.id ===
                                                              newDeal.contact_id
                                                      );
                                                  return selectedContact ? (
                                                      <div className="flex items-center gap-2">
                                                          <User className="h-4 w-4" />
                                                          <span>
                                                              {selectedContact.name ||
                                                                  "Sem nome"}
                                                          </span>
                                                          {selectedContact.name && (
                                                              <span className="text-xs text-muted-foreground">
                                                                  •{" "}
                                                                  {
                                                                      selectedContact.whatsapp_number
                                                                  }
                                                              </span>
                                                          )}
                                                      </div>
                                                  ) : (
                                                      "Contato não encontrado"
                                                  );
                                              })()
                                            : "Pesquise e selecione um contato..."}
                                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-[400px] p-0">
                                    <Command>
                                        <CommandInput
                                            placeholder="Buscar contato por nome ou telefone..."
                                            className="h-9"
                                        />
                                        <CommandEmpty>
                                            Nenhum contato encontrado.
                                        </CommandEmpty>
                                        <CommandList>
                                            <CommandGroup>
                                                {contacts
                                                    .sort((a, b) =>
                                                        (
                                                            a.name ||
                                                            a.whatsapp_number
                                                        ).localeCompare(
                                                            b.name ||
                                                                b.whatsapp_number
                                                        )
                                                    )
                                                    .map((contact) => (
                                                        <CommandItem
                                                            key={contact.id}
                                                            value={`${
                                                                contact.name ||
                                                                "Sem nome"
                                                            } ${
                                                                contact.whatsapp_number
                                                            }`}
                                                            onSelect={() => {
                                                                setNewDeal({
                                                                    ...newDeal,
                                                                    contact_id:
                                                                        contact.id,
                                                                });
                                                                clearFieldError(
                                                                    "contact_id"
                                                                );
                                                                setContactComboboxOpen(
                                                                    false
                                                                );
                                                            }}
                                                        >
                                                            <div className="flex items-center gap-2 flex-1">
                                                                <User className="h-4 w-4" />
                                                                <div className="flex flex-col">
                                                                    <span className="font-medium">
                                                                        {contact.name ||
                                                                            "Sem nome"}
                                                                    </span>
                                                                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                                                                        <Phone className="h-3 w-3" />
                                                                        {
                                                                            contact.whatsapp_number
                                                                        }
                                                                    </span>
                                                                </div>
                                                            </div>
                                                            <Check
                                                                className={cn(
                                                                    "ml-auto h-4 w-4",
                                                                    newDeal.contact_id ===
                                                                        contact.id
                                                                        ? "opacity-100"
                                                                        : "opacity-0"
                                                                )}
                                                            />
                                                        </CommandItem>
                                                    ))}
                                            </CommandGroup>
                                        </CommandList>
                                    </Command>
                                </PopoverContent>
                            </Popover>
                        ) : (
                            // Select simples para um contato ou contato pré-selecionado
                            <Select
                                value={newDeal.contact_id}
                                onValueChange={(value) => {
                                    setNewDeal({
                                        ...newDeal,
                                        contact_id: value,
                                    });
                                    clearFieldError("contact_id");
                                }}
                            >
                                <SelectTrigger
                                    className={
                                        errors.contact_id
                                            ? "border-red-500"
                                            : ""
                                    }
                                >
                                    <SelectValue placeholder="Selecione um contato" />
                                </SelectTrigger>
                                <SelectContent>
                                    {contacts.length > 0 ? (
                                        contacts
                                            .sort((a, b) =>
                                                (
                                                    a.name || a.whatsapp_number
                                                ).localeCompare(
                                                    b.name || b.whatsapp_number
                                                )
                                            )
                                            .map((contact) => (
                                                <SelectItem
                                                    key={contact.id}
                                                    value={contact.id}
                                                >
                                                    <div className="flex items-center gap-2">
                                                        <User className="h-4 w-4" />
                                                        <div className="flex flex-col">
                                                            <span className="font-medium">
                                                                {contact.name ||
                                                                    "Sem nome"}
                                                            </span>
                                                            {contact.name && (
                                                                <span className="text-xs text-muted-foreground">
                                                                    {
                                                                        contact.whatsapp_number
                                                                    }
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </SelectItem>
                                            ))
                                    ) : (
                                        <SelectItem value="no-contact" disabled>
                                            Nenhum contato disponível
                                        </SelectItem>
                                    )}
                                </SelectContent>
                            </Select>
                        )}
                        {errors.contact_id && (
                            <p className="text-sm text-red-600">
                                {errors.contact_id}
                            </p>
                        )}
                    </div>

                    {/* Serviço e Profissional */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="service">Serviço</Label>
                            <Select
                                value={newDeal.service_id}
                                onValueChange={(value) => {
                                    setNewDeal({
                                        ...newDeal,
                                        service_id: value,
                                    });
                                    clearFieldError("service_id");

                                    // Auto-fill value if service has a price
                                    const service = services.find(
                                        (s) => s.id === value
                                    );
                                    if (service?.price && !newDeal.value) {
                                        setNewDeal((prev) => ({
                                            ...prev,
                                            service_id: value,
                                            value: service.price.toString(),
                                        }));
                                    }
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
                            {errors.service_id && (
                                <p className="text-sm text-red-600">
                                    {errors.service_id}
                                </p>
                            )}
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="professional">Profissional</Label>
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
                                                    value={professional.id}
                                                >
                                                    {professional.name}
                                                </SelectItem>
                                            ))
                                    ) : (
                                        <SelectItem
                                            value="no-professional"
                                            disabled
                                        >
                                            Nenhum profissional disponível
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
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="appointment_datetime">
                            Data e Horário do Agendamento
                        </Label>
                        <DateTimePicker
                            selected={
                                newDeal.appointment_datetime
                                    ? new Date(newDeal.appointment_datetime)
                                    : null
                            }
                            onChange={(date) => {
                                setNewDeal({
                                    ...newDeal,
                                    appointment_datetime:
                                        date ? formatLocalDateTime(date) : "",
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

                    {/* Google Calendar Event Section - COMMENTED OUT */}
                    {/* <Separator />

                    <div className="space-y-4">
                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id="create-event"
                                checked={createCalendarEvent}
                                onCheckedChange={(checked) =>
                                    setCreateCalendarEvent(!!checked)
                                }
                            />
                            <div className="grid gap-1 leading-none">
                                <Label
                                    htmlFor="create-event"
                                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                                >
                                    <span className="flex items-center gap-2">
                                        <CalendarPlus className="w-4 h-4" />
                                        Criar evento no Google Calendar
                                    </span>
                                </Label>
                                <p className="text-xs text-muted-foreground">
                                    Adiciona automaticamente o agendamento ao
                                    seu calendário
                                </p>
                            </div>
                        </div>

                        {createCalendarEvent && ( */}
                    {/* <div className="space-y-4 p-4 bg-muted/30 rounded-lg">
                                <Alert>
                                    <AlertCircle className="h-4 w-4" />
                                    <AlertDescription>
                                        Para criar eventos no calendário,
                                        certifique-se de que sua conta Google
                                        esteja conectada em{" "}
                                        <strong>
                                            Configurações &gt; Google Calendar
                                        </strong>
                                        .
                                    </AlertDescription>
                                </Alert>

                                <div className="grid gap-2">
                                    <Label htmlFor="event_start_time">
                                        Horário de início{" "}
                                        {createCalendarEvent && (
                                            <span className="text-red-500">
                                                *
                                            </span>
                                        )}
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
                                            errors.event_start_time
                                                ? "border-red-500"
                                                : ""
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
                                        Horário de término{" "}
                                        {createCalendarEvent && (
                                            <span className="text-red-500">
                                                *
                                            </span>
                                        )}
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
                                            errors.event_end_time
                                                ? "border-red-500"
                                                : ""
                                        }
                                    />
                                    {errors.event_end_time && (
                                        <p className="text-sm text-red-600">
                                            {errors.event_end_time}
                                        </p>
                                    )}
                                </div>

                                {createCalendarEvent &&
                                    (!newDeal.appointment_datetime ||
                                        !newDeal.event_start_time ||
                                        !newDeal.event_end_time) && (
                                        <Alert>
                                            <AlertCircle className="h-4 w-4" />
                                            <AlertDescription>
                                                Para criar o evento no Google
                                                Calendar, preencha a{" "}
                                                <strong>Data e Horário</strong>,
                                                o{" "}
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
                    </div> */}
                </div>
                <div className="flex justify-end space-x-2">
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        // disabled={isCreatingEvent} - Google Calendar integration disabled
                    >
                        Cancelar
                    </Button>
                    <Button
                        onClick={handleCreateDeal}
                        // disabled={isCreatingEvent} - Google Calendar integration disabled
                    >
                        {/* Google Calendar loading state - COMMENTED OUT */}
                        {/* {isCreatingEvent ? (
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
                        )} */}
                        Criar Negócio
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};
