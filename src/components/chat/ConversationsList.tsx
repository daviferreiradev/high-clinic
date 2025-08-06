// import { useState, useEffect, useCallback } from "react";
// import { supabase } from "@/integrations/supabase/client";
// import { useAuth } from "@/components/auth/AuthProvider";
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
// import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
// import { Badge } from "@/components/ui/badge";
// import { ScrollArea } from "@/components/ui/scroll-area";
// import { MessageSquare, Users } from "lucide-react";
// import { formatDistanceToNow } from "date-fns";
// import { ptBR } from "date-fns/locale";
// import { useToast } from "@/hooks/use-toast";
// import { ChatModal } from "@/components/dashboard/chat/ChatModal";

// interface Contact {
//     id: string;
//     name: string | null;
//     whatsapp_number: string;
//     profile_picture_url: string | null;
//     created_at: string;
//     last_message?: {
//         content: string;
//         timestamp: string;
//         is_from_contact: boolean;
//     };
//     unread_count: number;
// }

// export const ConversationsList = () => {
//     const { user } = useAuth();
//     const { toast } = useToast();
//     const [contacts, setContacts] = useState<Contact[]>([]);
//     const [loading, setLoading] = useState(true);
//     const [selectedContact, setSelectedContact] = useState<Contact | null>(
//         null
//     );

//     const getContactInitials = (name: string | null) => {
//         if (!name || name.trim() === "") return "?";
//         return name
//             .split(" ")
//             .map((word) => word[0])
//             .join("")
//             .toUpperCase()
//             .slice(0, 2);
//     };

//     const formatWhatsAppNumber = (number: string) => {
//         const cleaned = number.replace(/\D/g, "");
//         if (cleaned.length === 13 && cleaned.startsWith("55")) {
//             const formatted = cleaned.slice(2);
//             return `(${formatted.slice(0, 2)}) ${formatted.slice(
//                 2,
//                 7
//             )}-${formatted.slice(7)}`;
//         }
//         return number;
//     };

//     const fetchConversations = useCallback(async () => {
//         try {
//             setLoading(true);

//             // Get contacts with their latest messages
//             const { data, error } = await supabase
//                 .from("contacts")
//                 .select(
//                     `
//           id,
//           name,
//           whatsapp_number,
//           profile_picture_url,
//           messages!inner (
//             content,
//             timestamp,
//             is_from_contact
//           )
//         `
//                 )
//                 .eq("user_id", user?.id)
//                 .order("timestamp", { ascending: false });

//             if (error) {
//                 console.error("Error fetching conversations:", error);
//                 toast({
//                     title: "Erro ao carregar conversas",
//                     description:
//                         "Não foi possível carregar a lista de conversas.",
//                     variant: "destructive",
//                 });
//                 return;
//             }

//             // Process data to get latest message per contact and unread count
//             const processedContacts: Contact[] = [];
//             const contactMap = new Map();

//             data?.forEach(
//                 (item: {
//                     id: string;
//                     name: string | null;
//                     whatsapp_number: string;
//                     profile_picture_url: string | null;
//                     messages: {
//                         content: string;
//                         timestamp: string;
//                         is_from_contact: boolean;
//                     }[];
//                 }) => {
//                     if (!contactMap.has(item.id)) {
//                         contactMap.set(item.id, {
//                             id: item.id,
//                             name: item.name,
//                             whatsapp_number: item.whatsapp_number,
//                             profile_picture_url: item.profile_picture_url,
//                             last_message: item.messages?.[0],
//                             unread_count: 0,
//                         });
//                     }
//                 }
//             );

//             setContacts(Array.from(contactMap.values()));
//         } catch (error) {
//             console.error("Error fetching conversations:", error);
//         } finally {
//             setLoading(false);
//         }
//     }, [user?.id, toast]);

//     const setupRealtimeSubscription = useCallback(() => {
//         const channel = supabase
//             .channel("conversations")
//             .on(
//                 "postgres_changes",
//                 {
//                     event: "*",
//                     schema: "public",
//                     table: "messages",
//                 },
//                 () => {
//                     fetchConversations();
//                 }
//             )
//             .subscribe();

//         return () => {
//             channel.unsubscribe();
//         };
//     }, [fetchConversations]);

