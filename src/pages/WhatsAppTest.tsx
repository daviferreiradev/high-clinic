import { useState, useEffect } from "react";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    MessageSquare,
    Send,
    User,
    Clock,
    ArrowLeft,
    Home,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import { Link } from "react-router-dom";
import { EvolutionConnection } from "@/components/whatsapp/EvolutionConnection";

interface Message {
    id: string;
    content: string;
    timestamp: string;
    is_from_contact: boolean;
    contact_id: string;
    message_type: string;
    contact: {
        name: string;
        whatsapp_number: string;
    };
}

interface Contact {
    id: string;
    name: string;
    whatsapp_number: string;
    created_at: string;
}

export default function WhatsAppTest() {
    const { user } = useAuth();
    const { toast } = useToast();

    const [messages, setMessages] = useState<Message[]>([]);
    const [contacts, setContacts] = useState<Contact[]>([]);
    const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
    const [loading, setLoading] = useState(false);
    const [sendingMessage, setSendingMessage] = useState(false);
    const [newMessage, setNewMessage] = useState("");
    const [isConnected, setIsConnected] = useState(false);

    useEffect(() => {
        if (user) {
            fetchContacts();
            fetchMessages();

            // Set up real-time subscription for new messages
            const messagesChannel = supabase
                .channel("messages-changes")
                .on(
                    "postgres_changes",
                    { event: "INSERT", schema: "public", table: "messages" },
                    (payload) => {
                        console.log("New message received:", payload.new);
                        fetchMessages();
                    }
                )
                .subscribe();

            const contactsChannel = supabase
                .channel("contacts-changes")
                .on(
                    "postgres_changes",
                    { event: "INSERT", schema: "public", table: "contacts" },
                    (payload) => {
                        console.log("New contact created:", payload.new);
                        fetchContacts();
                    }
                )
                .subscribe();

            return () => {
                supabase.removeChannel(messagesChannel);
                supabase.removeChannel(contactsChannel);
            };
        }
    }, [user]);

    const fetchContacts = async () => {
        if (!user) return;

        try {
            const { data, error } = await supabase
                .from("contacts")
                .select("*")
                .eq("user_id", user.id)
                .order("created_at", { ascending: false });

            if (error) {
                console.error("Error fetching contacts:", error);
                return;
            }

            setContacts(data || []);
        } catch (error) {
            console.error("Error fetching contacts:", error);
        }
    };

    const fetchMessages = async () => {
        if (!user) return;

        setLoading(true);
        try {
            const { data, error } = await supabase
                .from("messages")
                .select(
                    `
          *,
          contact:contacts(name, whatsapp_number)
        `
                )
                .eq("user_id", user.id)
                .order("timestamp", { ascending: false })
                .limit(50);

            if (error) {
                console.error("Error fetching messages:", error);
                return;
            }

            setMessages(data || []);
        } catch (error) {
            console.error("Error fetching messages:", error);
        } finally {
            setLoading(false);
        }
    };

    const sendMessage = async () => {
        if (!selectedContact || !newMessage.trim()) return;

        setSendingMessage(true);
        try {
            const { error } = await supabase.functions.invoke("evolution-send", {
                body: {
                    user_id: user?.id,
                    contact_id: selectedContact.id,
                    message: newMessage,
                },
            });

            if (error) throw error;

            setNewMessage("");
            toast({
                title: "Mensagem enviada!",
                description: "Sua mensagem foi enviada com sucesso.",
            });

            // Refresh messages
            fetchMessages();
        } catch (error) {
            console.error("Error sending message:", error);
            toast({
                title: "Erro ao enviar mensagem",
                description:
                    "Falha ao enviar mensagem. Verifique sua configuração.",
                variant: "destructive",
            });
        } finally {
            setSendingMessage(false);
        }
    };

    const formatTimestamp = (timestamp: string) => {
        return new Date(timestamp).toLocaleString("pt-BR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const getContactMessages = (contactId: string) => {
        return messages.filter((msg) => msg.contact_id === contactId);
    };

    const handleConnectionChange = (connected: boolean) => {
        setIsConnected(connected);
        if (connected) {
            fetchContacts();
            fetchMessages();
        }
    };

    return (
        <div className="min-h-screen bg-gradient-background">
            {/* Header */}
            <div className="bg-card border-b border-border">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center py-4">
                        <div className="flex items-center space-x-4">
                            <Link to="/">
                                <Button variant="ghost" size="sm">
                                    <ArrowLeft className="w-4 h-4 mr-2" />
                                    Voltar
                                </Button>
                            </Link>
                            <div>
                                <h1 className="text-2xl font-bold">WhatsApp Evolution API</h1>
                                <p className="text-muted-foreground">
                                    Teste e gerencie suas conversas do WhatsApp
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center space-x-4">
                            <Link to="/">
                                <Button variant="outline">
                                    <Home className="w-4 h-4 mr-2" />
                                    Dashboard
                                </Button>
                            </Link>
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Connection Panel */}
                    <div className="lg:col-span-1">
                        <EvolutionConnection onConnectionChange={handleConnectionChange} />
                    </div>

                    {/* Messages Panel */}
                    <div className="lg:col-span-2">
                        <Tabs defaultValue="chat" className="space-y-6">
                            <TabsList className="grid w-full grid-cols-2">
                                <TabsTrigger value="chat">Chat</TabsTrigger>
                                <TabsTrigger value="messages">Mensagens</TabsTrigger>
                            </TabsList>

                            <TabsContent value="chat" className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Contacts List */}
                                    <Card>
                                        <CardHeader>
                                            <CardTitle className="flex items-center space-x-2">
                                                <User className="w-5 h-5" />
                                                <span>Contatos</span>
                                                <Badge variant="secondary">{contacts.length}</Badge>
                                            </CardTitle>
                                            <CardDescription>
                                                Selecione um contato para iniciar uma conversa
                                            </CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            <ScrollArea className="h-96">
                                                {contacts.length === 0 ? (
                                                    <div className="text-center py-8 text-muted-foreground">
                                                        <User className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                                        <p>Nenhum contato encontrado</p>
                                                        <p className="text-sm">
                                                            Os contatos aparecerão quando receberem mensagens
                                                        </p>
                                                    </div>
                                                ) : (
                                                    <div className="space-y-2">
                                                        {contacts.map((contact) => (
                                                            <div
                                                                key={contact.id}
                                                                className={`p-3 rounded-lg border cursor-pointer transition-colors hover:bg-muted/50 ${
                                                                    selectedContact?.id === contact.id
                                                                        ? "border-primary bg-primary/5"
                                                                        : "border-border"
                                                                }`}
                                                                onClick={() => setSelectedContact(contact)}
                                                            >
                                                                <div className="flex items-center space-x-3">
                                                                    <div className="w-10 h-10 bg-muted rounded-full flex items-center justify-center">
                                                                        <User className="w-5 h-5" />
                                                                    </div>
                                                                    <div className="flex-1 min-w-0">
                                                                        <p className="font-medium truncate">
                                                                            {contact.name}
                                                                        </p>
                                                                        <p className="text-sm text-muted-foreground">
                                                                            +{contact.whatsapp_number}
                                                                        </p>
                                                                    </div>
                                                                    <div className="text-xs text-muted-foreground">
                                                                        {getContactMessages(contact.id).length} msgs
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </ScrollArea>
                                        </CardContent>
                                    </Card>

                                    {/* Chat Window */}
                                    <Card>
                                        <CardHeader>
                                            <CardTitle className="flex items-center space-x-2">
                                                <MessageSquare className="w-5 h-5" />
                                                <span>
                                                    {selectedContact
                                                        ? `Conversa com ${selectedContact.name}`
                                                        : "Selecione um contato"}
                                                </span>
                                            </CardTitle>
                                            {selectedContact && (
                                                <CardDescription>
                                                    +{selectedContact.whatsapp_number}
                                                </CardDescription>
                                            )}
                                        </CardHeader>
                                        <CardContent>
                                            {selectedContact ? (
                                                <div className="space-y-4">
                                                    {/* Messages */}
                                                    <ScrollArea className="h-64">
                                                        <div className="space-y-3">
                                                            {getContactMessages(selectedContact.id).map((message) => (
                                                                <div
                                                                    key={message.id}
                                                                    className={`flex ${
                                                                        message.is_from_contact
                                                                            ? "justify-start"
                                                                            : "justify-end"
                                                                    }`}
                                                                >
                                                                    <div
                                                                        className={`max-w-xs px-3 py-2 rounded-lg ${
                                                                            message.is_from_contact
                                                                                ? "bg-muted text-foreground"
                                                                                : "bg-primary text-primary-foreground"
                                                                        }`}
                                                                    >
                                                                        <p className="text-sm">{message.content}</p>
                                                                        <p className="text-xs opacity-70 mt-1">
                                                                            {formatTimestamp(message.timestamp)}
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </ScrollArea>

                                                    <Separator />

                                                    {/* Send Message */}
                                                    {isConnected ? (
                                                        <div className="flex space-x-2">
                                                            <Textarea
                                                                placeholder="Digite sua mensagem..."
                                                                value={newMessage}
                                                                onChange={(e) => setNewMessage(e.target.value)}
                                                                onKeyPress={(e) => {
                                                                    if (e.key === "Enter" && !e.shiftKey) {
                                                                        e.preventDefault();
                                                                        sendMessage();
                                                                    }
                                                                }}
                                                                className="flex-1 min-h-[40px] max-h-32"
                                                            />
                                                            <Button
                                                                onClick={sendMessage}
                                                                disabled={sendingMessage || !newMessage.trim()}
                                                                size="sm"
                                                            >
                                                                {sendingMessage ? (
                                                                    <div className="w-4 h-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                                                                ) : (
                                                                    <Send className="w-4 h-4" />
                                                                )}
                                                            </Button>
                                                        </div>
                                                    ) : (
                                                        <div className="text-center py-4 text-muted-foreground">
                                                            <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                                            <p className="text-sm">
                                                                Conecte o WhatsApp para enviar mensagens
                                                            </p>
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="text-center py-8 text-muted-foreground">
                                                    <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                                    <p>Selecione um contato para visualizar a conversa</p>
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>
                                </div>
                            </TabsContent>

                            <TabsContent value="messages" className="space-y-6">
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center space-x-2">
                                            <MessageSquare className="w-5 h-5" />
                                            <span>Todas as Mensagens</span>
                                            <Badge variant="secondary">{messages.length}</Badge>
                                        </CardTitle>
                                        <CardDescription>
                                            Histórico completo de todas as mensagens
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <ScrollArea className="h-96">
                                            {loading ? (
                                                <div className="text-center py-8">
                                                    <div className="w-8 h-8 animate-spin rounded-full border-2 border-primary border-t-transparent mx-auto mb-4" />
                                                    <p className="text-muted-foreground">Carregando mensagens...</p>
                                                </div>
                                            ) : messages.length === 0 ? (
                                                <div className="text-center py-8 text-muted-foreground">
                                                    <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                                    <p>Nenhuma mensagem encontrada</p>
                                                    <p className="text-sm">
                                                        As mensagens aparecerão aqui quando forem recebidas
                                                    </p>
                                                </div>
                                            ) : (
                                                <div className="space-y-3">
                                                    {messages.map((message) => (
                                                        <div
                                                            key={message.id}
                                                            className="p-3 border border-border rounded-lg space-y-2"
                                                        >
                                                            <div className="flex items-center justify-between">
                                                                <div className="flex items-center space-x-2">
                                                                    <User className="w-4 h-4" />
                                                                    <span className="font-medium">
                                                                        {message.contact?.name || "Contato"}
                                                                    </span>
                                                                    <Badge
                                                                        variant={
                                                                            message.is_from_contact
                                                                                ? "secondary"
                                                                                : "default"
                                                                        }
                                                                    >
                                                                        {message.is_from_contact ? "Recebida" : "Enviada"}
                                                                    </Badge>
                                                                </div>
                                                                <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                                                                    <Clock className="w-3 h-3" />
                                                                    <span>{formatTimestamp(message.timestamp)}</span>
                                                                </div>
                                                            </div>
                                                            <div className="pl-6">
                                                                <p className="text-sm">{message.content}</p>
                                                                {message.contact?.whatsapp_number && (
                                                                    <p className="text-xs text-muted-foreground mt-1">
                                                                        +{message.contact.whatsapp_number}
                                                                    </p>
                                                                )}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </ScrollArea>
                                    </CardContent>
                                </Card>
                            </TabsContent>
                        </Tabs>
                    </div>
                </div>
            </div>
        </div>
    );
}