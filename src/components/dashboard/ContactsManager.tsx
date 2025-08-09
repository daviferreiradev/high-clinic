import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
    Search,
    Plus,
    Filter,
    RefreshCw,
    Users,
    Mail,
    MessageSquare,
    Calendar,
    UserCheck,
    Smartphone,
    Eye,
    Edit,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ContactTagsManager } from "./ContactTagsManager";

interface Contact {
    id: string;
    name: string | null;
    whatsapp_number: string;
    profile_picture_url: string | null;
    email: string | null;
    notes: string | null;
    created_at: string | null;
    updated_at: string | null;
    user_id: string;
    contact_tags?: ContactTag[];
}

interface Tag {
    id: string;
    name: string;
    color: string;
    user_id: string;
    created_at: string;
}

interface ContactTag {
    id: string;
    contact_id: string;
    tag_id: string;
    tag: Tag;
}

export const ContactsManager = () => {
    const { user } = useAuth();
    const [contacts, setContacts] = useState<Contact[]>([]);
    const [contactsLoading, setContactsLoading] = useState(false);
    const [contactsSearchTerm, setContactsSearchTerm] = useState("");
    const [contactsPage, setContactsPage] = useState(1);
    const contactsPerPage = 20;

    const fetchContacts = useCallback(async () => {
        if (!user?.id) return;

        try {
            setContactsLoading(true);

            // Fetch contacts
            const { data: contactsData, error: contactsError } = await supabase
                .from("contacts")
                .select("*")
                .eq("user_id", user.id)
                .order("created_at", { ascending: false });

            if (contactsError) {
                console.error("Error fetching contacts:", contactsError);
                return;
            }

            // Fetch contact tags for all contacts
            const contactIds = (contactsData || []).map(
                (contact) => contact.id
            );
            let contactTagsWithTags: ContactTag[] = [];

            if (contactIds.length > 0) {
                // First get contact_tags
                const {
                    data: contactTagsSimple,
                    error: contactTagsSimpleError,
                } = await supabase
                    .from("contact_tags")
                    .select("id, contact_id, tag_id")
                    .in("contact_id", contactIds);

                if (!contactTagsSimpleError && contactTagsSimple) {
                    // Then get tags for those tag_ids
                    const tagIds = contactTagsSimple.map((ct) => ct.tag_id);
                    if (tagIds.length > 0) {
                        const { data: tagsData, error: tagsError } =
                            await supabase
                                .from("tags")
                                .select("id, name, color, user_id, created_at")
                                .in("id", tagIds);

                        if (!tagsError && tagsData) {
                            // Combine contact_tags with their tags
                            contactTagsWithTags = contactTagsSimple
                                .map((ct) => {
                                    const tag = tagsData.find(
                                        (tag) => tag.id === ct.tag_id
                                    );
                                    return tag ? { ...ct, tag } : null;
                                })
                                .filter((ct): ct is ContactTag => ct !== null);
                        }
                    }
                }
            }

            // Merge contacts with their tags
            const contactsWithTags = (contactsData || []).map((contact) => ({
                ...contact,
                contact_tags: contactTagsWithTags.filter(
                    (ct) => ct.contact_id === contact.id
                ),
            }));

            setContacts(contactsWithTags);
        } catch (error) {
            console.error("Error fetching contacts:", error);
        } finally {
            setContactsLoading(false);
        }
    }, [user?.id]);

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

    const formatWhatsAppNumber = (number: string) => {
        // Remove o código do país se existir
        const cleanNumber = number.replace(/^55/, "");
        // Formato: (xx) xxxxx-xxxx
        if (cleanNumber.length === 11) {
            return `(${cleanNumber.slice(0, 2)}) ${cleanNumber.slice(
                2,
                7
            )}-${cleanNumber.slice(7)}`;
        }
        return number;
    };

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

    const filteredContacts = contacts
        .filter((contact) => {
            const searchLower = contactsSearchTerm.toLowerCase();
            return (
                contact.name?.toLowerCase().includes(searchLower) ||
                contact.whatsapp_number.includes(contactsSearchTerm) ||
                contact.email?.toLowerCase().includes(searchLower)
            );
        })
        .sort((a, b) => {
            // Ordenar por data de criação (mais recentes primeiro)
            if (a.created_at && b.created_at) {
                return (
                    new Date(b.created_at).getTime() -
                    new Date(a.created_at).getTime()
                );
            }
            return 0;
        });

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
                            placeholder="Buscar contatos..."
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
                        onClick={fetchContacts}
                        disabled={contactsLoading}
                    >
                        <RefreshCw
                            className={`w-4 h-4 mr-2 ${
                                contactsLoading ? "animate-spin" : ""
                            }`}
                        />
                        Atualizar
                    </Button>
                    <Button variant="outline" size="sm">
                        <Filter className="w-4 h-4 mr-2" />
                        Filtrar
                    </Button>
                </div>
                <div className="flex items-center space-x-2">
                    <Badge variant="secondary" className="px-3 py-1">
                        {filteredContacts.length} de {contacts.length} contatos
                    </Badge>
                    <Button variant="default" size="sm">
                        <Plus className="w-4 h-4 mr-2" />
                        Novo Contato
                    </Button>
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
                                                    <Badge
                                                        variant="outline"
                                                        className="flex-shrink-0 text-xs"
                                                    >
                                                        WhatsApp
                                                    </Badge>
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
                                                            {formatWhatsAppNumber(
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
                                                                contactTags={
                                                                    contact.contact_tags
                                                                }
                                                                onTagsChange={(
                                                                    newTags
                                                                ) => {
                                                                    setContacts(
                                                                        (
                                                                            prevContacts
                                                                        ) =>
                                                                            prevContacts.map(
                                                                                (
                                                                                    c
                                                                                ) =>
                                                                                    c.id ===
                                                                                    contact.id
                                                                                        ? {
                                                                                              ...c,
                                                                                              contact_tags:
                                                                                                  newTags,
                                                                                          }
                                                                                        : c
                                                                            )
                                                                    );
                                                                }}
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
                                                >
                                                    <Eye className="w-4 h-4" />
                                                    <span className="sr-only">
                                                        Ver detalhes
                                                    </span>
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="text-xs"
                                                >
                                                    <Edit className="w-4 h-4" />
                                                    <span className="sr-only">
                                                        Editar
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
        </div>
    );
};
