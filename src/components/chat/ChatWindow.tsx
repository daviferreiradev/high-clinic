// import { useState, useEffect, useRef, useCallback } from "react";
// import { createPortal } from "react-dom";
// import { supabase } from "@/integrations/supabase/client";
// import { useAuth } from "@/components/auth/AuthProvider";
// import { Button } from "@/components/ui/button";
// import { Textarea } from "@/components/ui/textarea";
// import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
// import { ScrollArea } from "@/components/ui/scroll-area";
// import {
//     Send,
//     X,
//     MessageSquare,
//     Check,
//     RefreshCw,
//     Wifi,
//     WifiOff,
//     Smile,
//     Paperclip,
// } from "lucide-react";
// import { formatDistanceToNow } from "date-fns";
// import { ptBR } from "date-fns/locale";
// import { useToast } from "@/hooks/use-toast";
// import EmojiPicker, { EmojiClickData } from 'emoji-picker-react';

// interface Contact {
//     id: string;
//     name: string | null;
//     whatsapp_number: string;
//     profile_picture_url: string | null;
// }

// interface Message {
//     id: string;
//     content: string;
//     timestamp: string;
//     is_from_contact: boolean;
//     contact_id: string;
//     message_type: string;
//     user_id: string;
//     whatsapp_message_id: string;
//     created_at: string;
//     media_url: string;
// }

// interface ChatWindowProps {
//     contact: Contact;
//     onClose: () => void;
// }

// export const ChatWindow = ({ contact, onClose }: ChatWindowProps) => {
//     const { user } = useAuth();
//     const { toast } = useToast();
//     const [messages, setMessages] = useState<Message[]>([]);
//     const [newMessage, setNewMessage] = useState("");
//     const [loading, setLoading] = useState(true);
//     const [sending, setSending] = useState(false);
//     const [showEmojiPicker, setShowEmojiPicker] = useState(false);
//     const [connectionStatus, setConnectionStatus] = useState<
//         "connecting" | "connected" | "disconnected"
//     >("connecting");
//     const messagesEndRef = useRef<HTMLDivElement>(null);
//     const lastMessageCountRef = useRef<number>(0);
//     const textareaRef = useRef<HTMLTextAreaElement>(null);
//     const fileInputRef = useRef<HTMLInputElement>(null);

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

//     const scrollToBottom = () => {
//         messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
//     };

//     useEffect(() => {
//         scrollToBottom();
//     }, [messages]);

//     const fetchMessages = useCallback(async () => {
//         try {
//             setLoading(true);

//             const { data, error } = await supabase
//                 .from("messages")
//                 .select("*")
//                 .eq("contact_id", contact.id)
//                 .eq("user_id", user?.id)
//                 .order("timestamp", { ascending: true });

//             if (error) {
//                 console.error("Error fetching messages:", error);
//                 toast({
//                     title: "Erro ao carregar mensagens",
//                     description:
//                         "Não foi possível carregar o histórico da conversa.",
//                     variant: "destructive",
//                 });
//                 return;
//             }

//             setMessages(data || []);
//             lastMessageCountRef.current = (data || []).length;
//         } catch (error) {
//             console.error("Error fetching messages:", error);
//         } finally {
//             setLoading(false);
//         }
//     }, [contact.id, user?.id, toast]);

//     // Função para verificar novas mensagens (backup do real-time)
//     const checkForNewMessages = useCallback(async () => {
//         try {
//             const { data, error } = await supabase
//                 .from("messages")
//                 .select("*")
//                 .eq("contact_id", contact.id)
//                 .eq("user_id", user?.id)
//                 .order("timestamp", { ascending: true });

//             if (error) {
//                 console.error("Error checking for new messages:", error);
//                 return;
//             }

//             const newData = data || [];
//             if (newData.length > lastMessageCountRef.current) {
//                 console.log("New messages detected via polling");
//                 setMessages(newData);
//                 lastMessageCountRef.current = newData.length;
//             }
//         } catch (error) {
//             console.error("Error checking for new messages:", error);
//         }
//     }, [contact.id, user?.id]);

//     const setupRealtimeSubscription = useCallback(() => {
//         console.log(`Setting up subscription for contact ${contact.id}`);

