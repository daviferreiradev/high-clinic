import { useState, useEffect, useCallback } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
    Search,
    Send,
    User,
    Plus,
    TrendingUp,
    TrendingDown,
    Clock,
    DollarSign,
    MessageSquare,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useToast } from "@/hooks/use-toast";
import { ContactsList } from "@/components/dashboard/chat/ContactsList";
import { ChatMessages } from "@/components/dashboard/chat/ChatMessages";
import { DealsPanel } from "@/components/dashboard/chat/DealsPanel";
import { Database } from "@/types/database.types";

type Service = Database["public"]["Tables"]["services"]["Row"];
type Professional = Database["public"]["Tables"]["professionals"]["Row"];

interface Contact {
    id: string;
    name: string | null;
    whatsapp_number: string;
    profile_picture_url: string | null;
    created_at: string;
}

interface Message {
    id: string;
    content: string;
    timestamp: string;
    is_from_contact: boolean;
    contact_id: string;
    message_type: string;
    user_id: string;
    whatsapp_message_id: string | null;
    created_at: string;
    media_url: string | null;
}

interface Deal {
    id: string;
    title: string;
    value: number;
    status: "open" | "won" | "lost";
    notes: string | null;
    appointment_datetime: string | null;
    contact_id: string;
    user_id: string;
    professional_id: string | null;
    service_id: string | null;
    created_at: string;
    updated_at: string;
}

interface ChatViewProps {
    initialContact?: Contact | null;
}

