import { useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { X, Upload, FileText, Image, Video, File, Music } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface FileUploadModalProps {
    file: File;
    onClose: () => void;
    onSend: (file: File, caption: string) => Promise<void>;
}

export const FileUploadModal = ({
    file,
    onClose,
    onSend,
}: FileUploadModalProps) => {
    const [caption, setCaption] = useState("");
    const [isUploading, setIsUploading] = useState(false);
    const { toast } = useToast();

    const getFileIcon = (mimeType: string) => {
        if (mimeType.startsWith("image/")) return <Image className="w-8 h-8" />;
        if (mimeType.startsWith("video/")) return <Video className="w-8 h-8" />;
        if (mimeType.startsWith("audio/")) return <Music className="w-8 h-8" />;
        if (mimeType.includes("pdf") || mimeType.includes("document"))
            return <FileText className="w-8 h-8" />;
        return <File className="w-8 h-8" />;
    };

    const getMediaType = (
        mimeType: string
    ): "image" | "video" | "document" | "audio" => {
        if (mimeType.startsWith("image/")) return "image";
        if (mimeType.startsWith("video/")) return "video";
        if (mimeType.startsWith("audio/")) return "audio";
        return "document";
    };

    const formatFileSize = (bytes: number): string => {
        if (bytes === 0) return "0 Bytes";
        const k = 1024;
        const sizes = ["Bytes", "KB", "MB", "GB"];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
    };

    const handleSend = async () => {
        setIsUploading(true);
        try {
            await onSend(file, caption);
            toast({
                title: "Arquivo enviado",
                description: "O arquivo foi enviado com sucesso!",
            });
            onClose();
        } catch (error) {
            console.error("Error sending file:", error);
            toast({
                title: "Erro ao enviar arquivo",
                description:
                    "Não foi possível enviar o arquivo. Tente novamente.",
                variant: "destructive",
            });
        } finally {
            setIsUploading(false);
        }
    };

    const modalContent = (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
            <div className="bg-background border border-border rounded-lg shadow-2xl w-full max-w-md flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-border">
                    <h3
                        id="file-upload-title"
                        className="text-lg font-semibold"
                    >
                        Enviar Arquivo
                    </h3>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={onClose}
                        disabled={isUploading}
                        aria-label="Fechar modal"
                    >
                        <X className="w-4 h-4" />
                    </Button>
                </div>

                {/* File Preview */}
                <div className="p-4">
                    <div className="flex items-center space-x-3 p-3 border border-border rounded-lg bg-muted/20">
                        <div className="text-muted-foreground">
                            {getFileIcon(file.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">
                                {file.name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {formatFileSize(file.size)} •{" "}
                                {getMediaType(file.type)}
                            </p>
                        </div>
                    </div>

                    {/* Image Preview */}
                    {file.type.startsWith("image/") && (
                        <div className="mt-3">
                            <img
                                src={URL.createObjectURL(file)}
                                alt="Preview"
                                className="w-full h-40 object-cover rounded-lg border border-border"
                                onLoad={(e) =>
                                    URL.revokeObjectURL(
                                        (e.target as HTMLImageElement).src
                                    )
                                }
                            />
                        </div>
                    )}

                    {/* Caption Input */}
                    <div className="mt-4">
                        <label
                            htmlFor="caption-input"
                            className="text-sm font-medium text-foreground"
                        >
                            Legenda (opcional)
                        </label>
                        <Textarea
                            id="caption-input"
                            value={caption}
                            onChange={(e) => setCaption(e.target.value)}
                            placeholder="Adicione uma legenda ao arquivo..."
                            className="mt-2 min-h-[80px] resize-none"
                            disabled={isUploading}
                        />
                    </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end space-x-2 p-4 border-t border-border">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isUploading}
                    >
                        Cancelar
                    </Button>
                    <Button
                        onClick={handleSend}
                        disabled={isUploading}
                        className="min-w-[80px]"
                    >
                        {isUploading ? (
                            <>
                                <Upload className="w-4 h-4 mr-2 animate-spin" />
                                Enviando...
                            </>
                        ) : (
                            <>
                                <Upload className="w-4 h-4 mr-2" />
                                Enviar
                            </>
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );

    return createPortal(modalContent, document.body);
};