//         const channel = supabase
//             .channel(`messages-${contact.id}`, {
//                 config: {
//                     broadcast: { self: true },
//                     presence: { key: contact.id },
//                 },
//             })
//             .on(
//                 "postgres_changes",
//                 {
//                     event: "*",
//                     schema: "public",
//                     table: "messages",
//                     filter: `contact_id=eq.${contact.id}`,
//                 },
//                 (payload) => {
//                     console.log("Real-time message received:", payload);

//                     if (payload.eventType === "INSERT") {
//                         const newMessage = payload.new as Message;
//                         console.log("Processing new message:", newMessage);

//                         // Verificar se a mensagem é para o usuário atual
//                         if (newMessage.user_id !== user?.id) {
//                             console.log(
//                                 "Message not for current user, skipping"
//                             );
//                             return;
//                         }

//                         // Verificar se a mensagem já existe para evitar duplicatas
//                         setMessages((prev) => {
//                             const exists = prev.some(
//                                 (msg) => msg.id === newMessage.id
//                             );
//                             if (exists) {
//                                 console.log("Message already exists, skipping");
//                                 return prev;
//                             }
//                             console.log("Adding new message to state");
//                             return [...prev, newMessage];
//                         });
//                     } else if (payload.eventType === "UPDATE") {
//                         setMessages((prev) =>
//                             prev.map((msg) =>
//                                 msg.id === payload.new.id
//                                     ? { ...msg, ...payload.new }
//                                     : msg
//                             )
//                         );
//                     }
//                 }
//             )
//             .subscribe((status, err) => {
//                 console.log(
//                     `Subscription status for contact ${contact.id}:`,
//                     status
//                 );
//                 if (err) {
//                     console.error(
//                         `Subscription error for contact ${contact.id}:`,
//                         err
//                     );
//                 }

//                 // Update connection status
//                 switch (status) {
//                     case "SUBSCRIBED":
//                         setConnectionStatus("connected");
//                         break;
//                     case "CHANNEL_ERROR":
//                     case "TIMED_OUT":
//                     case "CLOSED":
//                         setConnectionStatus("disconnected");
//                         break;
//                     default:
//                         setConnectionStatus("connecting");
//                 }
//             });

//         return () => {
//             console.log(`Unsubscribing from messages-${contact.id}`);
//             channel.unsubscribe();
//         };
//     }, [contact.id, user?.id]);

//     useEffect(() => {
//         if (contact && user) {
//             fetchMessages();
//             const unsubscribe = setupRealtimeSubscription();

//             // Polling como backup - verifica por novas mensagens a cada 3 segundos
//             const pollingInterval = setInterval(() => {
//                 checkForNewMessages();
//             }, 3000);

//             return () => {
//                 unsubscribe();
//                 clearInterval(pollingInterval);
//             };
//         }
//     }, [
//         contact,
//         user,
//         fetchMessages,
//         setupRealtimeSubscription,
//         checkForNewMessages,
//     ]);

//     // Close emoji picker when clicking outside
//     useEffect(() => {
//         const handleClickOutside = (event: MouseEvent) => {
//             const target = event.target as HTMLElement;
//             if (showEmojiPicker && !target.closest('.emoji-picker-react')) {
//                 setShowEmojiPicker(false);
//             }
//         };

//         document.addEventListener('mousedown', handleClickOutside);
//         return () => {
//             document.removeEventListener('mousedown', handleClickOutside);
//         };
//     }, [showEmojiPicker]);

//     const sendMessage = async () => {
//         if (!newMessage.trim() || sending || !user) return;

//         try {
//             setSending(true);

//             // Apenas invoca a função do Supabase.
//             // Ela cuidará de enviar pela API e salvar no banco.
//             const { error: sendError } = await supabase.functions.invoke(
//                 "evolution-send", // Nome correto da função
//                 {
//                     body: {
//                         user_id: user.id,
//                         contact_id: contact.id,
//                         message: newMessage.trim(),
//                         message_type: "text",
//                     },
//                 }
//             );

//             if (sendError) {
//                 console.error("Error sending message:", sendError);
//                 toast({
//                     title: "Erro ao enviar mensagem",
//                     description: "Não foi possível enviar a mensagem.",
//                     variant: "destructive",
//                 });
//             }

