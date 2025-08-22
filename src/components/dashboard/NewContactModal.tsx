import { useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Plus, Loader2 } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
    cleanPhoneNumber,
    isValidBrazilianPhone,
    formatPhoneNumber,
} from "@/lib/phone-utils";
import { Contact } from "@/types/dashboard";

interface NewContactModalProps {
    isOpen: boolean;
    onClose: () => void;
    onContactCreated?: (contact: Contact) => void;
}

export const NewContactModal = ({
    isOpen,
    onClose,
    onContactCreated,
}: NewContactModalProps) => {
    const { user } = useAuth();
    const { toast } = useToast();
    const [saving, setSaving] = useState(false);

    const [formData, setFormData] = useState({
        name: "",
        whatsapp_number: "",
        email: "",
        notes: "",
    });

    const [errors, setErrors] = useState({
        name: "",
        whatsapp_number: "",
        email: "",
    });

    const handleInputChange = (field: keyof typeof formData, value: string) => {
        // Formatação automática do número de WhatsApp
        if (field === "whatsapp_number") {
            // Remover caracteres não numéricos
            const numbersOnly = value.replace(/\D/g, "");

            // Aplicar formatação progressiva
            let formattedValue = numbersOnly;
            if (numbersOnly.length >= 2) {
                formattedValue = `(${numbersOnly.substring(0, 2)})`;
                if (numbersOnly.length >= 3) {
                    formattedValue += ` ${numbersOnly.substring(2)}`;
                    if (numbersOnly.length >= 7) {
                        const firstPart = numbersOnly.substring(
                            2,
                            numbersOnly.length >= 11 ? 7 : 6
                        );
                        const secondPart = numbersOnly.substring(
                            numbersOnly.length >= 11 ? 7 : 6
                        );
                        formattedValue = `(${numbersOnly.substring(
                            0,
                            2
                        )}) ${firstPart}-${secondPart}`;
                    }
                }
            }

            setFormData((prev) => ({
                ...prev,
                [field]: formattedValue,
            }));
        } else {
            setFormData((prev) => ({
                ...prev,
                [field]: value,
            }));
        }

        // Clear error when user starts typing
        if (errors[field as keyof typeof errors]) {
            setErrors((prev) => ({
                ...prev,
                [field]: "",
            }));
        }
    };

    const validateForm = (): boolean => {
        const newErrors = {
            name: "",
            whatsapp_number: "",
            email: "",
        };

        // Nome é obrigatório
        if (!formData.name.trim()) {
            newErrors.name = "Nome é obrigatório";
        }

        // WhatsApp é obrigatório e deve ser válido
        if (!formData.whatsapp_number.trim()) {
            newErrors.whatsapp_number = "WhatsApp é obrigatório";
        } else {
            const cleanedNumber = cleanPhoneNumber(formData.whatsapp_number);
            if (!isValidBrazilianPhone(cleanedNumber)) {
                newErrors.whatsapp_number =
                    "Número de WhatsApp inválido. Use o formato: (11) 99999-9999";
            } else if (cleanedNumber.length < 10) {
                newErrors.whatsapp_number =
                    "Número deve ter pelo menos 10 dígitos";
            }
        }

        // Email é opcional, mas se preenchido deve ser válido
        if (formData.email.trim()) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(formData.email.trim())) {
                newErrors.email = "Email inválido";
            }
        }

        setErrors(newErrors);
        return !Object.values(newErrors).some((error) => error !== "");
    };

    const handleSave = async () => {
        if (!user?.id || !validateForm()) return;

        setSaving(true);

        try {
            // Limpar e validar o número de WhatsApp
            const cleanedWhatsAppNumber = cleanPhoneNumber(
                formData.whatsapp_number
            );

            // Adicionar código do país (+55) se não estiver presente
            let finalWhatsAppNumber = cleanedWhatsAppNumber;
            if (!cleanedWhatsAppNumber.startsWith('55')) {
                finalWhatsAppNumber = '55' + cleanedWhatsAppNumber;
            }

            // Verificar se já existe um contato com este número para este usuário
            const { data: existingContact, error: checkError } = await supabase
                .from("contacts")
                .select("id, name")
                .eq("user_id", user.id)
                .eq("whatsapp_number", finalWhatsAppNumber)
                .maybeSingle();

            if (checkError) {
                console.error("Error checking existing contact:", checkError);
                throw new Error("Erro ao verificar contato existente");
            }

            if (existingContact) {
                toast({
                    title: "Contato já existe",
                    description: `Já existe um contato com este número: ${
                        existingContact.name || "Sem nome"
                    }`,
                    variant: "destructive",
                });
                return;
            }

            // Criar novo contato
            const newContactData = {
                user_id: user.id,
                name: formData.name.trim(),
                whatsapp_number: finalWhatsAppNumber,
                email: formData.email.trim() || null,
                notes: formData.notes.trim() || null,
            };

            const { data: newContact, error: insertError } = await supabase
                .from("contacts")
                .insert([newContactData])
                .select()
                .single();

            if (insertError) {
                console.error("Error creating contact:", insertError);
                throw new Error("Erro ao criar contato");
            }

            toast({
                title: "Contato criado com sucesso!",
                description: `O contato ${newContact.name} foi adicionado e estará disponível para conversas.`,
            });

            // Callback para notificar o componente pai
            if (onContactCreated) {
                onContactCreated(newContact as Contact);
            }

            // Limpar formulário e fechar modal
            setFormData({
                name: "",
                whatsapp_number: "",
                email: "",
                notes: "",
            });
            setErrors({
                name: "",
                whatsapp_number: "",
                email: "",
            });
            onClose();
        } catch (error) {
            console.error("Error creating contact:", error);
            toast({
                title: "Erro",
                description:
                    error instanceof Error
                        ? error.message
                        : "Não foi possível criar o contato.",
                variant: "destructive",
            });
        } finally {
            setSaving(false);
        }
    };

    const handleClose = () => {
        if (!saving) {
            setFormData({
                name: "",
                whatsapp_number: "",
                email: "",
                notes: "",
            });
            setErrors({
                name: "",
                whatsapp_number: "",
                email: "",
            });
            onClose();
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={handleClose}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center space-x-2">
                        <Plus className="w-5 h-5" />
                        <span>Novo Contato</span>
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="contact-name">Nome *</Label>
                        <Input
                            id="contact-name"
                            placeholder="Digite o nome completo"
                            value={formData.name}
                            onChange={(e) =>
                                handleInputChange("name", e.target.value)
                            }
                            disabled={saving}
                        />
                        {errors.name && (
                            <p className="text-sm text-red-600">
                                {errors.name}
                            </p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="contact-whatsapp">WhatsApp *</Label>
                        <Input
                            id="contact-whatsapp"
                            placeholder="(11) 99999-9999"
                            value={formData.whatsapp_number}
                            onChange={(e) =>
                                handleInputChange(
                                    "whatsapp_number",
                                    e.target.value
                                )
                            }
                            disabled={saving}
                            maxLength={15} // Limitar o tamanho máximo
                        />
                        {formData.whatsapp_number &&
                            cleanPhoneNumber(formData.whatsapp_number).length >=
                                10 && (
                                <p className="text-xs text-green-600">
                                    ✓ Formato válido:{" "}
                                    {formatPhoneNumber(
                                        cleanPhoneNumber(
                                            formData.whatsapp_number
                                        )
                                    )}
                                </p>
                            )}
                        {errors.whatsapp_number && (
                            <p className="text-sm text-red-600">
                                {errors.whatsapp_number}
                            </p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="contact-email">Email</Label>
                        <Input
                            id="contact-email"
                            type="email"
                            placeholder="email@exemplo.com"
                            value={formData.email}
                            onChange={(e) =>
                                handleInputChange("email", e.target.value)
                            }
                            disabled={saving}
                        />
                        {errors.email && (
                            <p className="text-sm text-red-600">
                                {errors.email}
                            </p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="contact-notes">Observações</Label>
                        <Textarea
                            id="contact-notes"
                            placeholder="Adicione observações sobre o contato (opcional)"
                            value={formData.notes}
                            onChange={(e) =>
                                handleInputChange("notes", e.target.value)
                            }
                            rows={3}
                            disabled={saving}
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={handleClose}
                        disabled={saving}
                    >
                        Cancelar
                    </Button>
                    <Button onClick={handleSave} disabled={saving}>
                        {saving ? (
                            <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Criando...
                            </>
                        ) : (
                            <>
                                <Plus className="w-4 h-4 mr-2" />
                                Criar Contato
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
