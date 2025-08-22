import { useState, useEffect } from "react";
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
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
    Mail,
    Calendar,
    DollarSign,
    Eye,
    Edit2,
    Save,
    X,
    Plus,
    Trash2,
    MoreVertical,
    Clock,
    TrendingUp,
    TrendingDown,
    Phone,
    AlertTriangle,
} from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Contact } from "@/types/dashboard";
import { ContactTagsManager } from "./ContactTagsManager";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { Database } from "@/types/database.types";
import { formatPhoneNumber } from "@/lib/phone-utils";
import { cleanPhoneNumber, isValidBrazilianPhone } from "@/lib/phone-utils";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import { formatLocalDateTime } from "@/lib/date-time-utils";

interface ContactModalProps {
    contact: Contact;
    onClose: () => void;
    onContactUpdate?: (updatedContact: Contact) => void;
    onOpenChat?: (
        contactOrWhatsappNumber: Contact | string,
        dealId?: string
    ) => void;
}

interface DealWithColumn {
    id: string;
    title: string;
    value: number;
    status: string;
    created_at: string;
    appointment_datetime: string | null;
    notes: string | null;
    professional_id: string | null;
    service_id: string | null;
}

type Service = Database["public"]["Tables"]["services"]["Row"];
type Professional = Database["public"]["Tables"]["professionals"]["Row"];
type DealStatus = "open" | "won" | "lost";

