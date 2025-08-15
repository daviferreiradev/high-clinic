import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Mail, Calendar, DollarSign, Eye, Edit2, Save, X } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Contact } from "@/types/dashboard";
import { ContactTagsManager } from "./ContactTagsManager";

interface ContactModalProps {
    contact: Contact;
    onClose: () => void;
    onContactUpdate?: (updatedContact: Contact) => void;
}

interface DealWithColumn {
    id: string;
    title: string;
    value: number;
    status: string;
    created_at: string;
    expected_close_date: string;
    notes: string;
    currency: string;
    pipeline_column_id: string;
    pipeline_columns: {
        name: string;
        color: string;
    };
}

export const ContactModal = ({
    contact,
    onClose,
    onContactUpdate,
}: ContactModalProps) => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [deals, setDeals] = useState<DealWithColumn[]>([]);
    const [loading, setLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [editedContact, setEditedContact] = useState<Contact>(contact);
    const [saving, setSaving] = useState(false);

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

    const getContactInitials = (name: string) => {
        if (!name || name.trim() === "") return "?";
        return name
            .split(" ")
            .map((word) => word[0])
            .join("")
            .toUpperCase()
            .slice(0, 2);
    };

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL",
        }).format(value);
    };

    const formatFixedDate = (dateString: string) => {
        return format(new Date(dateString), "dd/MM/yyyy 'às' HH:mm", {
            locale: ptBR,
        });
    };

    const handleSaveContact = async () => {
        if (!user?.id) return;

        try {
            setSaving(true);

            const { data, error } = await supabase
                .from("contacts")
                .update({
                    name: editedContact.name,
                    email: editedContact.email,
                    notes: editedContact.notes,
                    updated_at: new Date().toISOString(),
                })
                .eq("id", contact.id)
                .eq("user_id", user.id)
                .select()
                .single();

            if (error) {
                console.error("Error updating contact:", error);
                return;
            }

            // Update the contact in the parent component
            if (onContactUpdate && data) {
                onContactUpdate(data);
            }

            setIsEditing(false);
        } catch (error) {
            console.error("Error updating contact:", error);
        } finally {
            setSaving(false);
        }
    };

    const handleCancelEdit = () => {
        setEditedContact(contact);
        setIsEditing(false);
    };

    const handleViewDeal = (dealId: string) => {
        // Fecha o modal e navega para o chat com o contato selecionado
        onClose();
        // Adiciona um timestamp para forçar navegação mesmo se for o mesmo contato
        const timestamp = Date.now();
        navigate(`/?view=chat&contact=${contact.id}&t=${timestamp}`, {
            replace: true,
        });
    };

    const getStatusBadge = (status: string) => {
        const statusConfig = {
            won: {
                label: "Ganho",
                className: "bg-green-100 text-green-800 border-green-200",
            },
            lost: {
                label: "Perdido",
                className: "bg-red-100 text-red-800 border-red-200",
            },
            open: {
                label: "Aberto",
                className: "bg-yellow-100 text-yellow-800 border-yellow-200",
            },
        };

        return (
            statusConfig[status as keyof typeof statusConfig] ||
            statusConfig.open
        );
    };

    // Fetch deals for this contact
    useEffect(() => {
        const fetchContactDeals = async () => {
            if (!contact.id || !user?.id) return;

            try {
                setLoading(true);

                const { data: dealsData, error } = await supabase
                    .from("deals")
                    .select(
                        `
                        id,
                        title,
                        value,
                        status,
                        created_at,
                        expected_close_date,
                        notes,
                        currency,
                        pipeline_column_id,
                        pipeline_columns(name, color)
                      `
                    )
                    .eq("contact_id", contact.id)
                    .order("created_at", { ascending: false });

                if (error) {
                    console.error("Error fetching contact deals:", error);
                    return;
                }

                setDeals(dealsData || []);
            } catch (error) {
                console.error("Error fetching contact deals:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchContactDeals();
    }, [contact.id, user?.id]);

    // Update editedContact when contact prop changes
    useEffect(() => {
        setEditedContact(contact);
    }, [contact]);

    const totalDealsValue = deals.reduce(
        (sum, deal) => sum + (deal.value || 0),
        0
    );

    return (
        <Dialog open={true} onOpenChange={onClose}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-8">
                <DialogHeader className="pb-4">
                    <div className="flex items-center justify-between">
                        <DialogTitle className="flex items-center space-x-3">
                            <Avatar className="w-12 h-12">
                                <AvatarImage
                                    src={
                                        contact.profile_picture_url || undefined
                                    }
                                />
                                <AvatarFallback className="bg-primary text-primary-foreground">
                                    {getContactInitials(editedContact.name)}
                                </AvatarFallback>
                            </Avatar>
                            <div>
                                <h2 className="text-lg font-semibold">
                                    {editedContact.name || "Contato sem nome"}
                                </h2>
                                <p
                                    className="text-sm font-normal"
                                    style={{ color: "#727272" }}
                                >
                                    {formatWhatsAppNumber(
                                        contact.whatsapp_number
                                    )}
                                </p>
                            </div>
                        </DialogTitle>
                        <div className="flex items-center space-x-2">
                            {isEditing ? (
                                <>
                                    <Button
                                        onClick={handleSaveContact}
                                        disabled={saving}
                                        size="sm"
                                        variant="default"
                                    >
                                        <Save className="w-4 h-4 mr-1" />
                                        {saving ? "Salvando..." : "Salvar"}
                                    </Button>
                                    <Button
                                        onClick={handleCancelEdit}
                                        size="sm"
                                        variant="outline"
                                    >
                                        <X className="w-4 h-4 mr-1" />
                                        Cancelar
                                    </Button>
                                </>
                            ) : (
                                <Button
                                    onClick={() => setIsEditing(true)}
                                    size="sm"
                                    variant="outline"
                                >
                                    <Edit2 className="w-4 h-4 mr-1" />
                                    Editar
                                </Button>
                            )}
                        </div>
                    </div>
                </DialogHeader>

                <div className="space-y-8">
                    {/* Basic Contact Info */}
                    <div className="space-y-6">
                        {isEditing ? (
                            <div className="space-y-6">
                                <div className="space-y-3">
                                    <Label htmlFor="name">Nome</Label>
                                    <Input
                                        id="name"
                                        value={editedContact.name || ""}
                                        onChange={(e) =>
                                            setEditedContact({
                                                ...editedContact,
                                                name: e.target.value,
                                            })
                                        }
                                        placeholder="Nome do contato"
                                        className="h-12"
                                    />
                                </div>

                                <div className="space-y-3">
                                    <Label htmlFor="email">Email</Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        value={editedContact.email || ""}
                                        onChange={(e) =>
                                            setEditedContact({
                                                ...editedContact,
                                                email: e.target.value,
                                            })
                                        }
                                        placeholder="email@exemplo.com"
                                        className="h-12"
                                    />
                                </div>

                                <div className="space-y-3">
                                    <Label htmlFor="notes">Observações</Label>
                                    <Textarea
                                        id="notes"
                                        value={editedContact.notes || ""}
                                        onChange={(e) =>
                                            setEditedContact({
                                                ...editedContact,
                                                notes: e.target.value,
                                            })
                                        }
                                        placeholder="Observações sobre o contato..."
                                        rows={4}
                                        className="min-h-[100px]"
                                    />
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-6">
                                <div className="flex items-center space-x-3">
                                    <Mail className="w-5 h-5 text-muted-foreground" />
                                    <div>
                                        <span className="text-sm font-medium block">
                                            E-mail:
                                        </span>
                                        <span className="text-sm text-muted-foreground">
                                            {editedContact.email ||
                                                "Não informado"}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex items-center space-x-3">
                                    <Calendar className="w-5 h-5 text-muted-foreground" />
                                    <div>
                                        <span className="text-sm font-medium block">
                                            Data de criação:
                                        </span>
                                        <span className="text-sm text-muted-foreground">
                                            {formatFixedDate(
                                                contact.created_at
                                            )}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {!isEditing && editedContact.notes && (
                            <div>
                                <span className="text-sm font-medium block mb-2">
                                    Observações:
                                </span>
                                <p className="text-sm text-muted-foreground leading-relaxed">
                                    {editedContact.notes}
                                </p>
                            </div>
                        )}

                        {!isEditing && !editedContact.notes && (
                            <div className="p-4 bg-muted/30 rounded-lg">
                                <span className="text-sm font-medium block mb-2">
                                    Observações:
                                </span>
                                <p className="text-sm text-muted-foreground italic">
                                    Nenhuma observação cadastrada
                                </p>
                            </div>
                        )}

                        {/* Contact Tags */}
                        <div className="pt-2">
                            <h4 className="text-sm font-medium mb-4">
                                Tags do contato:
                            </h4>
                            <ContactTagsManager
                                contactId={contact.id}
                                maxTags={5}
                            />
                        </div>
                    </div>

                    <Separator className="my-8" />

                    {/* Deals Summary */}
                    <div>
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-lg font-semibold flex items-center space-x-3">
                                <DollarSign className="w-6 h-6" />
                                <span>Negócios ({deals.length})</span>
                            </h3>
                            {deals.length > 0 && (
                                <Badge variant="outline" className="px-3 py-1">
                                    Total: {formatCurrency(totalDealsValue)}
                                </Badge>
                            )}
                        </div>

                        {loading ? (
                            <div className="text-center py-12">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                                <p className="text-sm text-muted-foreground mt-4">
                                    Carregando negócios...
                                </p>
                            </div>
                        ) : (
                            <>
                                {deals.length === 0 ? (
                                    <div className="text-center py-12 bg-muted/30 rounded-lg">
                                        <DollarSign className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
                                        <p className="text-muted-foreground font-medium">
                                            Nenhum negócio encontrado para este
                                            contato
                                        </p>
                                        <p className="text-sm text-muted-foreground">
                                            Os negócios aparecerão aqui quando
                                            forem criados
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {deals.map((deal) => (
                                            <div
                                                key={deal.id}
                                                className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                                            >
                                                <div className="flex-1">
                                                    <h4 className="font-medium text-base mb-2">
                                                        {deal.title}
                                                    </h4>
                                                    <div className="flex items-center space-x-4">
                                                        <span className="text-sm font-semibold text-green-600">
                                                            {formatCurrency(
                                                                deal.value
                                                            )}
                                                        </span>
                                                        <Badge
                                                            variant="outline"
                                                            className={`text-xs ${
                                                                getStatusBadge(
                                                                    deal.status
                                                                ).className
                                                            }`}
                                                        >
                                                            {
                                                                getStatusBadge(
                                                                    deal.status
                                                                ).label
                                                            }
                                                        </Badge>
                                                        <span className="text-xs text-muted-foreground">
                                                            {formatDistanceToNow(
                                                                new Date(
                                                                    deal.created_at
                                                                ),
                                                                {
                                                                    addSuffix:
                                                                        true,
                                                                    locale: ptBR,
                                                                }
                                                            )}
                                                        </span>
                                                    </div>
                                                </div>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="ml-4"
                                                    onClick={() =>
                                                        handleViewDeal(deal.id)
                                                    }
                                                    title="Ver negócio no chat"
                                                >
                                                    <Eye className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};
