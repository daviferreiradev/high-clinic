import { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { X, Wifi, WifiOff, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ChatMessages } from "@/components/dashboard/chat/ChatMessages";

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
    whatsapp_message_id: string;
    created_at: string;
    media_url: string;
}

interface ChatModalProps {
    contact: Contact;
    onClose: () => void;
}

export const ChatModal = ({ contact, onClose }: ChatModalProps) => {
    const { user } = useAuth();
    const { toast } = useToast();
    const [messages, setMessages] = useState<Message[]>([]);
    const [connectionStatus, setConnectionStatus] = useState<
        "connecting" | "connected" | "disconnected"
    >("connecting");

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

    const fetchMessages = useCallback(async () => {
        try {
            const { data, error } = await supabase
                .from("messages")
                .select("*")
                .eq("contact_id", contact.id)
                .eq("user_id", user?.id)
                .order("timestamp", { ascending: true });

            if (error) {
                console.error("Error fetching messages:", error);
                toast({
                    title: "Erro ao carregar mensagens",
                    description:
                        "Não foi possível carregar o histórico da conversa.",
                    variant: "destructive",
                });
                return;
            }

            setMessages(data || []);
        } catch (error) {
            console.error("Error fetching messages:", error);
        }
    }, [contact.id, user?.id, toast]);

    const setupRealtimeSubscription = useCallback(() => {
        const channel = supabase
            .channel(`messages-${contact.id}`, {
                config: {
                    broadcast: { self: true },
                    presence: { key: contact.id },
                },
            })
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "messages",
                    filter: `contact_id=eq.${contact.id}`,
                },
                (payload) => {
                    if (payload.eventType === "INSERT") {
                        const newMessage = payload.new as Message;
                        if (newMessage.user_id !== user?.id) return;

                        setMessages((prev) => {
                            const exists = prev.some(
                                (msg) => msg.id === newMessage.id
                            );
                            if (exists) return prev;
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
                    }
                }
            )
            .subscribe((status) => {
                switch (status) {
                    case "SUBSCRIBED":
                        setConnectionStatus("connected");
                        break;
                    case "CHANNEL_ERROR":
                    case "TIMED_OUT":
                    case "CLOSED":
                        setConnectionStatus("disconnected");
                        break;
                    default:
                        setConnectionStatus("connecting");
                }
            });

        return () => {
            channel.unsubscribe();
        };
    }, [contact.id, user?.id]);

    useEffect(() => {
        if (contact && user) {
            fetchMessages();
            const unsubscribe = setupRealtimeSubscription();
            return unsubscribe;
        }
    }, [contact, user, fetchMessages, setupRealtimeSubscription]);

    const sendMessage = async (content: string) => {
        if (!user) return;

        try {
            const { error: sendError } = await supabase.functions.invoke(
                "evolution-send",
                {
                    body: {
                        user_id: user.id,
                        contact_id: contact.id,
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
            }
        } catch (error) {
            console.error("Error sending message:", error);
            toast({
                title: "Erro ao enviar mensagem",
                description: "Ocorreu um erro inesperado.",
                variant: "destructive",
            });
        }
    };

    const modalContent = (
        <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9999] flex items-center justify-center p-4"
            onClick={(e) => {
                if (e.target === e.currentTarget) {
                    onClose();
                }
            }}
        >
            <div
                className="bg-background border border-border rounded-lg shadow-2xl w-full max-w-2xl h-[80vh] flex flex-col"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="bg-card border-b border-border p-4 rounded-t-lg">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                            <Avatar className="w-10 h-10">
                                <AvatarImage
                                    src={
                                        contact.profile_picture_url || undefined
                                    }
                                />
                                <AvatarFallback className="bg-secondary text-secondary-foreground">
                                    {getContactInitials(contact.name)}
                                </AvatarFallback>
                            </Avatar>

                            <div className="flex-1">
                                <h3 className="font-semibold text-lg">
                                    {contact.name || "Sem nome"}
                                </h3>
                                <div className="flex items-center space-x-2">
                                    <p className="text-sm text-muted-foreground">
                                        {formatWhatsAppNumber(
                                            contact.whatsapp_number
                                        )}
                                    </p>
                                    <div className="flex items-center space-x-1">
                                        {connectionStatus === "connected" ? (
                                            <Wifi className="w-3 h-3 text-green-500" />
                                        ) : connectionStatus ===
                                          "connecting" ? (
                                            <RefreshCw className="w-3 h-3 text-yellow-500 animate-spin" />
                                        ) : (
                                            <WifiOff className="w-3 h-3 text-red-500" />
                                        )}
                                        <span className="text-xs text-muted-foreground">
                                            {connectionStatus === "connected"
                                                ? "Online"
                                                : connectionStatus ===
                                                  "connecting"
                                                ? "Conectando..."
                                                : "Offline"}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={onClose}
                            title="Fechar chat"
                        >
                            <X className="w-4 h-4" />
                        </Button>
                    </div>
                </div>

                {/* Chat Messages */}
                <div className="flex-1 flex flex-col">
                    <ChatMessages
                        contact={contact}
                        messages={messages}
                        onSendMessage={sendMessage}
                    />
                </div>
            </div>
        </div>
    );

    return createPortal(modalContent, document.body);
};
