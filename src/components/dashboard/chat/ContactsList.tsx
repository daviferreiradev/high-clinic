import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Phone, User } from "lucide-react";

interface Contact {
    id: string;
    name: string | null;
    whatsapp_number: string;
    profile_picture_url: string | null;
    created_at: string;
}

interface ContactsListProps {
    contacts: Contact[];
    selectedContact: Contact | null;
    onSelectContact: (contact: Contact) => void;
    loading: boolean;
}

export const ContactsList = ({
    contacts,
    selectedContact,
    onSelectContact,
    loading,
}: ContactsListProps) => {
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

    if (loading) {
        return (
            <div className="flex-1 flex items-center justify-center">
                <div className="text-center text-muted-foreground">
                    <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full mx-auto mb-2" />
                    <p>Carregando contatos...</p>
                </div>
            </div>
        );
    }

    if (contacts.length === 0) {
        return (
            <div className="flex-1 flex items-center justify-center">
                <div className="text-center text-muted-foreground">
                    <User className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">Nenhum contato encontrado</p>
                </div>
            </div>
        );
    }

    return (
        <ScrollArea className="flex-1">
            <div className="space-y-1 p-2">
                {contacts.map((contact) => (
                    <div
                        key={contact.id}
                        onClick={() => onSelectContact(contact)}
                        className={`p-3 rounded-lg cursor-pointer transition-colors hover:bg-accent ${
                            selectedContact?.id === contact.id
                                ? "bg-accent border border-primary/20"
                                : ""
                        }`}
                    >
                        <div className="flex items-center space-x-3">
                            <Avatar className="w-12 h-12 flex-shrink-0">
                                <AvatarImage
                                    src={contact.profile_picture_url || ""}
                                    alt={
                                        contact.name || contact.whatsapp_number
                                    }
                                />
                                <AvatarFallback className="bg-primary/10 text-primary">
                                    {getContactInitials(
                                        contact.name,
                                        contact.whatsapp_number
                                    )}
                                </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between mb-1">
                                    <h3 className="font-medium text-sm truncate">
                                        {contact.name || "Sem nome"}
                                    </h3>
                                    <span className="text-xs text-muted-foreground">
                                        {formatDistanceToNow(
                                            new Date(contact.created_at),
                                            {
                                                addSuffix: true,
                                                locale: ptBR,
                                            }
                                        )}
                                    </span>
                                </div>
                                <div className="flex items-center space-x-1">
                                    <Phone className="w-3 h-3 text-muted-foreground" />
                                    <span className="text-xs text-muted-foreground truncate">
                                        {formatPhoneNumber(
                                            contact.whatsapp_number
                                        )}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </ScrollArea>
    );
};