export const ChatView = ({ initialContact }: ChatViewProps) => {
    const { user } = useAuth();
    const { toast } = useToast();
    const location = useLocation();
    const [contacts, setContacts] = useState<Contact[]>([]);
    const [selectedContact, setSelectedContact] = useState<Contact | null>(
        null
    );
    const [messages, setMessages] = useState<Message[]>([]);
    const [deals, setDeals] = useState<Deal[]>([]);
    const [services, setServices] = useState<Service[]>([]);
    const [professionals, setProfessionals] = useState<Professional[]>([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [loading, setLoading] = useState(true);

    const loadContacts = useCallback(async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from("contacts")
                .select("*")
                .eq("user_id", user?.id)
                .order("created_at", { ascending: false });

            if (error) throw error;
            setContacts(data || []);
        } catch (error) {
            console.error("Erro ao carregar contatos:", error);
            toast({
                title: "Erro",
                description: "Não foi possível carregar os contatos.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    }, [user?.id, toast]);

    const loadMessages = useCallback(
        async (contactId: string) => {
            try {
                const { data, error } = await supabase
                    .from("messages")
                    .select("*")
                    .eq("contact_id", contactId)
                    .eq("user_id", user?.id)
                    .order("timestamp", { ascending: true });

                if (error) throw error;
                setMessages(data || []);
            } catch (error) {
                console.error("Erro ao carregar mensagens:", error);
                toast({
                    title: "Erro",
                    description: "Não foi possível carregar as mensagens.",
                    variant: "destructive",
                });
            }
        },
        [user?.id, toast]
    );

    const loadDeals = useCallback(
        async (contactId: string) => {
            try {
                const { data, error } = await supabase
                    .from("deals")
                    .select("*")
                    .eq("contact_id", contactId)
                    .eq("user_id", user?.id)
                    .order("created_at", { ascending: false });

                if (error) throw error;
                setDeals((data as Deal[]) || []);
            } catch (error) {
                console.error("Erro ao carregar negócios:", error);
                toast({
                    title: "Erro",
                    description: "Não foi possível carregar os negócios.",
                    variant: "destructive",
                });
            }
        },
        [user?.id, toast]
    );

    const loadServices = useCallback(async () => {
        try {
            const { data, error } = await supabase
                .from("services")
                .select("*")
                .eq("user_id", user?.id)
                .order("name", { ascending: true });

            if (error) throw error;
            setServices(data || []);
        } catch (error) {
            console.error("Erro ao carregar serviços:", error);
            // Don't show toast for services error since it's optional
        }
    }, [user?.id]);

    const loadProfessionals = useCallback(async () => {
        try {
            const { data, error } = await supabase
                .from("professionals")
                .select("*")
                .eq("user_id", user?.id)
                .order("name", { ascending: true });

            if (error) throw error;
            setProfessionals(data || []);
        } catch (error) {
            console.error("Erro ao carregar profissionais:", error);
            // Don't show toast for professionals error since it's optional
        }
    }, [user?.id]);

    // Carregar contatos e serviços
    useEffect(() => {
        if (user) {
            loadContacts();
            loadServices();
            loadProfessionals();
        }
    }, [user, loadContacts, loadServices, loadProfessionals]);

    // Definir contato inicial quando fornecido via props ou navigation state
    useEffect(() => {
        const contactFromNavigation = location.state?.initialContact;
        const contactToSelect = initialContact || contactFromNavigation;

        if (contactToSelect) {
            setSelectedContact(contactToSelect);
        }
    }, [initialContact, location.state]);

    // Configurar subscription para novos contatos
    useEffect(() => {
        if (!user) return;

        console.log("Setting up contacts realtime subscription");

        const contactsChannel = supabase
            .channel(`chat-contacts-${user.id}`)
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "contacts",
                    filter: `user_id=eq.${user.id}`,
                },
                (payload) => {
                    console.log("Real-time contact change:", payload);

                    if (payload.eventType === "INSERT") {
                        const newContact = payload.new as Contact;
                        setContacts((prev) => {
                            const exists = prev.some(
                                (contact) => contact.id === newContact.id
                            );
                            if (exists) return prev;
                            return [newContact, ...prev];
                        });
                    } else if (payload.eventType === "UPDATE") {
                        setContacts((prev) =>
                            prev.map((contact) =>
                                contact.id === payload.new.id
                                    ? { ...contact, ...payload.new }
                                    : contact
                            )
                        );
                    } else if (payload.eventType === "DELETE") {
                        setContacts((prev) =>
                            prev.filter(
                                (contact) => contact.id !== payload.old.id
                            )
                        );
                        // Se o contato deletado estava selecionado, limpar seleção
                        if (selectedContact?.id === payload.old.id) {
                            setSelectedContact(null);
                            setMessages([]);
                            setDeals([]);
                        }
                    }
                }
            )
            .subscribe((status) => {
                console.log("Contacts subscription status:", status);
            });

        return () => {
            console.log("Unsubscribing from contacts");
            contactsChannel.unsubscribe();
        };
    }, [user, selectedContact]);

    // Carregar mensagens quando um contato é selecionado
    useEffect(() => {
        if (selectedContact) {
            loadMessages(selectedContact.id);
            loadDeals(selectedContact.id);
        }
    }, [selectedContact, loadMessages, loadDeals]);

    // Configurar subscription para mensagens em tempo real
    useEffect(() => {
        if (!selectedContact || !user) return;

        console.log(
            `Setting up realtime subscription for contact ${selectedContact.id}`
        );

        const channel = supabase
            .channel(`chat-messages-${selectedContact.id}`)
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "messages",
                    filter: `contact_id=eq.${selectedContact.id}`,
                },
                (payload) => {
                    console.log("Real-time message received:", payload);

                    if (payload.eventType === "INSERT") {
                        const newMessage = payload.new as Message;

                        // Verificar se a mensagem é para o usuário atual
                        if (newMessage.user_id !== user.id) {
                            console.log(
                                "Message not for current user, skipping"
                            );
                            return;
                        }

                        // Verificar se a mensagem já existe para evitar duplicatas
                        setMessages((prev) => {
                            const exists = prev.some(
                                (msg) => msg.id === newMessage.id
                            );
                            if (exists) {
                                console.log("Message already exists, skipping");
                                return prev;
                            }
                            console.log("Adding new message to state");
                            return [...prev, newMessage];
                        });
                    } else if (payload.eventType === "UPDATE") {
                        setMessages((prev) =>
                            prev.map((msg) =>
                                msg.id === payload.new.id
                                    ? { ...msg, ...payload.new }
                                    : msg
                            )
                        );
                    } else if (payload.eventType === "DELETE") {
                        setMessages((prev) =>
                            prev.filter((msg) => msg.id !== payload.old.id)
                        );
                    }
                }
            )
            .subscribe((status) => {
                console.log(
                    `Subscription status for contact ${selectedContact.id}:`,
                    status
                );
            });

        return () => {
            console.log(
                `Unsubscribing from chat-messages-${selectedContact.id}`
            );
            channel.unsubscribe();
        };
    }, [selectedContact, user]);

    // Configurar subscription para deals em tempo real
    useEffect(() => {
        if (!selectedContact || !user) return;

        console.log(
            `Setting up deals subscription for contact ${selectedContact.id}`
        );

        const dealsChannel = supabase
            .channel(`chat-deals-${selectedContact.id}`)
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "deals",
                    filter: `contact_id=eq.${selectedContact.id}`,
                },
                (payload) => {
                    console.log("Real-time deal change:", payload);

                    if (payload.eventType === "INSERT") {
                        const newDeal = payload.new as Deal;
                        if (newDeal.user_id !== user.id) return;

                        setDeals((prev) => {
                            const exists = prev.some(
                                (deal) => deal.id === newDeal.id
                            );
                            if (exists) return prev;
                            return [newDeal, ...prev];
                        });
                    } else if (payload.eventType === "UPDATE") {
                        setDeals((prev) =>
                            prev.map((deal) =>
                                deal.id === payload.new.id
                                    ? { ...deal, ...payload.new }
                                    : deal
                            )
                        );
                    } else if (payload.eventType === "DELETE") {
                        setDeals((prev) =>
                            prev.filter((deal) => deal.id !== payload.old.id)
                        );
                    }
                }
            )
            .subscribe((status) => {
                console.log(
                    `Deals subscription status for contact ${selectedContact.id}:`,
                    status
                );
            });

        return () => {
            console.log(
                `Unsubscribing from deals for contact ${selectedContact.id}`
            );
            dealsChannel.unsubscribe();
        };
    }, [selectedContact, user]);

    const sendMessage = async (content: string) => {
        if (!selectedContact || !content.trim() || !user) return;

        try {
            // Usar a função evolution-send do Supabase para enviar mensagens
            // Ela cuidará de enviar pela API do Evolution e salvar no banco
            const { error: sendError } = await supabase.functions.invoke(
                "evolution-send",
                {
                    body: {
                        user_id: user.id,
                        contact_id: selectedContact.id,
                        message: content.trim(),
                        message_type: "text",
                    },
                }
            );

            if (sendError) {
                console.error("Error sending message:", sendError);
                toast({
                    title: "Erro ao enviar mensagem",
                    description: "Não foi possível enviar a mensagem.",
                    variant: "destructive",
                });
                return;
            }

            // A mensagem aparecerá automaticamente via realtime subscription
            // Não precisamos adicionar manualmente ao estado
        } catch (error) {
            console.error("Erro ao enviar mensagem:", error);
            toast({
                title: "Erro",
                description: "Não foi possível enviar a mensagem.",
                variant: "destructive",
            });
        }
    };

    const createDeal = async (
        dealData: Omit<
            Deal,
            "id" | "contact_id" | "user_id" | "created_at" | "updated_at"
        >
    ) => {
        if (!selectedContact) return;

        try {
            const newDeal = {
                ...dealData,
                contact_id: selectedContact.id,
                user_id: user?.id,
            };

            const { data, error } = await supabase
                .from("deals")
                .insert([newDeal])
                .select()
                .single();

            if (error) throw error;

            setDeals((prev) => [data as Deal, ...prev]);

            toast({
                title: "Negócio criado",
                description: "O negócio foi criado com sucesso.",
            });
        } catch (error) {
            console.error("Erro ao criar negócio:", error);
            toast({
                title: "Erro",
                description: "Não foi possível criar o negócio.",
                variant: "destructive",
            });
        }
    };

    const updateDeal = async (
        dealId: string,
        dealData: Partial<
            Omit<
                Deal,
                "id" | "contact_id" | "user_id" | "created_at" | "updated_at"
            >
        >
    ) => {
        try {
            const { data, error } = await supabase
                .from("deals")
                .update(dealData)
                .eq("id", dealId)
                .eq("user_id", user?.id)
                .select()
                .single();

            if (error) throw error;

            setDeals((prev) =>
                prev.map((deal) => (deal.id === dealId ? (data as Deal) : deal))
            );

            toast({
                title: "Negócio atualizado",
                description: "O negócio foi atualizado com sucesso.",
            });
        } catch (error) {
            console.error("Erro ao atualizar negócio:", error);
            toast({
                title: "Erro",
                description: "Não foi possível atualizar o negócio.",
                variant: "destructive",
            });
        }
    };

    const deleteDeal = async (dealId: string) => {
        try {
            const { error } = await supabase
                .from("deals")
                .delete()
                .eq("id", dealId)
                .eq("user_id", user?.id);

            if (error) throw error;

            setDeals((prev) => prev.filter((deal) => deal.id !== dealId));

            toast({
                title: "Negócio excluído",
                description: "O negócio foi excluído com sucesso.",
            });
        } catch (error) {
            console.error("Erro ao excluir negócio:", error);
            toast({
                title: "Erro",
                description: "Não foi possível excluir o negócio.",
                variant: "destructive",
            });
        }
    };

    const filteredContacts = contacts.filter(
        (contact) =>
            contact.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            contact.whatsapp_number.includes(searchTerm)
    );

    return (
        <div className="p-8 space-y-6">
            {/* Header */}
            <div className="space-y-1">
                <h1 className="text-2xl font-semibold text-foreground">
                    Chat & Conversas
                </h1>
                <p className="text-muted-foreground">
                    Gerencie suas conversas com pacientes e acompanhe negócios
                </p>
            </div>

            {/* Chat Container */}
            <div className="flex h-[calc(100vh-12rem)] bg-background rounded-lg border border-border overflow-hidden">
                {/* Coluna da esquerda - Lista de contatos */}
                <div className="w-80 border-r border-border flex flex-col">
                    <div className="p-4 border-b border-border">
                        <h2 className="text-lg font-semibold mb-3">
                            Conversas
                        </h2>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                            <Input
                                placeholder="Buscar contatos..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                    </div>
                    <ContactsList
                        contacts={filteredContacts}
                        selectedContact={selectedContact}
                        onSelectContact={setSelectedContact}
                        loading={loading}
                    />
                </div>

                {/* Coluna central - Chat */}
                <div className="flex-1 flex flex-col">
                    {selectedContact ? (
                        <ChatMessages
                            contact={selectedContact}
                            messages={messages}
                            onSendMessage={sendMessage}
                        />
                    ) : (
                        <div className="flex-1 flex items-center justify-center text-muted-foreground">
                            <div className="text-center">
                                <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                <p className="text-sm">
                                    Selecione uma conversa para começar
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Coluna da direita - Informações e negócios */}
                <div className="w-96 border-l border-border">
                    {selectedContact ? (
                        <DealsPanel
                            contact={selectedContact}
                            deals={deals}
                            services={services}
                            professionals={professionals}
                            onCreateDeal={createDeal}
                            onUpdateDeal={updateDeal}
                            onDeleteDeal={deleteDeal}
                        />
                    ) : (
                        <div className="flex h-full items-center justify-center">
                            <div className="text-center text-muted-foreground">
                                <User className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                <p className="text-sm">
                                    Selecione um contato para ver as informações
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