//             setNewMessage("");
//         } catch (error) {
//             console.error("Error sending message:", error);
//             toast({
//                 title: "Erro ao enviar mensagem",
//                 description: "Ocorreu um erro inesperado.",
//                 variant: "destructive",
//             });
//         } finally {
//             setSending(false);
//         }
//     };
//     const handleKeyPress = (e: React.KeyboardEvent) => {
//         if (e.key === "Enter" && !e.shiftKey) {
//             e.preventDefault();
//             sendMessage();
//         }
//     };

//     const onEmojiClick = (emojiData: EmojiClickData) => {
//         setNewMessage(prev => prev + emojiData.emoji);
//         setShowEmojiPicker(false);
//         textareaRef.current?.focus();
//     };

//     const handleFileUpload = () => {
//         fileInputRef.current?.click();
//     };

//     const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
//         const files = e.target.files;
//         if (!files || files.length === 0) return;

//         // For now, just show a toast that file upload is coming soon
//         // In a real implementation, you would upload the file and send it
//         toast({
//             title: "Upload de arquivo",
//             description: "Funcionalidade em desenvolvimento. Em breve você poderá enviar arquivos!",
//         });

//         // Reset the file input
//         if (fileInputRef.current) {
//             fileInputRef.current.value = '';
//         }
//     };

//     const modalContent = (
//         <div
//             className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 animate-fade-in"
//             style={{
//                 position: "fixed",
//                 top: 0,
//                 left: 0,
//                 right: 0,
//                 bottom: 0,
//                 width: "100vw",
//                 height: "100vh",
//                 margin: 0,
//                 padding: "1rem",
//             }}
//             onClick={(e) => {
//                 if (e.target === e.currentTarget) {
//                     onClose();
//                 }
//             }}
//         >
//             <div
//                 className="bg-background border border-border rounded-lg shadow-2xl w-full max-w-2xl h-[80vh] flex flex-col animate-scale-in"
//                 onClick={(e) => e.stopPropagation()}
//             >
//                 {/* Header */}
//                 <div className="bg-card border-b border-border p-4 rounded-t-lg">
//                     <div className="flex items-center justify-between">
//                         <div className="flex items-center space-x-3">
//                             <Avatar className="w-10 h-10">
//                                 <AvatarImage
//                                     src={
//                                         contact.profile_picture_url || undefined
//                                     }
//                                 />
//                                 <AvatarFallback className="bg-secondary text-secondary-foreground">
//                                     {getContactInitials(contact.name)}
//                                 </AvatarFallback>
//                             </Avatar>

//                             <div className="flex-1">
//                                 <h3 className="font-semibold text-lg">
//                                     {contact.name || "Sem nome"}
//                                 </h3>
//                                 <div className="flex items-center space-x-2">
//                                     <p className="text-sm text-muted-foreground">
//                                         {formatWhatsAppNumber(
//                                             contact.whatsapp_number
//                                         )}
//                                     </p>
//                                     <div className="flex items-center space-x-1">
//                                         {connectionStatus === "connected" ? (
//                                             <Wifi className="w-3 h-3 text-green-500" />
//                                         ) : connectionStatus ===
//                                           "connecting" ? (
//                                             <RefreshCw className="w-3 h-3 text-yellow-500 animate-spin" />
//                                         ) : (
//                                             <WifiOff className="w-3 h-3 text-red-500" />
//                                         )}
//                                         <span className="text-xs text-muted-foreground">
//                                             {connectionStatus === "connected"
//                                                 ? "Online"
//                                                 : connectionStatus ===
//                                                   "connecting"
//                                                 ? "Conectando..."
//                                                 : "Offline"}
//                                         </span>
//                                     </div>
//                                 </div>
//                             </div>
//                         </div>

//                         <div className="flex items-center space-x-2">
//                             <Button
//                                 variant="ghost"
//                                 size="icon"
//                                 onClick={onClose}
//                                 title="Fechar chat"
//                             >
//                                 <X className="w-4 h-4" />
//                             </Button>
//                         </div>
//                     </div>
//                 </div>

