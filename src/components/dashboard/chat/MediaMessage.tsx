import {
    File,
    Image as LucideImage,
    Play,
    AlertTriangle,
    Download,
} from "lucide-react";
import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { ImageLightbox } from "./ImageLightbox";

interface MediaMessageProps {
    content: string;
    mediaUrl: string | null;
    messageType: string; // expected: 'image' | 'video' | 'audio' | 'document' | 'sticker'
}

export const MediaMessage = ({
    content,
    mediaUrl,
    messageType,
}: MediaMessageProps) => {
    const [isPlaying, setIsPlaying] = useState(false);
    const [imageError, setImageError] = useState(false);
    const [stickerError, setStickerError] = useState(false);
    const [audioError, setAudioError] = useState(false);
    const [showLightbox, setShowLightbox] = useState(false);
    // Audio specific state
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const [audioDuration, setAudioDuration] = useState<number>(0);
    const [audioCurrent, setAudioCurrent] = useState<number>(0);
    const [isAudioLoading, setIsAudioLoading] = useState<boolean>(false);

    useEffect(() => {
        console.log(
            "🖼️ [MEDIA MESSAGE] Component mounted/updated with props:",
            {
                content,
                mediaUrl,
                messageType,
            }
        );
        // Reset error state when the URL changes
        setImageError(false);
        setStickerError(false);
        setAudioError(false);
    }, [mediaUrl, content, messageType]);

    const formatTime = (secs: number) => {
        if (!isFinite(secs)) return "0:00";
        const m = Math.floor(secs / 60);
        const s = Math.floor(secs % 60)
            .toString()
            .padStart(2, "0");
        return `${m}:${s}`;
    };

    const toggleAudioPlay = useCallback(() => {
        const el = audioRef.current;
        if (!el) return;

        if (el.paused) {
            // Verificar se o áudio está carregado
            if (el.readyState === 0) {
                console.log("🔄 [MEDIA MESSAGE] Carregando áudio primeiro...");
                el.load();
                return;
            }

            el.play().catch((err) => {
                console.error("❌ [MEDIA MESSAGE] Falha ao reproduzir áudio", {
                    error: err,
                    url: el.src,
                    readyState: el.readyState,
                    networkState: el.networkState,
                });

                // Definir erro para mostrar fallback
                setAudioError(true);
            });
        } else {
            el.pause();
        }
    }, []);

    const onSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
        const el = audioRef.current;
        if (!el) return;
        const value = Number(e.target.value);
        el.currentTime = value;
        setAudioCurrent(value);
    };

    useEffect(() => {
        if (messageType !== "audio" || !mediaUrl) return;

        const el = audioRef.current;
        if (!el) return;

        setIsAudioLoading(true);

        const onLoadedMeta = () => {
            setAudioDuration(el.duration);
            setIsAudioLoading(false);
        };
        const onTime = () => setAudioCurrent(el.currentTime);
        const onPlay = () => setIsPlaying(true);
        const onPause = () => setIsPlaying(false);
        const onEnded = () => {
            setIsPlaying(false);
            setAudioCurrent(0);
        };
        const onLoadStart = () => setIsAudioLoading(true);
        const onCanPlay = () => setIsAudioLoading(false);
        const onError = (e: Event) => {
            setIsAudioLoading(false);
            setAudioError(true);
            const target = e.target as HTMLAudioElement;
            console.error("❌ [MEDIA MESSAGE] Erro ao carregar áudio:", {
                url: mediaUrl,
                error: target.error,
                networkState: target.networkState,
                readyState: target.readyState,
            });
        };

        el.addEventListener("loadstart", onLoadStart);
        el.addEventListener("loadedmetadata", onLoadedMeta);
        el.addEventListener("canplay", onCanPlay);
        el.addEventListener("timeupdate", onTime);
        el.addEventListener("play", onPlay);
        el.addEventListener("pause", onPause);
        el.addEventListener("ended", onEnded);
        el.addEventListener("error", onError);

        return () => {
            el.removeEventListener("loadstart", onLoadStart);
            el.removeEventListener("loadedmetadata", onLoadedMeta);
            el.removeEventListener("canplay", onCanPlay);
            el.removeEventListener("timeupdate", onTime);
            el.removeEventListener("play", onPlay);
            el.removeEventListener("pause", onPause);
            el.removeEventListener("ended", onEnded);
            el.removeEventListener("error", onError);
        };
    }, [messageType, mediaUrl]);

    const renderMediaContent = () => {
        if (!mediaUrl) {
            return (
                <div className="flex items-center text-muted-foreground">
                    <AlertTriangle className="w-4 h-4 mr-2" />
                    <span>Mídia indisponível</span>
                </div>
            );
        }

        switch (messageType) {
            case "image":
                if (imageError) {
                    return (
                        <div className="flex flex-col items-center justify-center text-center text-muted-foreground bg-muted p-4 rounded-lg">
                            <AlertTriangle className="w-8 h-8 mb-2 text-red-500" />
                            <span className="text-sm font-semibold">
                                Erro ao carregar imagem
                            </span>
                            <p className="text-xs mt-1">
                                Não foi possível exibir a imagem.
                            </p>
                            <Button
                                variant="outline"
                                size="sm"
                                className="mt-3"
                                onClick={() => window.open(mediaUrl, "_blank")}
                            >
                                <Download className="w-4 h-4 mr-2" />
                                Tentar abrir
                            </Button>
                        </div>
                    );
                }
                return (
                    <>
                        <img
                            src={mediaUrl}
                            alt={content || "Imagem"}
                            className="w-full max-w-[320px] sm:max-w-[400px] md:max-w-[480px] max-h-[60vh] rounded-lg object-contain cursor-pointer hover:opacity-90 transition-opacity"
                            onClick={() => setShowLightbox(true)}
                            onError={() => {
                                console.error(
                                    "❌ [MEDIA MESSAGE] onError triggered for image:",
                                    mediaUrl
                                );
                                setImageError(true);
                            }}
                            onLoad={() =>
                                console.log(
                                    "✅ [MEDIA MESSAGE] Image loaded successfully:",
                                    mediaUrl
                                )
                            }
                        />
                        <ImageLightbox
                            isOpen={showLightbox}
                            onClose={() => setShowLightbox(false)}
                            imageUrl={mediaUrl}
                            altText={content || "Imagem"}
                        />
                    </>
                );

            case "sticker":
                if (stickerError) {
                    return (
                        <div className="flex flex-col items-center justify-center text-center text-muted-foreground bg-muted p-4 rounded-xl border border-destructive/30">
                            <AlertTriangle className="w-8 h-8 mb-2 text-red-500" />
                            <span className="text-sm font-semibold">
                                Erro ao carregar figurinha
                            </span>
                            <Button
                                variant="outline"
                                size="sm"
                                className="mt-3"
                                onClick={() => window.open(mediaUrl, "_blank")}
                            >
                                <Download className="w-4 h-4 mr-2" />
                                Abrir
                            </Button>
                        </div>
                    );
                }
                return (
                    <div
                        className="inline-flex p-2 rounded-xl bg-muted/40 backdrop-blur-sm border shadow-sm max-w-[160px] max-h-[160px] cursor-pointer hover:scale-105 transition-transform"
                        onClick={() => window.open(mediaUrl, "_blank")}
                    >
                        <img
                            src={mediaUrl}
                            alt="Sticker"
                            className="w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 object-contain"
                            decoding="async"
                            onError={() => {
                                console.error(
                                    "❌ [MEDIA MESSAGE] onError triggered for sticker:",
                                    mediaUrl
                                );
                                setStickerError(true);
                            }}
                            onLoad={() =>
                                console.log(
                                    "✅ [MEDIA MESSAGE] Sticker loaded successfully:",
                                    mediaUrl
                                )
                            }
                        />
                    </div>
                );

            case "audio":
                if (audioError) {
                    return (
                        <div className="w-full max-w-[360px] select-none">
                            <div className="flex items-center gap-3 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                                <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900 flex items-center justify-center">
                                    <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
                                </div>
                                <div className="flex-1">
                                    <p className="text-sm font-medium text-red-800 dark:text-red-200">
                                        Erro ao carregar áudio
                                    </p>
                                    <p className="text-xs text-red-600 dark:text-red-400">
                                        Formato não suportado pelo navegador
                                    </p>
                                </div>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        const link =
                                            document.createElement("a");
                                        link.href = mediaUrl;
                                        link.download = "audio.mp3";
                                        document.body.appendChild(link);
                                        link.click();
                                        document.body.removeChild(link);
                                    }}
                                    className="flex-shrink-0"
                                >
                                    <Download className="w-4 h-4 mr-1" />
                                    Baixar
                                </Button>
                            </div>
                        </div>
                    );
                }

                return (
                    <div className="w-full max-w-[360px] select-none">
                        <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/50 backdrop-blur-sm border">
                            <button
                                type="button"
                                aria-label={
                                    isPlaying
                                        ? "Pausar áudio"
                                        : "Reproduzir áudio"
                                }
                                onClick={toggleAudioPlay}
                                className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary/50 transition"
                            >
                                {isPlaying ? (
                                    // Pause icon
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        className="w-5 h-5"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <rect
                                            x="6"
                                            y="4"
                                            width="4"
                                            height="16"
                                        />
                                        <rect
                                            x="14"
                                            y="4"
                                            width="4"
                                            height="16"
                                        />
                                    </svg>
                                ) : (
                                    <Play className="w-5 h-5" />
                                )}
                            </button>
                            <div className="flex-1 flex flex-col gap-1">
                                <input
                                    type="range"
                                    min={0}
                                    max={audioDuration || 0}
                                    step={0.1}
                                    value={audioCurrent}
                                    onChange={onSeek}
                                    className="w-full accent-primary cursor-pointer"
                                    aria-label="Progresso do áudio"
                                />
                                <div className="flex justify-between text-[11px] font-mono text-muted-foreground">
                                    <span>{formatTime(audioCurrent)}</span>
                                    <span>{formatTime(audioDuration)}</span>
                                </div>
                            </div>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                    const link = document.createElement("a");
                                    link.href = mediaUrl;
                                    link.download = "audio.mp3";
                                    document.body.appendChild(link);
                                    link.click();
                                    document.body.removeChild(link);
                                }}
                                className="flex-shrink-0 h-8 w-8"
                                title="Baixar áudio"
                            >
                                <Download className="w-4 h-4" />
                            </Button>
                        </div>
                        <audio
                            ref={audioRef}
                            preload="metadata"
                            className="hidden"
                        >
                            <source src={mediaUrl} type="audio/mpeg" />
                            <source src={mediaUrl} type="audio/mp3" />
                            <source src={mediaUrl} type="audio/wav" />
                            <source src={mediaUrl} type="audio/ogg" />
                            <source src={mediaUrl} type="audio/webm" />
                            <source src={mediaUrl} type="audio/m4a" />
                            Seu navegador não suporta o elemento de áudio.
                        </audio>
                        {isAudioLoading && (
                            <p className="mt-1 text-xs text-muted-foreground">
                                Carregando áudio...
                            </p>
                        )}

                        {/* Fallback HTML5 audio controls - aparece se houver problema */}
                        <div className="mt-2">
                            <audio
                                controls
                                className="w-full max-w-[320px] h-8"
                                style={{
                                    display: audioError ? "block" : "none",
                                }}
                            >
                                <source src={mediaUrl} type="audio/mpeg" />
                                <source src={mediaUrl} type="audio/mp3" />
                                <source src={mediaUrl} type="audio/wav" />
                                <source src={mediaUrl} type="audio/ogg" />
                                <source src={mediaUrl} type="audio/webm" />
                                Seu navegador não suporta reprodução de áudio.
                            </audio>
                        </div>
                    </div>
                );

            case "video":
                return (
                    <div className="relative w-full max-w-[320px] sm:max-w-[400px] md:max-w-[480px] rounded-lg overflow-hidden">
                        <video
                            src={mediaUrl}
                            controls={isPlaying}
                            className="w-full"
                            onEnded={() => setIsPlaying(false)}
                        />
                        {!isPlaying && (
                            <div
                                className="absolute inset-0 flex items-center justify-center bg-black/50 cursor-pointer"
                                onClick={() => setIsPlaying(true)}
                            >
                                <Play className="w-12 h-12 text-white" />
                            </div>
                        )}
                    </div>
                );

            case "document":
                return (
                    <a
                        href={mediaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center p-3 bg-muted rounded-lg hover:bg-muted/80 transition-colors max-w-[85vw] sm:max-w-[400px] md:max-w-[480px]"
                    >
                        <File className="w-6 h-6 mr-3 text-primary" />
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold truncate">
                                {content || "Documento"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Clique para abrir
                            </p>
                        </div>
                    </a>
                );

            default:
                return (
                    <div className="flex items-center text-muted-foreground">
                        <LucideImage className="w-4 h-4 mr-2" />
                        <span>Tipo de mídia não suportado</span>
                    </div>
                );
        }
    };

    return (
        <>
            {renderMediaContent()}
            {(() => {
                const trimmed = (content || "").trim();

                // Lista de textos que são apenas nomes de arquivo ou placeholders
                const fileNamePatterns = [
                    /^audio_\d+\.(mp3|wav|ogg|webm)$/i, // arquivos de áudio gerados
                    /^image_\d+\.(jpg|jpeg|png|gif|webp)$/i, // arquivos de imagem gerados
                    /^video_\d+\.(mp4|avi|mov|webm)$/i, // arquivos de vídeo gerados
                    /^document_\d+\.(pdf|doc|docx|txt|xlsx|pptx)$/i, // arquivos de documento gerados
                    /^\d{8}_\d{6}_.*\.(pdf|doc|docx|txt|xlsx|pptx)$/i, // documentos com timestamp
                    /^file_\d+\.(pdf|doc|docx|txt|xlsx|pptx)$/i, // arquivos genéricos
                    /^untitled\.(pdf|doc|docx|txt|xlsx|pptx)$/i, // arquivos sem nome
                ];

                const placeholders = [
                    "Imagem",
                    "Vídeo",
                    "Áudio",
                    "Documento",
                    "Figurinha",
                ];

                // Verifica se é apenas um placeholder ou nome de arquivo gerado
                const isPlaceholder = placeholders.includes(trimmed);
                const isGeneratedFileName = fileNamePatterns.some((pattern) =>
                    pattern.test(trimmed)
                );

                // Só mostra o texto se for uma legenda real (não placeholder nem nome de arquivo)
                const hasRealCaption =
                    trimmed && !isPlaceholder && !isGeneratedFileName;

                // Aplicar a mesma regra para todos os tipos de mídia, incluindo documentos
                const shouldShow = hasRealCaption;

                return shouldShow ? (
                    <p className="text-sm mt-1 max-w-[85vw] sm:max-w-[400px] md:max-w-[480px] break-words">
                        {trimmed}
                    </p>
                ) : null;
            })()}
        </>
    );
};
