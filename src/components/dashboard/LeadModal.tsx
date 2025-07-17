import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import {
    ArrowLeft,
    Calendar,
    DollarSign,
    Edit3,
    Save,
    X,
    MessageSquare,
    Phone,
    Clock,
    User,
    Building,
    MapPin,
    Mail,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface Contact {
    id: string;
    name: string | null;
    whatsapp_number: string;
    profile_picture_url: string | null;
    email: string | null;
    notes: string | null;
}

interface Deal {
    id: string;
    title: string;
    value: number;
    status: string;
    contact: Contact;
    created_at: string;
    expected_close_date: string | null;
    notes: string | null;
    currency: string;
}

interface LeadModalProps {
    deal: Deal;
    onClose: () => void;
}

export const LeadModal = ({ deal, onClose }: LeadModalProps) => {
    const { user } = useAuth();
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [contactData, setContactData] = useState({
        name: deal.contact.name || "",
        email: deal.contact.email || "",
        notes: deal.contact.notes || "",
    });
    const [dealData, setDealData] = useState({
        title: deal.title,
        value: deal.value,
        notes: deal.notes || "",
        expected_close_date: deal.expected_close_date || "",
    });

    const getContactInitials = (name: string | null) => {
        if (!name || name.trim() === "") return "?";
        return name
            .split(" ")
            .map((word) => word[0])
            .join("")
            .toUpperCase()
            .slice(0, 2);
    };

    const formatWhatsAppNumber = (number: string) => {
        const cleaned = number.replace(/\D/g, "");
        if (cleaned.length === 13 && cleaned.startsWith("55")) {
            const formatted = cleaned.slice(2);
            return `(${formatted.slice(0, 2)}) ${formatted.slice(
                2,
                7
            )}-${formatted.slice(7)}`;
        }
        return number;
    };

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL",
        }).format(value);
    };

    const handleSaveContact = async () => {
        if (!user) return;

        setLoading(true);
        try {
            const { error } = await supabase
                .from("contacts")
                .update({
                    name: contactData.name || null,
                    email: contactData.email || null,
                    notes: contactData.notes || null,
                })
                .eq("id", deal.contact.id);

            if (error) {
                console.error("Error updating contact:", error);
                toast({
                    title: "Erro ao salvar contato",
                    description: "Não foi possível salvar as alterações.",
                    variant: "destructive",
                });
                return;
            }

            toast({
                title: "Contato atualizado",
                description: "As informações do contato foram salvas.",
            });

            setIsEditing(false);
        } catch (error) {
            console.error("Error saving contact:", error);
            toast({
                title: "Erro ao salvar contato",
                description: "Ocorreu um erro inesperado.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const handleSaveDeal = async () => {
        if (!user) return;

        setLoading(true);
        try {
            const { error } = await supabase
                .from("deals")
                .update({
                    title: dealData.title,
                    value: dealData.value,
                    notes: dealData.notes || null,
                    expected_close_date: dealData.expected_close_date || null,
                })
                .eq("id", deal.id);

            if (error) {
                console.error("Error updating deal:", error);
                toast({
                    title: "Erro ao salvar negociação",
                    description: "Não foi possível salvar as alterações.",
                    variant: "destructive",
                });
                return;
            }

            toast({
                title: "Negociação atualizada",
                description: "As informações da negociação foram salvas.",
            });

            setIsEditing(false);
        } catch (error) {
            console.error("Error saving deal:", error);
            toast({
                title: "Erro ao salvar negociação",
                description: "Ocorreu um erro inesperado.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        await Promise.all([handleSaveContact(), handleSaveDeal()]);
    };

    const modalContent = (
        <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 animate-fade-in"
            style={{
                position: "fixed",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                width: "100vw",
                height: "100vh",
                margin: 0,
                padding: "1rem",
            }}
            onClick={(e) => {
                if (e.target === e.currentTarget) {
                    onClose();
                }
            }}
        >
            <div
                className="bg-background border border-border rounded-lg shadow-2xl w-full max-w-4xl h-[85vh] flex flex-col animate-scale-in"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="bg-card border-b border-border p-4 rounded-t-lg">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={onClose}
                            >
                                <ArrowLeft className="w-4 h-4" />
                            </Button>

                            <Avatar className="w-10 h-10">
                                <AvatarImage
                                    src={
                                        deal.contact.profile_picture_url || undefined
                                    }
                                />
                                <AvatarFallback>
                                    {getContactInitials(deal.contact.name)}
                                </AvatarFallback>
                            </Avatar>

                            <div>
                                <h3 className="font-semibold text-lg">
                                    {deal.contact.name || "Sem nome"}
                                </h3>
                                <p className="text-sm text-muted-foreground">
                                    {formatWhatsAppNumber(deal.contact.whatsapp_number)}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center space-x-2">
                            <Badge
                                variant={
                                    deal.status === "won"
                                        ? "default"
                                        : deal.status === "lost"
                                        ? "destructive"
                                        : "secondary"
                                }
                            >
                                {deal.status === "won"
                                    ? "Ganha"
                                    : deal.status === "lost"
                                    ? "Perdida"
                                    : "Em andamento"}
                            </Badge>

                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setIsEditing(!isEditing)}
                            >
                                {isEditing ? (
                                    <X className="w-4 h-4" />
                                ) : (
                                    <Edit3 className="w-4 h-4" />
                                )}
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Content */}
                <ScrollArea className="flex-1 p-6">
                    <div className="space-y-6">
                        {/* Deal Information */}
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <h4 className="text-lg font-semibold flex items-center">
                                    <DollarSign className="w-5 h-5 mr-2" />
                                    Negociação
                                </h4>
                                <span className="text-2xl font-bold text-success">
                                    {formatCurrency(deal.value)}
                                </span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="deal-title">Título da Negociação</Label>
                                    <Input
                                        id="deal-title"
                                        value={dealData.title}
                                        onChange={(e) =>
                                            setDealData((prev) => ({
                                                ...prev,
                                                title: e.target.value,
                                            }))
                                        }
                                        disabled={!isEditing}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="deal-value">Valor</Label>
                                    <Input
                                        id="deal-value"
                                        type="number"
                                        value={dealData.value}
                                        onChange={(e) =>
                                            setDealData((prev) => ({
                                                ...prev,
                                                value: Number(e.target.value),
                                            }))
                                        }
                                        disabled={!isEditing}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="expected-close">Data Prevista</Label>
                                    <Input
                                        id="expected-close"
                                        type="date"
                                        value={dealData.expected_close_date}
                                        onChange={(e) =>
                                            setDealData((prev) => ({
                                                ...prev,
                                                expected_close_date: e.target.value,
                                            }))
                                        }
                                        disabled={!isEditing}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label>Criado em</Label>
                                    <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                                        <Clock className="w-4 h-4" />
                                        <span>
                                            {format(
                                                new Date(deal.created_at),
                                                "dd 'de' MMMM 'de' yyyy 'às' HH:mm",
                                                { locale: ptBR }
                                            )}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="deal-notes">Observações da Negociação</Label>
                                <Textarea
                                    id="deal-notes"
                                    value={dealData.notes}
                                    onChange={(e) =>
                                        setDealData((prev) => ({
                                            ...prev,
                                            notes: e.target.value,
                                        }))
                                    }
                                    disabled={!isEditing}
                                    rows={3}
                                />
                            </div>
                        </div>

                        <Separator />

                        {/* Contact Information */}
                        <div className="space-y-4">
                            <h4 className="text-lg font-semibold flex items-center">
                                <User className="w-5 h-5 mr-2" />
                                Informações do Contato
                            </h4>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="contact-name">Nome</Label>
                                    <Input
                                        id="contact-name"
                                        value={contactData.name}
                                        onChange={(e) =>
                                            setContactData((prev) => ({
                                                ...prev,
                                                name: e.target.value,
                                            }))
                                        }
                                        disabled={!isEditing}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="contact-email">Email</Label>
                                    <Input
                                        id="contact-email"
                                        type="email"
                                        value={contactData.email}
                                        onChange={(e) =>
                                            setContactData((prev) => ({
                                                ...prev,
                                                email: e.target.value,
                                            }))
                                        }
                                        disabled={!isEditing}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label>WhatsApp</Label>
                                    <div className="flex items-center space-x-2 text-sm">
                                        <Phone className="w-4 h-4 text-muted-foreground" />
                                        <span>{formatWhatsAppNumber(deal.contact.whatsapp_number)}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="contact-notes">Observações do Contato</Label>
                                <Textarea
                                    id="contact-notes"
                                    value={contactData.notes}
                                    onChange={(e) =>
                                        setContactData((prev) => ({
                                            ...prev,
                                            notes: e.target.value,
                                        }))
                                    }
                                    disabled={!isEditing}
                                    rows={3}
                                />
                            </div>
                        </div>

                        <Separator />

                        {/* Quick Actions */}
                        <div className="space-y-4">
                            <h4 className="text-lg font-semibold">Ações Rápidas</h4>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                <Button variant="outline" className="flex items-center justify-center space-x-2">
                                    <MessageSquare className="w-4 h-4" />
                                    <span>Enviar Mensagem</span>
                                </Button>
                                <Button variant="outline" className="flex items-center justify-center space-x-2">
                                    <Calendar className="w-4 h-4" />
                                    <span>Agendar Consulta</span>
                                </Button>
                                <Button variant="outline" className="flex items-center justify-center space-x-2">
                                    <Mail className="w-4 h-4" />
                                    <span>Enviar Orçamento</span>
                                </Button>
                            </div>
                        </div>
                    </div>
                </ScrollArea>

                {/* Footer */}
                {isEditing && (
                    <div className="bg-card border-t border-border p-4 rounded-b-lg">
                        <div className="flex items-center justify-end space-x-2">
                            <Button
                                variant="ghost"
                                onClick={() => setIsEditing(false)}
                            >
                                Cancelar
                            </Button>
                            <Button
                                onClick={handleSave}
                                disabled={loading}
                            >
                                {loading ? (
                                    <span className="flex items-center space-x-2">
                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        <span>Salvando...</span>
                                    </span>
                                ) : (
                                    <span className="flex items-center space-x-2">
                                        <Save className="w-4 h-4" />
                                        <span>Salvar</span>
                                    </span>
                                )}
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );

    return createPortal(modalContent, document.body);
};