import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { X, Mic, Square, Play, Pause, Send, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface VoiceRecorderProps {
    onClose: () => void;
    onSend: (audioBlob: Blob, duration: number) => Promise<void>;
}

export const VoiceRecorder = ({ onClose, onSend }: VoiceRecorderProps) => {
    const [isRecording, setIsRecording] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
    const [recordingTime, setRecordingTime] = useState(0);
    const [playbackTime, setPlaybackTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [isSending, setIsSending] = useState(false);

    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const { toast } = useToast();

    useEffect(() => {
        return () => {
            if (timerRef.current) {
                clearInterval(timerRef.current);
            }
            if (
                mediaRecorderRef.current &&
                mediaRecorderRef.current.state !== "inactive"
            ) {
                mediaRecorderRef.current.stop();
            }
        };
    }, []);

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true,
                    sampleRate: 44100,
                },
            });

            const mediaRecorder = new MediaRecorder(stream, {
                mimeType: "audio/webm;codecs=opus",
            });

            const chunks: BlobPart[] = [];

            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) {
                    chunks.push(e.data);
                }
            };

            mediaRecorder.onstop = () => {
                const blob = new Blob(chunks, {
                    type: "audio/webm;codecs=opus",
                });
                setRecordedBlob(blob);
                setDuration(recordingTime);
                stream.getTracks().forEach((track) => track.stop());
            };

            mediaRecorderRef.current = mediaRecorder;
            mediaRecorder.start();
            setIsRecording(true);
            setRecordingTime(0);

            // Start timer
            timerRef.current = setInterval(() => {
                setRecordingTime((prev) => prev + 1);
            }, 1000);
        } catch (error) {
            console.error("Erro ao acessar microfone:", error);
            toast({
                title: "Erro de gravação",
                description:
                    "Não foi possível acessar o microfone. Verifique as permissões.",
                variant: "destructive",
            });
        }
    };

    const stopRecording = () => {
        if (
            mediaRecorderRef.current &&
            mediaRecorderRef.current.state !== "inactive"
        ) {
            mediaRecorderRef.current.stop();
        }
        setIsRecording(false);
        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }
    };

    const playRecording = () => {
        if (!recordedBlob) return;

        if (audioRef.current) {
            audioRef.current.remove();
        }

        const audio = new Audio(URL.createObjectURL(recordedBlob));
        audioRef.current = audio;

        audio.addEventListener("timeupdate", () => {
            setPlaybackTime(audio.currentTime);
        });

        audio.addEventListener("ended", () => {
            setIsPlaying(false);
            setPlaybackTime(0);
        });

        audio.play();
        setIsPlaying(true);
    };

    const pausePlayback = () => {
        if (audioRef.current) {
            audioRef.current.pause();
            setIsPlaying(false);
        }
    };

    const deleteRecording = () => {
        setRecordedBlob(null);
        setDuration(0);
        setPlaybackTime(0);
        setRecordingTime(0);
        if (audioRef.current) {
            audioRef.current.remove();
            audioRef.current = null;
        }
    };

    const handleSend = async () => {
        if (!recordedBlob) return;

        setIsSending(true);
        try {
            await onSend(recordedBlob, duration);
            onClose();
        } catch (error) {
            console.error("Erro ao enviar áudio:", error);
            toast({
                title: "Erro ao enviar",
                description: "Não foi possível enviar o áudio.",
                variant: "destructive",
            });
        } finally {
            setIsSending(false);
        }
    };

    const formatTime = (seconds: number): string => {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, "0")}`;
    };

    return createPortal(
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-background rounded-lg p-6 w-full max-w-md shadow-xl border">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-semibold">Gravar Áudio</h3>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={onClose}
                        className="h-8 w-8"
                    >
                        <X className="w-4 h-4" />
                    </Button>
                </div>

                <div className="space-y-6">
                    {/* Recording Controls */}
                    <div className="flex items-center justify-center">
                        {!isRecording && !recordedBlob && (
                            <Button
                                onClick={startRecording}
                                size="lg"
                                className="rounded-full h-16 w-16 bg-red-500 hover:bg-red-600"
                            >
                                <Mic className="w-6 h-6" />
                            </Button>
                        )}

                        {isRecording && (
                            <Button
                                onClick={stopRecording}
                                size="lg"
                                className="rounded-full h-16 w-16 bg-red-500 hover:bg-red-600 animate-pulse"
                            >
                                <Square className="w-6 h-6" />
                            </Button>
                        )}

                        {recordedBlob && !isRecording && (
                            <div className="flex items-center gap-4">
                                <Button
                                    onClick={
                                        isPlaying
                                            ? pausePlayback
                                            : playRecording
                                    }
                                    size="lg"
                                    className="rounded-full h-12 w-12"
                                >
                                    {isPlaying ? (
                                        <Pause className="w-5 h-5" />
                                    ) : (
                                        <Play className="w-5 h-5" />
                                    )}
                                </Button>

                                <Button
                                    onClick={deleteRecording}
                                    variant="outline"
                                    size="lg"
                                    className="rounded-full h-12 w-12"
                                >
                                    <Trash2 className="w-5 h-5" />
                                </Button>
                            </div>
                        )}
                    </div>

                    {/* Timer/Progress */}
                    <div className="text-center">
                        {isRecording && (
                            <div className="space-y-2">
                                <div className="text-2xl font-mono text-red-500">
                                    {formatTime(recordingTime)}
                                </div>
                                <div className="text-sm text-muted-foreground">
                                    Gravando...
                                </div>
                            </div>
                        )}

                        {recordedBlob && !isRecording && (
                            <div className="space-y-2">
                                <div className="w-full bg-muted rounded-full h-2">
                                    <div
                                        className="bg-primary h-2 rounded-full transition-all duration-300"
                                        style={{
                                            width:
                                                duration > 0
                                                    ? `${
                                                          (playbackTime /
                                                              duration) *
                                                          100
                                                      }%`
                                                    : "0%",
                                        }}
                                    />
                                </div>
                                <div className="flex justify-between text-sm text-muted-foreground">
                                    <span>{formatTime(playbackTime)}</span>
                                    <span>{formatTime(duration)}</span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Action Buttons */}
                    {recordedBlob && (
                        <div className="flex gap-3">
                            <Button
                                onClick={onClose}
                                variant="outline"
                                className="flex-1"
                            >
                                Cancelar
                            </Button>
                            <Button
                                onClick={handleSend}
                                disabled={isSending}
                                className="flex-1"
                            >
                                {isSending ? (
                                    "Enviando..."
                                ) : (
                                    <>
                                        <Send className="w-4 h-4 mr-2" />
                                        Enviar
                                    </>
                                )}
                            </Button>
                        </div>
                    )}

                    {isRecording && (
                        <div className="text-center">
                            <p className="text-sm text-muted-foreground">
                                Toque no botão para parar a gravação
                            </p>
                        </div>
                    )}

                    {!isRecording && !recordedBlob && (
                        <div className="text-center">
                            <p className="text-sm text-muted-foreground">
                                Toque no microfone para começar a gravar
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
};
