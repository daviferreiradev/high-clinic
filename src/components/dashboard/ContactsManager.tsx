import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/components/auth/AuthProvider";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
    Search,
    Filter,
    RefreshCw,
    Users,
    Mail,
    MessageSquare,
    Calendar,
    UserCheck,
    Smartphone,
    Eye,
    Trash2,
    Plus,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ContactTagsManager } from "./ContactTagsManager";
import { ContactFiltersModal, ContactFilters } from "./ContactFiltersModal";
import { ContactModal } from "./ContactModal";
import { NewContactModal } from "./NewContactModal";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Contact, ContactTag, Tag } from "@/types/dashboard";
import { formatPhoneNumber } from "@/lib/phone-utils";

interface ContactsManagerProps {
    onOpenChat?: (
        contactOrWhatsappNumber: Contact | string,
        dealId?: string
    ) => void;
}

export const ContactsManager = ({ onOpenChat }: ContactsManagerProps) => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const { toast } = useToast();
    const [contacts, setContacts] = useState<Contact[]>([]);
    const [contactsLoading, setContactsLoading] = useState(false);
    const [contactsSearchTerm, setContactsSearchTerm] = useState("");
    const [contactsPage, setContactsPage] = useState(1);
    const contactsPerPage = 20;

    // Estados dos modais
    const [showFilters, setShowFilters] = useState(false);
    const [showNewContact, setShowNewContact] = useState(false);
    const [showContactDetails, setShowContactDetails] = useState(false);
    const [selectedContact, setSelectedContact] = useState<Contact | null>(
        null
    );
    const [contactToDelete, setContactToDelete] = useState<Contact | null>(
        null
    );

    // Estado dos filtros
    const [filters, setFilters] = useState<ContactFilters>({
        services: [],
        tags: [],
        hasEmail: null,
        hasNotes: null,
        dateRange: {
            from: null,
            to: null,
        },
    });

    const fetchContacts = useCallback(async () => {
        if (!user?.id) return;

        try {
            setContactsLoading(true);

            let query = supabase
                .from("contacts")
                .select(
                    `
                    *,
                    contact_tags(
                        id,
                        tag_id,
                        tag:tags(
                            id,
                            name,
                            color,
                            user_id,
                            created_at
                        )
                    )
                `
                )
                .eq("user_id", user.id);

            // Aplicar apenas filtros avançados no banco
            if (filters.hasEmail === true) {
                query = query.not("email", "is", null).neq("email", "");
            }

            if (filters.hasNotes === true) {
                query = query.not("notes", "is", null).neq("notes", "");
            }

            if (filters.dateRange.from) {
                query = query.gte(
                    "created_at",
                    filters.dateRange.from.toISOString()
                );
            }

            if (filters.dateRange.to) {
                const endOfDay = new Date(filters.dateRange.to);
                endOfDay.setHours(23, 59, 59, 999);
                query = query.lte("created_at", endOfDay.toISOString());
            }

            // Filtros por serviços (contatos que fizeram negócios com serviços específicos)
            if (filters.services.length > 0) {
                const { data: contactsWithServices } = await supabase
                    .from("deals")
                    .select("contact_id")
                    .in("service_id", filters.services)
                    .eq("user_id", user.id);

                const contactIds =
                    contactsWithServices?.map((d) => d.contact_id) || [];
                if (contactIds.length > 0) {
                    query = query.in("id", contactIds);
                } else {
                    // Se não há contatos com esses serviços, retornar vazio
                    setContacts([]);
                    setContactsLoading(false);
                    return;
                }
            }

            // Buscar todos os dados (sem filtro de busca por texto)
            const { data: contactsData, error: contactsError } =
                await query.order("created_at", { ascending: false });

            if (contactsError) {
                console.error("Error fetching contacts:", contactsError);
                toast({
                    title: "Erro",
                    description: "Não foi possível carregar os contatos.",
                    variant: "destructive",
                });
                return;
            }

            // Processar contatos e aplicar filtros de tags no frontend
            let finalContacts = (contactsData || []).map((contact) => ({
                ...contact,
                contact_tags:
                    contact.contact_tags?.map(
                        (ct: { id: string; tag_id: string; tag: Tag }) => ({
                            id: ct.id,
                            contact_id: contact.id,
                            tag_id: ct.tag_id,
                            tag: ct.tag,
                        })
                    ) || [],
            }));

            if (filters.tags.length > 0) {
                finalContacts = finalContacts.filter((contact) =>
                    contact.contact_tags?.some((ct) =>
                        filters.tags.includes(ct.tag?.id)
                    )
                );
            }

            setContacts(finalContacts);
        } catch (error) {
            console.error("Error fetching contacts:", error);
            toast({
                title: "Erro",
                description: "Não foi possível carregar os contatos.",
                variant: "destructive",
            });
        } finally {
            setContactsLoading(false);
        }
    }, [user?.id, filters, toast]);

    // Função para deletar contato
    const handleDeleteContact = async (contact: Contact) => {
        if (!user?.id) return;

        try {
            const { error } = await supabase
                .from("contacts")
                .delete()
                .eq("id", contact.id)
                .eq("user_id", user.id);

            if (error) throw error;

            toast({
                title: "Contato excluído",
                description: "O contato foi removido com sucesso.",
            });

            // Atualizar lista
            fetchContacts();
        } catch (error) {
            console.error("Erro ao excluir contato:", error);
            toast({
                title: "Erro",
                description: "Não foi possível excluir o contato.",
                variant: "destructive",
            });
        }
        setContactToDelete(null);
    };

    // Função para navegar para o chat
    const handleChatWithContact = (contact: Contact) => {
        if (onOpenChat) {
            // Se a função for passada como prop, usar ela (comportamento do DashboardLayout)
            onOpenChat(contact);
        } else {
            // Fallback: navegar diretamente para a página de chat
            navigate("/chat", { state: { initialContact: contact } });
        }
    };

    // Função para abrir detalhes do contato
    const handleViewContact = (contact: Contact) => {
        setSelectedContact(contact);
        setShowContactDetails(true);
    };

    // Callback para aplicar filtros
    const handleApplyFilters = (newFilters: ContactFilters) => {
        setFilters(newFilters);
        setContactsPage(1); // Reset para primeira página
    };

    // Callback para limpar filtros
    const handleClearFilters = () => {
        setFilters({
            services: [],
            tags: [],
            hasEmail: null,
            hasNotes: null,
            dateRange: {
                from: null,
                to: null,
            },
        });
        setContactsPage(1);
    };

    // Callback para quando um novo contato é criado
    const handleContactCreated = (newContact: Contact) => {
        // Atualizar lista de contatos
        fetchContacts();
    };

    useEffect(() => {
        if (user) {
            fetchContacts();

            // Configurar subscription para atualização em tempo real
            const contactsChannel = supabase
                .channel("contacts-changes")
                .on(
                    "postgres_changes",
                    {
                        event: "*",
                        schema: "public",
                        table: "contacts",
                        filter: `user_id=eq.${user.id}`,
                    },
                    () => {
                        console.log("Contacts changed, refreshing contacts");
                        fetchContacts();
                    }
                )
                .subscribe();

            return () => {
                contactsChannel.unsubscribe();
            };
        }
    }, [user, fetchContacts]);

    // Atualizar busca quando os filtros mudam (não precisa refazer a busca no banco para busca por texto)
    useEffect(() => {
        if (user) {
            fetchContacts();
        }
    }, [filters, user, fetchContacts]);

    const getContactInitials = (name: string | null) => {
        if (!name) return "?";
        return name
            .split(" ")
            .map((word) => word[0])
            .join("")
            .toUpperCase()
            .slice(0, 2);
    };

    const formatDate = (dateString: string | null) => {
        if (!dateString) return "Data não disponível";
        return new Intl.DateTimeFormat("pt-BR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        }).format(new Date(dateString));
    };

    const isRecentContact = (dateString: string | null) => {
        if (!dateString) return false;
        const created = new Date(dateString);
        const now = new Date();
        const diffHours =
            (now.getTime() - created.getTime()) / (1000 * 60 * 60);
        return diffHours <= 24; // Últimas 24 horas
    };

    // Função para filtrar contatos no frontend
    const getFilteredContacts = () => {
        return contacts.filter((contact) => {
            // Aplicar filtro de busca por texto
            if (contactsSearchTerm.trim()) {
                const searchTerm = contactsSearchTerm.trim().toLowerCase();
                const nameMatch =
                    contact.name?.toLowerCase().includes(searchTerm) || false;
                const phoneMatch = contact.whatsapp_number
                    .toLowerCase()
                    .includes(searchTerm);

                if (!nameMatch && !phoneMatch) {
                    return false;
                }
            }

            return true;
        });
    };

    const filteredContacts = getFilteredContacts();
    const totalPages = Math.ceil(filteredContacts.length / contactsPerPage);
    const paginatedContacts = filteredContacts.slice(
        (contactsPage - 1) * contactsPerPage,
        contactsPage * contactsPerPage
    );

    return (
        <div className="space-y-6 min-w-0 p-8">
            <div>
                <h2 className="text-2xl font-semibold tracking-tight mb-1">
                    Gerenciar Contatos
                </h2>
                <p className="text-muted-foreground">
                    Visualize e gerencie todos os seus contatos e leads do
                    WhatsApp
                </p>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center space-x-2">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                            placeholder="Buscar por nome ou telefone..."
                            className="pl-10 w-64"
                            value={contactsSearchTerm}
                            onChange={(e) => {
                                setContactsSearchTerm(e.target.value);
                                setContactsPage(1); // Reset para primeira página ao buscar
                            }}
                        />
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => fetchContacts()}
                        disabled={contactsLoading}
                    >
                        <RefreshCw
                            className={`w-4 h-4 mr-2 ${
                                contactsLoading ? "animate-spin" : ""
                            }`}
                        />
                        Atualizar
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowFilters(true)}
                    >
                        <Filter className="w-4 h-4 mr-2" />
                        Filtrar
                        {(filters.services.length > 0 ||
                            filters.tags.length > 0 ||
                            filters.hasEmail !== null ||
                            filters.hasNotes !== null ||
                            filters.dateRange.from ||
                            filters.dateRange.to) && (
                            <Badge
                                variant="secondary"
                                className="ml-2 h-4 px-1 text-xs"
                            >
                                {
                                    [
                                        ...filters.services,
                                        ...filters.tags,
                                        ...(filters.hasEmail !== null
                                            ? ["email"]
                                            : []),
                                        ...(filters.hasNotes !== null
                                            ? ["notes"]
                                            : []),
                                        ...(filters.dateRange.from ||
                                        filters.dateRange.to
                                            ? ["date"]
                                            : []),
                                    ].length
                                }
                            </Badge>
                        )}
                    </Button>
                </div>
                <div className="flex items-center space-x-2">
                    <Button
                        size="sm"
                        onClick={() => setShowNewContact(true)}
                        className="bg-primary hover:bg-primary/90"
                    >
                        <Plus className="w-4 h-4 mr-2" />
                        Novo Contato
                    </Button>
                    <Badge variant="secondary" className="px-3 py-1">
                        {filteredContacts.length} de {contacts.length} contatos
                    </Badge>
                </div>
            </div>

            {/* Estatísticas resumidas */}
            {!contactsLoading && contacts.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center space-x-2">
                                <Users className="h-5 w-5 text-blue-600" />
                                <div>
                                    <p className="text-sm text-muted-foreground">
                                        Total de Contatos
                                    </p>
                                    <p className="text-2xl font-bold text-blue-600">
                                        {contacts.length}
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center space-x-2">
                                <Mail className="h-5 w-5 text-green-600" />
                                <div>
                                    <p className="text-sm text-muted-foreground">
                                        Com E-mail
                                    </p>
                                    <p className="text-2xl font-bold text-green-600">
                                        {contacts.filter((c) => c.email).length}
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center space-x-2">
                                <MessageSquare className="h-5 w-5 text-purple-600" />
                                <div>
                                    <p className="text-sm text-muted-foreground">
                                        Com Observações
                                    </p>
                                    <p className="text-2xl font-bold text-purple-600">
                                        {contacts.filter((c) => c.notes).length}
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center space-x-2">
                                <Calendar className="h-5 w-5 text-orange-600" />
                                <div>
                                    <p className="text-sm text-muted-foreground">
                                        Novos (7 dias)
                                    </p>
                                    <p className="text-2xl font-bold text-orange-600">
                                        {
                                            contacts.filter((c) => {
                                                if (!c.created_at) return false;
                                                const created = new Date(
                                                    c.created_at
                                                );
                                                const sevenDaysAgo = new Date();
                                                sevenDaysAgo.setDate(
                                                    sevenDaysAgo.getDate() - 7
                                                );
                                                return created >= sevenDaysAgo;
                                            }).length
                                        }
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}

            {contactsLoading ? (
                <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    <span className="ml-3 text-muted-foreground">
                        Carregando contatos...
                    </span>
                </div>
            ) : filteredContacts.length === 0 ? (
                <div className="text-center py-12">
                    <UserCheck className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                    {contactsSearchTerm ? (
                        <>
                            <h3 className="text-xl font-semibold mb-2">
                                Nenhum contato encontrado
                            </h3>
                            <p className="text-muted-foreground">
                                Tente buscar com termos diferentes ou{" "}
                                <button
                                    onClick={() => setContactsSearchTerm("")}
                                    className="text-primary underline"
                                >
                                    limpe o filtro
                                </button>
                                .
                            </p>
                        </>
                    ) : (
                        <>
                            <h3 className="text-2xl font-bold mb-2">
                                Nenhum contato ainda
                            </h3>
                            <p className="text-muted-foreground">
                                Conecte o WhatsApp para começar a receber
                                contatos automaticamente.
                            </p>
                        </>
                    )}
                </div>
            ) : (
                <div className="space-y-4">
                    <div className="grid gap-4">
                        {paginatedContacts.map((contact) => (
                            <Card
                                key={contact.id}
                                className="hover:shadow-md transition-shadow cursor-pointer group"
                            >
                                <CardContent className="p-4 sm:p-6">
                                    <div className="flex items-start justify-between">
                                        <div className="flex items-start space-x-4 flex-1 min-w-0">
                                            <div className="relative">
                                                <Avatar className="h-12 w-12 flex-shrink-0">
                                                    <AvatarImage
                                                        src={
                                                            contact.profile_picture_url ||
                                                            undefined
                                                        }
                                                        alt={
                                                            contact.name ||
                                                            "Contato"
                                                        }
                                                    />
                                                    <AvatarFallback className="bg-secondary text-secondary-foreground">
                                                        {getContactInitials(
                                                            contact.name
                                                        )}
                                                    </AvatarFallback>
                                                </Avatar>
                                                {/* Indicador de status (poderia ser dinâmico no futuro) */}
                                                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-gray-400 border-2 border-white rounded-full"></div>
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center space-x-2 mb-1">
                                                    <h3 className="text-lg font-semibold truncate">
                                                        {contact.name ||
                                                            "Contato sem nome"}
                                                    </h3>
                                                    {isRecentContact(
                                                        contact.created_at
                                                    ) && (
                                                        <Badge
                                                            variant="secondary"
                                                            className="flex-shrink-0 text-xs bg-green-100 text-green-800"
                                                        >
                                                            Novo
                                                        </Badge>
                                                    )}
                                                </div>
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2">
                                                    <div className="flex items-center text-sm text-muted-foreground">
                                                        <Smartphone className="w-4 h-4 mr-1 flex-shrink-0" />
                                                        <span className="truncate">
                                                            {formatPhoneNumber(
                                                                contact.whatsapp_number
                                                            )}
                                                        </span>
                                                    </div>
                                                    {contact.email && (
                                                        <div className="flex items-center text-sm text-muted-foreground">
                                                            <Mail className="w-4 h-4 mr-1 flex-shrink-0" />
                                                            <span className="truncate">
                                                                {contact.email}
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                                {/* Contact Tags */}
                                                {contact.contact_tags &&
                                                    contact.contact_tags
                                                        .length > 0 && (
                                                        <div className="mb-2">
                                                            <ContactTagsManager
                                                                contactId={
                                                                    contact.id
                                                                }
                                                                maxTags={5}
                                                            />
                                                        </div>
                                                    )}
                                                <div className="text-xs text-muted-foreground">
                                                    Adicionado em{" "}
                                                    {formatDate(
                                                        contact.created_at
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex flex-col sm:flex-row items-end sm:items-center space-y-2 sm:space-y-0 sm:space-x-2 flex-shrink-0 ml-4">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="bg-green-50 hover:bg-green-100 border-green-200 text-green-700 text-xs sm:text-sm w-full sm:w-auto"
                                                onClick={() =>
                                                    handleChatWithContact(
                                                        contact
                                                    )
                                                }
                                            >
                                                <MessageSquare className="w-4 h-4 mr-1 sm:mr-2" />
                                                <span className="hidden sm:inline">
                                                    Conversar
                                                </span>
                                                <span className="sm:hidden">
                                                    Chat
                                                </span>
                                            </Button>
                                            <div className="flex space-x-1">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="text-xs"
                                                    onClick={() =>
                                                        handleViewContact(
                                                            contact
                                                        )
                                                    }
                                                >
                                                    <Eye className="w-4 h-4" />
                                                    <span className="sr-only">
                                                        Ver detalhes
                                                    </span>
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="text-xs text-red-600 hover:bg-red-50 hover:border-red-200"
                                                    onClick={() =>
                                                        setContactToDelete(
                                                            contact
                                                        )
                                                    }
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                    <span className="sr-only">
                                                        Excluir contato
                                                    </span>
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                    {contact.notes && (
                                        <div className="mt-4 p-3 bg-muted rounded-lg">
                                            <p className="text-sm text-muted-foreground">
                                                <strong>Observações:</strong>{" "}
                                                {contact.notes}
                                            </p>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        ))}
                    </div>

                    {totalPages > 1 && (
                        <div className="flex items-center justify-between pt-6">
                            <div className="text-sm text-muted-foreground">
                                Mostrando{" "}
                                {(contactsPage - 1) * contactsPerPage + 1} a{" "}
                                {Math.min(
                                    contactsPage * contactsPerPage,
                                    filteredContacts.length
                                )}{" "}
                                de {filteredContacts.length} contatos
                            </div>
                            <div className="flex items-center space-x-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        setContactsPage((prev) =>
                                            Math.max(1, prev - 1)
                                        )
                                    }
                                    disabled={contactsPage === 1}
                                >
                                    Anterior
                                </Button>
                                <div className="flex items-center space-x-1">
                                    {Array.from(
                                        {
                                            length: Math.min(5, totalPages),
                                        },
                                        (_, i) => {
                                            let pageNum;
                                            if (totalPages <= 5) {
                                                pageNum = i + 1;
                                            } else if (contactsPage <= 3) {
                                                pageNum = i + 1;
                                            } else if (
                                                contactsPage >=
                                                totalPages - 2
                                            ) {
                                                pageNum = totalPages - 4 + i;
                                            } else {
                                                pageNum = contactsPage - 2 + i;
                                            }

                                            return (
                                                <Button
                                                    key={pageNum}
                                                    variant={
                                                        contactsPage === pageNum
                                                            ? "default"
                                                            : "outline"
                                                    }
                                                    size="sm"
                                                    onClick={() =>
                                                        setContactsPage(pageNum)
                                                    }
                                                    className="w-8 h-8 p-0"
                                                >
                                                    {pageNum}
                                                </Button>
                                            );
                                        }
                                    )}
                                </div>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        setContactsPage((prev) =>
                                            Math.min(totalPages, prev + 1)
                                        )
                                    }
                                    disabled={contactsPage === totalPages}
                                >
                                    Próxima
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Modal de Filtros */}
            <ContactFiltersModal
                isOpen={showFilters}
                onClose={() => setShowFilters(false)}
                filters={filters}
                onApplyFilters={handleApplyFilters}
                onClearFilters={handleClearFilters}
            />

            {/* Modal de Novo Contato */}
            <NewContactModal
                isOpen={showNewContact}
                onClose={() => setShowNewContact(false)}
                onContactCreated={handleContactCreated}
            />

            {/* Modal de Detalhes do Contato */}
            {selectedContact && (
                <ContactModal
                    contact={selectedContact}
                    onClose={() => {
                        setShowContactDetails(false);
                        setSelectedContact(null);
                    }}
                    onContactUpdate={(updatedContact) => {
                        // Atualizar lista após edição
                        fetchContacts();
                    }}
                    onOpenChat={onOpenChat}
                />
            )}

            {/* Dialog de Confirmação de Exclusão */}
            <AlertDialog
                open={!!contactToDelete}
                onOpenChange={() => setContactToDelete(null)}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Excluir Contato</AlertDialogTitle>
                        <AlertDialogDescription>
                            Tem certeza que deseja excluir o contato{" "}
                            <strong>
                                {contactToDelete?.name ||
                                    contactToDelete?.whatsapp_number}
                            </strong>
                            ? Esta ação não pode ser desfeita e removerá também
                            todas as mensagens, negócios e tags associadas a
                            este contato.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() =>
                                contactToDelete &&
                                handleDeleteContact(contactToDelete)
                            }
                            className="bg-red-600 hover:bg-red-700"
                        >
                            Excluir
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
};