//     useEffect(() => {
//         if (user) {
//             fetchConversations();
//             const unsubscribe = setupRealtimeSubscription();
//             return unsubscribe;
//         }
//     }, [user, fetchConversations, setupRealtimeSubscription]);

//     if (selectedContact) {
//         return (
//             <ChatModal
//                 contact={selectedContact}
//                 onClose={() => setSelectedContact(null)}
//             />
//         );
//     }

//     return (
//         <div className="space-y-6">
//             <div className="flex items-center justify-between">
//                 <div>
//                     <h2 className="text-3xl font-bold tracking-tight">
//                         Conversas
//                     </h2>
//                     <p className="text-muted-foreground">
//                         Gerencie suas conversas do WhatsApp
//                     </p>
//                 </div>
//             </div>

//             <Card>
//                 <CardHeader>
//                     <CardTitle className="flex items-center">
//                         <MessageSquare className="w-5 h-5 mr-2" />
//                         Conversas Ativas
//                     </CardTitle>
//                 </CardHeader>
//                 <CardContent>
//                     {loading ? (
//                         <div className="flex items-center justify-center py-12">
//                             <div className="text-center">
//                                 <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
//                                 <p className="text-sm text-muted-foreground">
//                                     Carregando conversas...
//                                 </p>
//                             </div>
//                         </div>
//                     ) : contacts.length === 0 ? (
//                         <div className="text-center py-12">
//                             <Users className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
//                             <h3 className="text-lg font-semibold mb-2">
//                                 Nenhuma conversa
//                             </h3>
//                             <p className="text-muted-foreground">
//                                 As conversas aparecerão aqui quando você receber
//                                 mensagens no WhatsApp.
//                             </p>
//                         </div>
//                     ) : (
//                         <ScrollArea className="h-[600px]">
//                             <div className="space-y-2">
//                                 {contacts.map((contact) => (
//                                     <div
//                                         key={contact.id}
//                                         className="flex items-center space-x-3 p-3 rounded-lg hover:bg-muted cursor-pointer transition-colors"
//                                         onClick={() =>
//                                             setSelectedContact(contact)
//                                         }
//                                     >
//                                         <Avatar className="w-12 h-12">
//                                             <AvatarImage
//                                                 src={
//                                                     contact.profile_picture_url ||
//                                                     undefined
//                                                 }
//                                             />
//                                             <AvatarFallback className="bg-secondary text-secondary-foreground">
//                                                 {getContactInitials(
//                                                     contact.name
//                                                 )}
//                                             </AvatarFallback>
//                                         </Avatar>

//                                         <div className="flex-1 min-w-0">
//                                             <div className="flex items-center justify-between">
//                                                 <h4 className="font-medium truncate">
//                                                     {contact.name || "Sem nome"}
//                                                 </h4>
//                                                 <div className="flex items-center space-x-2">
//                                                     {contact.last_message && (
//                                                         <span className="text-xs text-muted-foreground">
//                                                             {formatDistanceToNow(
//                                                                 new Date(
//                                                                     contact.last_message.timestamp
//                                                                 ),
//                                                                 {
//                                                                     addSuffix:
//                                                                         true,
//                                                                     locale: ptBR,
//                                                                 }
//                                                             )}
//                                                         </span>
//                                                     )}
//                                                     {contact.unread_count >
//                                                         0 && (
//                                                         <Badge
//                                                             variant="destructive"
//                                                             className="text-xs"
//                                                         >
//                                                             {
//                                                                 contact.unread_count
//                                                             }
//                                                         </Badge>
//                                                     )}
//                                                 </div>
//                                             </div>

//                                             <p className="text-sm text-muted-foreground truncate">
//                                                 {formatWhatsAppNumber(
//                                                     contact.whatsapp_number
//                                                 )}
//                                             </p>

//                                             {contact.last_message && (
//                                                 <p className="text-sm text-muted-foreground truncate mt-1">
//                                                     {contact.last_message
//                                                         .is_from_contact
//                                                         ? ""
//                                                         : "Você: "}
//                                                     {
//                                                         contact.last_message
//                                                             .content
//                                                     }
//                                                 </p>
//                                             )}
//                                         </div>
//                                     </div>
//                                 ))}
//                             </div>
//                         </ScrollArea>
//                     )}
//                 </CardContent>
//             </Card>
//         </div>
//     );
// };