//                 {/* Messages */}
//                 <ScrollArea className="flex-1 p-4 bg-muted/20">
//                     {loading ? (
//                         <div className="flex items-center justify-center py-12">
//                             <div className="text-center">
//                                 <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
//                                 <p className="text-sm text-muted-foreground">
//                                     Carregando conversa...
//                                 </p>
//                             </div>
//                         </div>
//                     ) : messages.length === 0 ? (
//                         <div className="flex items-center justify-center py-12">
//                             <div className="text-center">
//                                 <MessageSquare className="w-12 h-12 mx-auto text-muted-foreground mb-2" />
//                                 <h3 className="font-semibold mb-1">
//                                     Nenhuma mensagem ainda
//                                 </h3>
//                                 <p className="text-sm text-muted-foreground">
//                                     Envie a primeira mensagem para iniciar a
//                                     conversa.
//                                 </p>
//                             </div>
//                         </div>
//                     ) : (
//                         <div className="space-y-4">
//                             {messages.map((message) => (
//                                 <div
//                                     key={message.id}
//                                     className={`flex ${
//                                         message.is_from_contact
//                                             ? "justify-start"
//                                             : "justify-end"
//                                     }`}
//                                 >
//                                     <div
//                                         className={`max-w-[70%] rounded-lg px-3 py-2 ${
//                                             message.is_from_contact
//                                                 ? "bg-muted text-foreground"
//                                                 : "bg-primary text-primary-foreground"
//                                         }`}
//                                     >
//                                         <p className="text-sm">
//                                             {message.content}
//                                         </p>
//                                         <div
//                                             className={`flex items-center justify-end mt-1 space-x-1 ${
//                                                 message.is_from_contact
//                                                     ? "text-muted-foreground"
//                                                     : "text-primary-foreground/70"
//                                             }`}
//                                         >
//                                             <span className="text-xs">
//                                                 {formatDistanceToNow(
//                                                     new Date(message.timestamp),
//                                                     {
//                                                         addSuffix: true,
//                                                         locale: ptBR,
//                                                     }
//                                                 )}
//                                             </span>
//                                             {!message.is_from_contact && (
//                                                 <Check className="w-3 h-3 text-muted-foreground" />
//                                             )}
//                                         </div>
//                                     </div>
//                                 </div>
//                             ))}
//                             <div ref={messagesEndRef} />
//                         </div>
//                     )}
//                 </ScrollArea>

//                 {/* Message Input */}
//                 <div className="bg-card border-t border-border p-4 rounded-b-lg relative">
//                     {/* File input (hidden) */}
//                     <input
//                         type="file"
//                         ref={fileInputRef}
//                         onChange={handleFileChange}
//                         multiple
//                         accept="image/*,video/*,.pdf,.doc,.docx,.txt,.zip,.rar"
//                         className="hidden"
//                     />

//                     {/* Emoji Picker */}
//                     {showEmojiPicker && (
//                         <div className="absolute bottom-full left-4 mb-2 z-50">
//                             <EmojiPicker
//                                 onEmojiClick={onEmojiClick}
//                                 width={350}
//                                 height={400}
//                                 searchDisabled={false}
//                                 skinTonesDisabled={false}
//                                 previewConfig={{
//                                     showPreview: false
//                                 }}
//                             />
//                         </div>
//                     )}

//                     {/* Text area for message input */}
//                     <div className="flex flex-col space-y-2">
//                         <Textarea
//                             ref={textareaRef}
//                             value={newMessage}
//                             onChange={(e) => setNewMessage(e.target.value)}
//                             onKeyPress={handleKeyPress}
//                             placeholder="Digite sua mensagem..."
//                             className="min-h-[60px] max-h-[120px] resize-none"
//                             disabled={sending}
//                         />

//                         {/* Action buttons */}
//                         <div className="flex items-center justify-between">
//                             <div className="flex items-center space-x-2">
//                                 <Button
//                                     variant="ghost"
//                                     size="icon"
//                                     onClick={() => setShowEmojiPicker(!showEmojiPicker)}
//                                     title="Adicionar emoji"
//                                     className="h-8 w-8"
//                                 >
//                                     <Smile className="w-4 h-4" />
//                                 </Button>

//                                 <Button
//                                     variant="ghost"
//                                     size="icon"
//                                     onClick={handleFileUpload}
//                                     title="Enviar arquivo"
//                                     className="h-8 w-8"
//                                 >
//                                     <Paperclip className="w-4 h-4" />
//                                 </Button>
//                             </div>

//                             <Button
//                                 onClick={sendMessage}
//                                 disabled={!newMessage.trim() || sending}
//                                 size="icon"
//                                 className="h-8 w-8"
//                             >
//                                 <Send className="w-4 h-4" />
//                             </Button>
//                         </div>
//                     </div>
//                 </div>
//             </div>
//         </div>
//     );

//     return createPortal(modalContent, document.body);
// };
