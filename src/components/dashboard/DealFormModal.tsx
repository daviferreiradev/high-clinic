import React, { useState, useEffect } from "react";
import { format, parseISO } from "date-fns";
import { useAuth } from "@/components/auth/AuthProvider";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Loader2 } from "lucide-react";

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
    contact?: {
        name: string | null;
        whatsapp_number: string;
    };
    professional?: {
        name: string;
    };
    service?: {
        name: string;
    };
}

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

interface DealFormModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    mode: "create" | "edit";
    deal?: Deal | null;
    selectedDate?: Date | null;
    contacts: Contact[];
    services: Service[];
    professionals: Professional[];
    onSuccess: (deal: Deal) => void;
}

export const DealFormModal = ({
    open,
    onOpenChange,
    mode,
    deal,
    selectedDate,
    contacts,
    services,
    professionals,
    onSuccess,
}: DealFormModalProps) => {
    const { user } = useAuth();
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const [formData, setFormData] = useState({
        title: "",
        value: "",
        status: "open",
        notes: "",
        appointment_datetime: "",
        contact_id: "",
        professional_id: "",
        service_id: "",
    });

    useEffect(() => {
        if (mode === "create") {
            setFormData({
                title: "",
                value: "",
                status: "open",
                notes: "",
                appointment_datetime: selectedDate
                    ? format(selectedDate, "yyyy-MM-dd'T'HH:mm")
                    : "",
                contact_id: "",
                professional_id: "",
                service_id: "",
            });
        } else if (mode === "edit" && deal) {
            setFormData({
                title: deal.title,
                value: deal.value?.toString() || "",
                status: deal.status || "open",
                notes: deal.notes || "",
                appointment_datetime: deal.appointment_datetime || "",
                contact_id: deal.contact_id,
                professional_id: deal.professional_id || "",
                service_id: deal.service_id || "",
            });
        }
        setErrors({});
    }, [mode, deal, selectedDate, open]);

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

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateForm() || !user?.id) return;

        setLoading(true);
        try {
            const dealData = {
                title: formData.title.trim(),
                value: formData.value ? parseFloat(formData.value) : null,
                status: formData.status,
                notes: formData.notes.trim() || null,
                appointment_datetime: formData.appointment_datetime || null,
                contact_id: formData.contact_id,
                professional_id: formData.professional_id || null,
                service_id: formData.service_id || null,
                user_id: user.id,
            };

            if (mode === "create") {
                const { data, error } = await supabase
                    .from("deals")
                    .insert([dealData])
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

                if (error) throw error;
                onSuccess(data);
            } else if (mode === "edit" && deal) {
                const { data, error } = await supabase
                    .from("deals")
                    .update(dealData)
                    .eq("id", deal.id)
                    .eq("user_id", user.id)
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

                if (error) throw error;
                onSuccess(data);
            }
        } catch (error) {
            console.error("Error saving deal:", error);
            toast({
                title: "Erro",
                description: `Não foi possível ${
                    mode === "create" ? "criar" : "atualizar"
                } o negócio.`,
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {mode === "create" ? "Novo Negócio" : "Editar Negócio"}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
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
                            <p className="text-sm text-red-600">
                                {errors.title}
                            </p>
                        )}
                    </div>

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
                                placeholder="0.00"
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
                                value={formData.status}
                                onValueChange={(value) =>
                                    setFormData((prev) => ({
                                        ...prev,
                                        status: value,
                                    }))
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Selecione o status" />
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

                    <div className="grid gap-2">
                        <Label htmlFor="contact">Contato *</Label>
                        <Select
                            value={formData.contact_id}
                            onValueChange={(value) =>
                                setFormData((prev) => ({
                                    ...prev,
                                    contact_id: value,
                                }))
                            }
                        >
                            <SelectTrigger
                                className={
                                    errors.contact_id ? "border-red-500" : ""
                                }
                            >
                                <SelectValue placeholder="Selecione um contato" />
                            </SelectTrigger>
                            <SelectContent>
                                {contacts.map((contact) => (
                                    <SelectItem
                                        key={contact.id}
                                        value={contact.id}
                                    >
                                        {contact.name ||
                                            contact.whatsapp_number}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {errors.contact_id && (
                            <p className="text-sm text-red-600">
                                {errors.contact_id}
                            </p>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="service">Serviço</Label>
                            <Select
                                value={formData.service_id}
                                onValueChange={(value) =>
                                    setFormData((prev) => ({
                                        ...prev,
                                        service_id: value,
                                    }))
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Selecione um serviço" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="">
                                        Nenhum serviço
                                    </SelectItem>
                                    {services.map((service) => (
                                        <SelectItem
                                            key={service.id}
                                            value={service.id}
                                        >
                                            {service.name}
                                            {service.price &&
                                                ` - ${new Intl.NumberFormat(
                                                    "pt-BR",
                                                    {
                                                        style: "currency",
                                                        currency: "BRL",
                                                    }
                                                ).format(service.price)}`}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="professional">Profissional</Label>
                            <Select
                                value={formData.professional_id}
                                onValueChange={(value) =>
                                    setFormData((prev) => ({
                                        ...prev,
                                        professional_id: value,
                                    }))
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Selecione um profissional" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="">
                                        Nenhum profissional
                                    </SelectItem>
                                    {professionals.map((professional) => (
                                        <SelectItem
                                            key={professional.id}
                                            value={professional.id}
                                        >
                                            {professional.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="appointment_datetime">
                            Data e Horário do Agendamento
                        </Label>
                        <Input
                            id="appointment_datetime"
                            type="datetime-local"
                            value={formData.appointment_datetime}
                            onChange={(e) =>
                                setFormData((prev) => ({
                                    ...prev,
                                    appointment_datetime: e.target.value,
                                }))
                            }
                        />
                    </div>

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

                    <div className="flex justify-end space-x-2 pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            disabled={loading}
                        >
                            Cancelar
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading && (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            )}
                            {mode === "create"
                                ? "Criar Negócio"
                                : "Salvar Alterações"}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
};