export const ContactModal = ({
    contact,
    onClose,
    onContactUpdate,
    onOpenChat,
}: ContactModalProps) => {
    const { user } = useAuth();
    const { toast } = useToast();
    const [deals, setDeals] = useState<DealWithColumn[]>([]);
    const [services, setServices] = useState<Service[]>([]);
    const [professionals, setProfessionals] = useState<Professional[]>([]);
    const [loading, setLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [editedContact, setEditedContact] = useState<Contact>(contact);
    const [saving, setSaving] = useState(false);
    const [phoneError, setPhoneError] = useState("");

    // Estados para CRUD de negócios
    const [isNewDealOpen, setIsNewDealOpen] = useState(false);
    const [isEditDealOpen, setIsEditDealOpen] = useState(false);
    const [editingDeal, setEditingDeal] = useState<DealWithColumn | null>(null);
    const [newDeal, setNewDeal] = useState({
        title: "",
        value: "",
        status: "open" as DealStatus,
        notes: "",
        appointment_datetime: "",
        professional_id: "",
        service_id: "",
    });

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

        // Validar número de telefone se foi alterado
        if (editedContact.whatsapp_number !== contact.whatsapp_number) {
            const cleanedNumber = cleanPhoneNumber(
                editedContact.whatsapp_number
            );
            if (!isValidBrazilianPhone(cleanedNumber)) {
                setPhoneError(
                    "Número de WhatsApp inválido. Use o formato brasileiro com código do país, DDD e número."
                );
                return;
            }

            // Verificar se já existe outro contato com este número
            const { data: existingContact } = await supabase
                .from("contacts")
                .select("id, name")
                .eq("user_id", user.id)
                .eq("whatsapp_number", cleanedNumber)
                .neq("id", contact.id)
                .maybeSingle();

            if (existingContact) {
                setPhoneError(
                    `Este número já está sendo usado pelo contato: ${
                        existingContact.name || "Sem nome"
                    }`
                );
                return;
            }
        }

        try {
            setSaving(true);
            setPhoneError("");

            const updateData: {
                name: string | null;
                email: string | null;
                notes: string | null;
                updated_at: string;
                whatsapp_number?: string;
            } = {
                name: editedContact.name,
                email: editedContact.email,
                notes: editedContact.notes,
                updated_at: new Date().toISOString(),
            };

            // Incluir o número de WhatsApp limpo se foi alterado
            if (editedContact.whatsapp_number !== contact.whatsapp_number) {
                updateData.whatsapp_number = cleanPhoneNumber(
                    editedContact.whatsapp_number
                );
            }

            const { data, error } = await supabase
                .from("contacts")
                .update(updateData)
                .eq("id", contact.id)
                .eq("user_id", user.id)
                .select()
                .single();

            if (error) {
                console.error("Error updating contact:", error);
                toast({
                    title: "Erro",
                    description: "Não foi possível salvar as alterações.",
                    variant: "destructive",
                });
                return;
            }

            // Update the contact in the parent component
            if (onContactUpdate && data) {
                onContactUpdate(data);
            }

            toast({
                title: "Contato atualizado",
                description: "As alterações foram salvas com sucesso.",
            });

            setIsEditing(false);
        } catch (error) {
            console.error("Error updating contact:", error);
            toast({
                title: "Erro",
                description: "Ocorreu um erro inesperado.",
                variant: "destructive",
            });
        } finally {
            setSaving(false);
        }
    };

    const handleCancelEdit = () => {
        setEditedContact(contact);
        setIsEditing(false);
        setPhoneError("");
    };

    const handleViewDeal = (dealId: string) => {
        if (onOpenChat) {
            onClose();
            onOpenChat(contact.whatsapp_number, dealId);
        }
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

    // Funções de CRUD para negócios
    const handleCreateDeal = async () => {
        if (!newDeal.title.trim() || !newDeal.value || !user?.id) return;

        try {
            const dealData = {
                title: newDeal.title.trim(),
                value: parseFloat(newDeal.value),
                status: newDeal.status,
                notes: newDeal.notes.trim() || null,
                appointment_datetime: newDeal.appointment_datetime || null,
                professional_id: newDeal.professional_id || null,
                service_id: newDeal.service_id || null,
                contact_id: contact.id,
                user_id: user.id,
            };

            const { data, error } = await supabase
                .from("deals")
                .insert([dealData])
                .select(
                    `
                    id,
                    title,
                    value,
                    status,
                    created_at,
                    appointment_datetime,
                    notes,
                    professional_id,
                    service_id
                `
                )
                .single();

            if (error) throw error;

            setDeals((prev) => [data, ...prev]);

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

            toast({
                title: "Negócio criado",
                description: "O negócio foi criado com sucesso.",
            });
        } catch (error) {
            console.error("Error creating deal:", error);
            toast({
                title: "Erro",
                description: "Não foi possível criar o negócio.",
                variant: "destructive",
            });
        }
    };

    const handleEditDeal = (deal: DealWithColumn) => {
        setEditingDeal(deal);
        setIsEditDealOpen(true);
    };

    const handleUpdateDeal = async () => {
        if (!editingDeal || !user?.id) return;

        try {
            const updatedData = {
                title: editingDeal.title.trim(),
                value: editingDeal.value,
                status: editingDeal.status,
                notes: editingDeal.notes?.trim() || null,
                appointment_datetime: editingDeal.appointment_datetime || null,
                professional_id: editingDeal.professional_id || null,
                service_id: editingDeal.service_id || null,
            };

            const { data, error } = await supabase
                .from("deals")
                .update(updatedData)
                .eq("id", editingDeal.id)
                .eq("user_id", user.id)
                .select(
                    `
                    id,
                    title,
                    value,
                    status,
                    created_at,
                    appointment_datetime,
                    notes,
                    professional_id,
                    service_id
                `
                )
                .single();

            if (error) throw error;

            setDeals((prev) =>
                prev.map((deal) => (deal.id === editingDeal.id ? data : deal))
            );

            setIsEditDealOpen(false);
            setEditingDeal(null);

            toast({
                title: "Negócio atualizado",
                description: "O negócio foi atualizado com sucesso.",
            });
        } catch (error) {
            console.error("Error updating deal:", error);
            toast({
                title: "Erro",
                description: "Não foi possível atualizar o negócio.",
                variant: "destructive",
            });
        }
    };

    const handleDeleteDeal = async (dealId: string) => {
        if (!window.confirm("Tem certeza que deseja excluir este negócio?")) {
            return;
        }

        if (!user?.id) return;

        try {
            const { error } = await supabase
                .from("deals")
                .delete()
                .eq("id", dealId)
                .eq("user_id", user.id);

            if (error) throw error;

            setDeals((prev) => prev.filter((deal) => deal.id !== dealId));

            toast({
                title: "Negócio excluído",
                description: "O negócio foi excluído com sucesso.",
            });
        } catch (error) {
            console.error("Error deleting deal:", error);
            toast({
                title: "Erro",
                description: "Não foi possível excluir o negócio.",
                variant: "destructive",
            });
        }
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
                        appointment_datetime,
                        notes,
                        professional_id,
                        service_id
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

    // Fetch services for deal creation/editing
    useEffect(() => {
        const fetchServices = async () => {
            if (!user?.id) return;

            try {
                const { data: servicesData, error } = await supabase
                    .from("services")
                    .select("*")
                    .eq("user_id", user.id)
                    .order("name", { ascending: true });

                if (error) {
                    console.error("Error fetching services:", error);
                    return;
                }

                setServices(servicesData || []);
            } catch (error) {
                console.error("Error fetching services:", error);
            }
        };

        fetchServices();
    }, [user?.id]);

    // Fetch professionals for deal creation/editing
    useEffect(() => {
        const fetchProfessionals = async () => {
            if (!user?.id) return;

            try {
                const { data: professionalsData, error } = await supabase
                    .from("professionals")
                    .select("*")
                    .eq("user_id", user.id)
                    .order("name", { ascending: true });

                if (error) {
                    console.error("Error fetching professionals:", error);
                    return;
                }

                setProfessionals(professionalsData || []);
            } catch (error) {
                console.error("Error fetching professionals:", error);
            }
        };

        fetchProfessionals();
    }, [user?.id]);

    // Update editedContact when contact prop changes
    useEffect(() => {
        setEditedContact(contact);
        setPhoneError("");
    }, [contact]);

    const totalDealsValue = deals.reduce(
        (sum, deal) => sum + (deal.value || 0),
        0
    );

    return (
        <>
            <Dialog open={true} onOpenChange={onClose}>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-8">
                    <DialogHeader className="pb-4">
                        <div className="flex items-center justify-between">
                            <DialogTitle className="flex items-center space-x-3">
                                <Avatar className="w-12 h-12">
                                    <AvatarImage
                                        src={
                                            contact.profile_picture_url ||
                                            undefined
                                        }
                                    />
                                    <AvatarFallback className="bg-primary text-primary-foreground">
                                        {getContactInitials(editedContact.name)}
                                    </AvatarFallback>
                                </Avatar>
                                <div>
                                    <h2 className="text-lg font-semibold">
                                        {editedContact.name ||
                                            "Contato sem nome"}
                                    </h2>
                                    <p
                                        className="text-sm font-normal"
                                        style={{ color: "#727272" }}
                                    >
                                        {formatPhoneNumber(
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
                                        <Label htmlFor="whatsapp">
                                            WhatsApp
                                        </Label>
                                        <Input
                                            id="whatsapp"
                                            value={
                                                editedContact.whatsapp_number ||
                                                ""
                                            }
                                            onChange={(e) => {
                                                setEditedContact({
                                                    ...editedContact,
                                                    whatsapp_number:
                                                        e.target.value,
                                                });
                                                setPhoneError("");
                                            }}
                                            placeholder="Número do WhatsApp"
                                            className="h-12"
                                        />
                                        {phoneError && (
                                            <p className="text-sm text-red-600">
                                                {phoneError}
                                            </p>
                                        )}
                                        <Alert className="border-orange-200 bg-orange-50">
                                            <AlertTriangle className="h-4 w-4 text-orange-600" />
                                            <AlertDescription className="text-orange-800">
                                                <strong>Atenção:</strong> A
                                                alteração do número de WhatsApp
                                                pode ocasionar falhas no envio
                                                de mensagens. Mantenha sempre o
                                                padrão: código do país (55) +
                                                DDD + número. Exemplo:
                                                5511999999999
                                            </AlertDescription>
                                        </Alert>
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
                                        <Label htmlFor="notes">
                                            Observações
                                        </Label>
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
                                        <Phone className="w-5 h-5 text-muted-foreground" />
                                        <div>
                                            <span className="text-sm font-medium block">
                                                WhatsApp:
                                            </span>
                                            <span className="text-sm text-muted-foreground">
                                                {formatPhoneNumber(
                                                    contact.whatsapp_number
                                                )}
                                            </span>
                                        </div>
                                    </div>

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
                                <div className="flex items-center space-x-2">
                                    {deals.length > 0 && (
                                        <Badge
                                            variant="outline"
                                            className="px-3 py-1"
                                        >
                                            Total:{" "}
                                            {formatCurrency(totalDealsValue)}
                                        </Badge>
                                    )}
                                    <Button
                                        size="sm"
                                        onClick={() => setIsNewDealOpen(true)}
                                    >
                                        <Plus className="w-4 h-4" />
                                        Novo Negócio
                                    </Button>
                                </div>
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
                                                Nenhum negócio encontrado para
                                                este contato
                                            </p>
                                            <p className="text-sm text-muted-foreground">
                                                Os negócios aparecerão aqui
                                                quando forem criados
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
                                                    <div className="flex items-center space-x-1">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() =>
                                                                handleViewDeal(
                                                                    deal.id
                                                                )
                                                            }
                                                            title="Ver negócio no chat"
                                                        >
                                                            <Eye className="w-4 h-4" />
                                                        </Button>
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger
                                                                asChild
                                                            >
                                                                <Button
                                                                    variant="ghost"
                                                                    size="sm"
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
                                                                    className="text-red-600"
                                                                >
                                                                    <Trash2 className="w-4 h-4 mr-2" />
                                                                    Excluir
                                                                </DropdownMenuItem>
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    </div>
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

            {/* Modal de Novo Negócio */}
            <Dialog open={isNewDealOpen} onOpenChange={setIsNewDealOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Novo Negócio</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div>
                            <Label htmlFor="deal-title">Título</Label>
                            <Input
                                id="deal-title"
                                value={newDeal.title}
                                onChange={(e) =>
                                    setNewDeal({
                                        ...newDeal,
                                        title: e.target.value,
                                    })
                                }
                                placeholder="Digite o título do negócio"
                            />
                        </div>
                        <div>
                            <Label htmlFor="deal-value">Valor</Label>
                            <Input
                                id="deal-value"
                                type="number"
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
                        <div>
                            <Label htmlFor="deal-service">Serviço</Label>
                            <Select
                                value={newDeal.service_id}
                                onValueChange={(value) =>
                                    setNewDeal({
                                        ...newDeal,
                                        service_id: value,
                                    })
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Selecione um serviço" />
                                </SelectTrigger>
                                <SelectContent>
                                    {services.map((service) => (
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
                        <div>
                            <Label htmlFor="deal-professional">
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
                                                a.name.localeCompare(b.name)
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
                        </div>
                        <div>
                            <Label htmlFor="deal-status">Status</Label>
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
                                    <SelectItem value="open">Aberto</SelectItem>
                                    <SelectItem value="won">Ganho</SelectItem>
                                    <SelectItem value="lost">
                                        Perdido
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label htmlFor="deal-date">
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
                                        appointment_datetime: date
                                            ? formatLocalDateTime(date)
                                            : "",
                                    });
                                }}
                                placeholder="Selecione data e horário"
                            />
                        </div>
                        <div>
                            <Label htmlFor="deal-notes">Observações</Label>
                            <Textarea
                                id="deal-notes"
                                value={newDeal.notes}
                                onChange={(e) =>
                                    setNewDeal({
                                        ...newDeal,
                                        notes: e.target.value,
                                    })
                                }
                                placeholder="Observações sobre o negócio"
                                rows={3}
                            />
                        </div>
                        <div className="flex justify-end space-x-2 pt-4">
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
                    </div>
                </DialogContent>
            </Dialog>

            {/* Modal de Editar Negócio */}
            <Dialog open={isEditDealOpen} onOpenChange={setIsEditDealOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Editar Negócio</DialogTitle>
                    </DialogHeader>
                    {editingDeal && (
                        <div className="space-y-4">
                            <div>
                                <Label htmlFor="edit-deal-title">Título</Label>
                                <Input
                                    id="edit-deal-title"
                                    value={editingDeal.title}
                                    onChange={(e) =>
                                        setEditingDeal({
                                            ...editingDeal,
                                            title: e.target.value,
                                        })
                                    }
                                    placeholder="Digite o título do negócio"
                                />
                            </div>
                            <div>
                                <Label htmlFor="edit-deal-value">Valor</Label>
                                <Input
                                    id="edit-deal-value"
                                    type="number"
                                    value={editingDeal.value}
                                    onChange={(e) =>
                                        setEditingDeal({
                                            ...editingDeal,
                                            value: Number(e.target.value),
                                        })
                                    }
                                    placeholder="0.00"
                                />
                            </div>
                            <div>
                                <Label htmlFor="edit-deal-service">
                                    Serviço
                                </Label>
                                <Select
                                    value={editingDeal.service_id || ""}
                                    onValueChange={(value) =>
                                        setEditingDeal({
                                            ...editingDeal,
                                            service_id: value,
                                        })
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Selecione um serviço" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {services.map((service) => (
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
                            <div>
                                <Label htmlFor="edit-deal-professional">
                                    Profissional
                                </Label>
                                <Select
                                    value={editingDeal.professional_id || ""}
                                    onValueChange={(value) =>
                                        setEditingDeal({
                                            ...editingDeal,
                                            professional_id: value || null,
                                        })
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Selecione um profissional" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {[...professionals]
                                            .sort((a, b) =>
                                                a.name.localeCompare(b.name)
                                            )
                                            .map((professional) => (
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
                            <div>
                                <Label htmlFor="edit-deal-status">Status</Label>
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
                            <div>
                                <Label htmlFor="edit-deal-date">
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
                                                ? formatLocalDateTime(date)
                                                : null,
                                        });
                                    }}
                                    placeholder="Selecione data e horário"
                                />
                            </div>
                            <div>
                                <Label htmlFor="edit-deal-notes">
                                    Observações
                                </Label>
                                <Textarea
                                    id="edit-deal-notes"
                                    value={editingDeal.notes || ""}
                                    onChange={(e) =>
                                        setEditingDeal({
                                            ...editingDeal,
                                            notes: e.target.value,
                                        })
                                    }
                                    placeholder="Observações sobre o negócio"
                                    rows={3}
                                />
                            </div>
                            <div className="flex justify-end space-x-2 pt-4">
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
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
};
