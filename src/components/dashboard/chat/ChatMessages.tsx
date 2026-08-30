import { useState, useRef, useEffect, useCallback } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, MoreVertical, Smile, Paperclip, Zap, Mic } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import EmojiPicker, { EmojiClickData } from "emoji-picker-react";
import { FileUploadModal } from "./FileUploadModal";
import { VoiceRecorder } from "./VoiceRecorder";
import { QuickResponseModal } from "./QuickResponseModal";
import { MediaMessage } from "./MediaMessage";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import { Database } from "@/types/database.types";
import { formatPhoneNumber } from "@/lib/phone-utils";

type QuickResponse = Database["public"]["Tables"]["quick_responses"]["Row"];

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
    onOpenContactModal?: () => void;
}

export const ChatMessages = ({
    contact,
    messages,
    onSendMessage,
    onOpenContactModal,
}: ChatMessagesProps) => {
    const { user } = useAuth();
    const [newMessage, setNewMessage] = useState("");
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showQuickResponseModal, setShowQuickResponseModal] = useState(false);
    const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [quickResponses, setQuickResponses] = useState<QuickResponse[]>([]);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { toast } = useToast();

    // Carregar respostas rápidas para os atalhos
    const loadQuickResponses = useCallback(async () => {
        if (!user?.id) return;

        try {
            const { data, error } = await supabase
                .from("quick_responses")
                .select("*")
                .eq("user_id", user.id);

            if (error) throw error;
            setQuickResponses(data || []);
        } catch (error) {
            console.error("Erro ao carregar respostas rápidas:", error);
        }
    }, [user?.id]);

    useEffect(() => {
        loadQuickResponses();
    }, [loadQuickResponses]);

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
            textareaRef.current?.focus();
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    // Função para processar atalhos de resposta rápida
    const handleMessageChange = async (value: string) => {
        // Verificar se a mensagem termina com um atalho de resposta rápida
        const words = value.split(" ");
        const lastWord = words[words.length - 1];

        if (lastWord.startsWith("/") && lastWord.length > 1) {
            const shortcut = lastWord.substring(1); // Remove o "/"
            const matchingResponse = quickResponses.find(
                (r) => r.shortcut === shortcut
            );

            if (matchingResponse) {
                // Substituir o atalho pelo conteúdo da resposta rápida
                const newText = words.slice(0, -1).join(" ");
                const finalText = newText
                    ? `${newText} ${matchingResponse.content}`
                    : matchingResponse.content;

                setNewMessage(finalText);

                // Incrementar contador de uso
                try {
                    await supabase
                        .from("quick_responses")
                        .update({
                            usage_count:
                                (matchingResponse.usage_count || 0) + 1,
                        })
                        .eq("id", matchingResponse.id);
                } catch (error) {
                    console.error("Erro ao atualizar contador:", error);
                }

                return;
            }
        }

        setNewMessage(value);
    };

    const handleQuickResponseSelect = (content: string) => {
        setNewMessage(newMessage + (newMessage ? " " : "") + content);
        textareaRef.current?.focus();
    };

    const onEmojiClick = (emojiData: EmojiClickData) => {
        const textarea = textareaRef.current;
        if (!textarea) {
            // Fallback para quando não conseguir acessar o textarea
            setNewMessage((prev) => prev + emojiData.emoji);
            return;
        }

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const currentValue = newMessage;

        // Insere o emoji na posição do cursor
        const newValue =
            currentValue.slice(0, start) +
            emojiData.emoji +
            currentValue.slice(end);
        setNewMessage(newValue);

        // Restore cursor position after emoji
        setTimeout(() => {
            const newCursorPosition = start + emojiData.emoji.length;
            textarea.focus();
            textarea.setSelectionRange(newCursorPosition, newCursorPosition);
        }, 0);
    };

    const handleFileUpload = () => {
        fileInputRef.current?.click();
    };

    const convertFileToBase64 = (file: File): Promise<string> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => {
                if (typeof reader.result === "string") {
                    // Remove o prefixo "data:mime/type;base64," para obter apenas o base64
                    const base64 = reader.result.split(",")[1];
                    resolve(base64);
                } else {
                    reject(new Error("Failed to convert file to base64"));
                }
            };
            reader.onerror = () => reject(new Error("Error reading file"));
        });
    };

    const getMediaType = (
        mimeType: string
    ): "image" | "video" | "document" | "audio" => {
        if (mimeType.startsWith("image/")) return "image";
        if (mimeType.startsWith("video/")) return "video";
        if (mimeType.startsWith("audio/")) return "audio";
        return "document";
    };

    const sendFileMessage = async (file: File, caption: string) => {
        if (!user || !contact) {
            throw new Error("Usuário ou contato não encontrado");
        }

        try {
            // Converter arquivo para base64
            const base64Data = await convertFileToBase64(file);

            // Preparar dados para a Evolution API v2
            const mediaData = {
                user_id: user.id,
                contact_id: contact.id,
                number: contact.whatsapp_number,
                mediatype: getMediaType(file.type),
                mimetype: file.type,
                caption: caption?.trim() || "", // Só enviar se não estiver vazia
                media: base64Data,
                fileName: file.name,
                message_type: "media",
            };

            // Enviar via função do Supabase que chama a Evolution API
            const { error: sendError } = await supabase.functions.invoke(
                "evolution-send",
                {
                    body: mediaData,
                }
            );

            if (sendError) {
                console.error("Error sending media message:", sendError);
                throw new Error(sendError.message || "Erro ao enviar arquivo");
            }

            // Limpar arquivo selecionado
            setSelectedFile(null);
            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }
        } catch (error) {
            console.error("Error in sendFileMessage:", error);
            throw error;
        }
    };

    const sendVoiceMessage = async (audioBlob: Blob, duration: number) => {
        if (!user || !contact) {
            throw new Error("Usuário ou contato não encontrado");
        }

        try {
            // Converter áudio para base64
            const base64Data = await convertBlobToBase64(audioBlob);

            // Preparar dados para a Evolution API v2
            // Usar audio/ogg para mensagens de voz (formato preferido do WhatsApp)
            const mediaData = {
                user_id: user.id,
                contact_id: contact.id,
                number: contact.whatsapp_number,
                mediatype: "audio",
                mimetype: "audio/ogg; codecs=opus", // Formato nativo do WhatsApp para voz
                caption: "",
                media: base64Data,
                fileName: `voice_${Date.now()}.ogg`,
                message_type: "voice", // Tipo específico para mensagem de voz
            };

            // Enviar via função do Supabase que chama a Evolution API
            const { error: sendError } = await supabase.functions.invoke(
                "evolution-send",
                {
                    body: mediaData,
                }
            );

            if (sendError) {
                console.error("Error sending voice message:", sendError);
                throw new Error(sendError.message || "Erro ao enviar áudio");
            }

            setShowVoiceRecorder(false);
        } catch (error) {
            console.error("Error in sendVoiceMessage:", error);
            throw error;
        }
    };

    const convertBlobToBase64 = (blob: Blob): Promise<string> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(blob);
            reader.onload = () => {
                const result = reader.result as string;
                // Remove o prefix para enviar apenas o base64
                const base64Only = result.split(",")[1];
                resolve(base64Only);
            };
            reader.onerror = () => reject(new Error("Error reading blob"));
        });
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        const file = files[0];

        // Validar tamanho do arquivo (máximo 16MB)
        const maxSize = 16 * 1024 * 1024; // 16MB
        if (file.size > maxSize) {
            toast({
                title: "Arquivo muito grande",
                description: "O arquivo deve ter no máximo 16MB.",
                variant: "destructive",
            });
            return;
        }

        // Validar tipo de arquivo
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/gif",
            "image/webp",
            "video/mp4",
            "video/avi",
            "video/mov",
            "video/wmv",
            "audio/mp3",
            "audio/wav",
            "audio/ogg",
            "audio/mpeg",
            "audio/webm",
            "audio/m4a",
            "application/pdf",
            "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "text/plain",
            "application/zip",
            "application/x-rar-compressed",
        ];

        if (!allowedTypes.includes(file.type)) {
            toast({
                title: "Tipo de arquivo não suportado",
                description:
                    "Envie apenas imagens, vídeos, documentos PDF, Word ou arquivos de texto.",
                variant: "destructive",
            });
            return;
        }

        // Definir arquivo selecionado para abrir o modal
        setSelectedFile(file);
    };

    // Close emoji picker when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as HTMLElement;

            // Verifica se o clique foi fora do emoji picker e fora do botão de emoji
            if (
                showEmojiPicker &&
                !target.closest(".emoji-picker-react") &&
                !target.closest('[title="Adicionar emoji"]') &&
                !target.closest(".epr-emoji-category") &&
                !target.closest(".epr-emoji") &&
                !target.closest(".epr-search") &&
                !target.closest(".epr-category-nav")
            ) {
                setShowEmojiPicker(false);
            }
        };

        // Usando 'click' ao invés de 'mousedown' para evitar conflitos
        document.addEventListener("click", handleClickOutside);
        return () => {
            document.removeEventListener("click", handleClickOutside);
        };
    }, [showEmojiPicker]);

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
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={onOpenContactModal}
                        >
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
                        messages.map((message) => {
                            const isMediaMessage =
                                message.message_type !== "text" &&
                                [
                                    "image",
                                    "video",
                                    "audio",
                                    "document",
                                    "sticker",
                                ].includes(message.message_type);

                            // Log media message detection
                            if (isMediaMessage) {
                                console.log(
                                    "🎯 [CHAT MESSAGES] Media message detected:",
                                    {
                                        id: message.id,
                                        type: message.message_type,
                                        hasMediaUrl: !!message.media_url,
                                        mediaUrl: message.media_url,
                                        content: message.content,
                                        isFromContact: message.is_from_contact,
                                    }
                                );
                            }

                            return (
                                <div
                                    key={message.id}
                                    className={`flex ${
                                        message.is_from_contact
                                            ? "justify-start"
                                            : "justify-end"
                                    }`}
                                >
                                    <div
                                        className={`max-w-[40%] rounded-2xl p-2 ${
                                            message.is_from_contact
                                                ? "bg-muted text-foreground"
                                                : "bg-primary text-primary-foreground"
                                        }`}
                                    >
                                        {isMediaMessage ? (
                                            <div className="flex flex-col">
                                                <MediaMessage
                                                    content={message.content}
                                                    mediaUrl={message.media_url}
                                                    messageType={
                                                        message.message_type
                                                    }
                                                />
                                            </div>
                                        ) : (
                                            <p className="text-sm whitespace-pre-wrap">
                                                {message.content}
                                            </p>
                                        )}
                                        <p
                                            className={`text-xs mt-1 ${
                                                message.is_from_contact
                                                    ? "text-muted-foreground"
                                                    : "text-primary-foreground/70"
                                            }`}
                                        >
                                            {formatMessageTime(
                                                message.timestamp
                                            )}
                                        </p>
                                    </div>
                                </div>
                            );
                        })
                    )}
                    <div ref={messagesEndRef} />
                </div>
            </ScrollArea>

            {/* Input de nova mensagem */}
            <div className="p-4 border-t border-border bg-card relative">
                {/* File input (hidden) */}
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    multiple
                    accept="image/*,video/*,.pdf,.doc,.docx,.txt,.zip,.rar"
                    className="hidden"
                />

                {/* Emoji Picker */}
                {showEmojiPicker && (
                    <div className="absolute bottom-full left-4 mb-2 z-50">
                        <EmojiPicker
                            onEmojiClick={onEmojiClick}
                            width={350}
                            height={400}
                            searchDisabled={false}
                            skinTonesDisabled={false}
                            previewConfig={{
                                showPreview: false,
                            }}
                            lazyLoadEmojis={true}
                        />
                    </div>
                )}

                {/* Text area for message input */}
                <div className="flex flex-col space-y-2">
                    <Textarea
                        ref={textareaRef}
                        value={newMessage}
                        onChange={(e) => handleMessageChange(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Digite sua mensagem ou /atalho para resposta rápida..."
                        className="min-h-[60px] max-h-[120px] resize-none"
                    />

                    {/* Action buttons */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() =>
                                    setShowEmojiPicker(!showEmojiPicker)
                                }
                                title="Adicionar emoji"
                                className="h-8 w-8"
                            >
                                <Smile className="w-4 h-4" />
                            </Button>

                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={handleFileUpload}
                                title="Enviar arquivo"
                                className="h-8 w-8"
                            >
                                <Paperclip className="w-4 h-4" />
                            </Button>

                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setShowVoiceRecorder(true)}
                                title="Gravar áudio"
                                className="h-8 w-8"
                            >
                                <Mic className="w-4 h-4" />
                            </Button>

                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setShowQuickResponseModal(true)}
                                title="Respostas rápidas"
                                className="h-8 w-8"
                            >
                                <Zap className="w-4 h-4" />
                            </Button>
                        </div>

                        <Button
                            onClick={handleSendMessage}
                            disabled={!newMessage.trim()}
                            size="icon"
                            className="h-8 w-8"
                        >
                            <Send className="w-4 h-4" />
                        </Button>
                    </div>
                </div>
            </div>

            {/* File Upload Modal */}
            {selectedFile && (
                <FileUploadModal
                    file={selectedFile}
                    onClose={() => setSelectedFile(null)}
                    onSend={sendFileMessage}
                />
            )}

            {/* Voice Recorder Modal */}
            {showVoiceRecorder && (
                <VoiceRecorder
                    onClose={() => setShowVoiceRecorder(false)}
                    onSend={sendVoiceMessage}
                />
            )}

            {/* Quick Response Modal */}
            <QuickResponseModal
                open={showQuickResponseModal}
                onClose={() => setShowQuickResponseModal(false)}
                onSelectResponse={handleQuickResponseSelect}
            />
        </>
    );
};
