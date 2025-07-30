import { useState, useRef, useEffect } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Send, Phone, Video, MoreVertical } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { ptBR } from "date-fns/locale";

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

interface ChatMessagesProps {
    contact: Contact;
    messages: Message[];
    onSendMessage: (content: string) => void;
}

export const ChatMessages = ({
    contact,
    messages,
    onSendMessage,
}: ChatMessagesProps) => {
    const [newMessage, setNewMessage] = useState("");
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    const handleSendMessage = () => {
        if (newMessage.trim()) {
            onSendMessage(newMessage);
            setNewMessage("");
            inputRef.current?.focus();
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    const getContactInitials = (name: string | null, number: string) => {
        if (name) {
            return name
                .split(" ")
                .map((word) => word[0])
                .join("")
                .toUpperCase()
                .slice(0, 2);
        }
        return number.slice(-2);
    };

    const formatPhoneNumber = (number: string) => {
        const cleaned = number.replace(/\D/g, "");
        if (cleaned.length === 13 && cleaned.startsWith("55")) {
            const ddd = cleaned.substring(2, 4);
            const prefix = cleaned.substring(4, 9);
            const suffix = cleaned.substring(9);
            return `+55 (${ddd}) ${prefix}-${suffix}`;
        }
        return number;
    };

    const formatMessageTime = (timestamp: string) => {
        const messageDate = new Date(timestamp);
        const now = new Date();
        const diffInHours =
            (now.getTime() - messageDate.getTime()) / (1000 * 60 * 60);

        if (diffInHours < 24) {
            return format(messageDate, "HH:mm");
        } else {
            return format(messageDate, "dd/MM HH:mm");
        }
    };

    return (
        <>
            {/* Header do chat */}
            <div className="p-4 border-b border-border bg-card">
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                        <Avatar className="w-10 h-10">
                            <AvatarImage
                                src={contact.profile_picture_url || ""}
                                alt={contact.name || contact.whatsapp_number}
                            />
                            <AvatarFallback className="bg-primary/10 text-primary">
                                {getContactInitials(
                                    contact.name,
                                    contact.whatsapp_number
                                )}
                            </AvatarFallback>
                        </Avatar>
                        <div>
                            <h3 className="font-semibold">
                                {contact.name || "Sem nome"}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                                {formatPhoneNumber(contact.whatsapp_number)}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center space-x-2">
                        <Button variant="ghost" size="icon">
                            <Phone className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon">
                            <Video className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon">
                            <MoreVertical className="w-4 h-4" />
                        </Button>
                    </div>
                </div>
            </div>

            {/* Área de mensagens */}
            <ScrollArea className="flex-1 p-4">
                <div className="space-y-4">
                    {messages.length === 0 ? (
                        <div className="text-center text-muted-foreground py-8">
                            <p>Nenhuma mensagem ainda.</p>
                            <p className="text-sm">
                                Envie uma mensagem para começar a conversa!
                            </p>
                        </div>
                    ) : (
                        messages.map((message) => (
                            <div
                                key={message.id}
                                className={`flex ${
                                    message.is_from_contact
                                        ? "justify-start"
                                        : "justify-end"
                                }`}
                            >
                                <div
                                    className={`max-w-[70%] rounded-2xl px-4 py-2 ${
                                        message.is_from_contact
                                            ? "bg-muted text-foreground"
                                            : "bg-primary text-primary-foreground"
                                    }`}
                                >
                                    <p className="text-sm whitespace-pre-wrap">
                                        {message.content}
                                    </p>
                                    <p
                                        className={`text-xs mt-1 ${
                                            message.is_from_contact
                                                ? "text-muted-foreground"
                                                : "text-primary-foreground/70"
                                        }`}
                                    >
                                        {formatMessageTime(message.timestamp)}
                                    </p>
                                </div>
                            </div>
                        ))
                    )}
                    <div ref={messagesEndRef} />
                </div>
            </ScrollArea>

            {/* Input de nova mensagem */}
            <div className="p-4 border-t border-border bg-card">
                <div className="flex items-center space-x-2">
                    <Input
                        ref={inputRef}
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="Digite sua mensagem..."
                        className="flex-1"
                    />
                    <Button
                        onClick={handleSendMessage}
                        size="icon"
                        disabled={!newMessage.trim()}
                    >
                        <Send className="w-4 h-4" />
                    </Button>
                </div>
            </div>
        </>
    );
};
