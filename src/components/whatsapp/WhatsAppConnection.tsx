import { useState, useEffect, useCallback } from "react";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
    QrCode,
    CheckCircle,
    AlertCircle,
    Loader2,
    RefreshCw,
    Wifi,
    WifiOff,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";

interface WhatsAppConnectionProps {
    onConnectionChange?: (isConnected: boolean) => void;
}

export const WhatsAppConnection = ({
    onConnectionChange,
}: WhatsAppConnectionProps) => {
    const { user } = useAuth();
    const { toast } = useToast();

    const [loading, setLoading] = useState(false);
    const [connectionStatus, setConnectionStatus] = useState<
        "disconnected" | "connecting" | "connected"
    >("disconnected");
    const [qrCode, setQrCode] = useState<string | null>(null);
    type ProfileInfo = { phone_number?: string; profile_name?: string };
    type WhatsAppSettingsRow = {
        user_id: string;
        is_connected: boolean;
        connection_status: "disconnected" | "connecting" | "connected" | null;
        qr_code_base64?: string | null;
        evolution_instance_name?: string | null;
        phone_number?: string | null;
        profile_name?: string | null;
    };

    const [profileInfo, setProfileInfo] = useState<ProfileInfo | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [showDisconnectDialog, setShowDisconnectDialog] = useState(false);

    // Polling removido: vamos confiar apenas no realtime + leitura inicial

    const updateConnectionStatus = useCallback(
        (data: WhatsAppSettingsRow) => {
            console.log("Updating connection status:", data);

            const newStatus = data.is_connected
                ? "connected"
                : data.connection_status || "disconnected";

            console.log(
                "New status:",
                newStatus,
                "is_connected:",
                data.is_connected
            );
            setConnectionStatus(newStatus);

            // Só atualizar QR code se:
            // 1. Estiver conectado (limpar QR code)
            // 2. Tiver um novo QR code disponível
            // 3. Estiver desconectado (limpar QR code)
            if (data.is_connected || newStatus === "disconnected") {
                setQrCode(null);
            } else if (data.qr_code_base64) {
                setQrCode(data.qr_code_base64);
            }

            if (data.is_connected) {
                setProfileInfo({
                    phone_number: data.phone_number || undefined,
                    profile_name: data.profile_name || undefined,
                });
                // Limpar possíveis erros quando conectar
                setError(null);
            } else {
                setProfileInfo(null);
            }

            onConnectionChange?.(data.is_connected);
        },
        [onConnectionChange]
    );

    const checkConnectionStatus = useCallback(async () => {
        if (!user) return;

        try {
            const { data, error } = await supabase
                .from("whatsapp_settings")
                .select("*")
                .eq("user_id", user.id)
                .maybeSingle();

            if (error) {
                console.error("Error checking connection status:", error);
                setError("Erro ao verificar status da conexão");
                return;
            }

            if (data) {
                updateConnectionStatus(data as WhatsAppSettingsRow);
            } else {
                setConnectionStatus("disconnected");
                setQrCode(null);
                setProfileInfo(null);
            }
        } catch (err) {
            const e = err as Error;
            console.error("Error checking connection status:", e);
            setError("Erro ao verificar status da conexão");
        }
    }, [updateConnectionStatus, user]);

    useEffect(() => {
        if (user) {
            // Check initial connection status
            checkConnectionStatus();

            // Configurar subscription para atualizações em tempo real
            const subscription = supabase
                .channel(`whatsapp-status-${user.id}`)
                .on(
                    "postgres_changes",
                    {
                        event: "*",
                        schema: "public",
                        table: "whatsapp_settings",
                        filter: `user_id=eq.${user.id}`,
                    },
                    (payload) => {
                        console.log(
                            "WhatsApp status update received:",
                            payload
                        );

                        // Handle both INSERT and UPDATE events
                        if (
                            payload.eventType === "INSERT" ||
                            payload.eventType === "UPDATE"
                        ) {
                            if (payload.new) {
                                updateConnectionStatus(
                                    payload.new as WhatsAppSettingsRow
                                );
                            }
                        } else if (payload.eventType === "DELETE") {
                            // Handle DELETE event
                            setConnectionStatus("disconnected");
                            setQrCode(null);
                            setProfileInfo(null);
                            onConnectionChange?.(false);
                        }
                    }
                )
                .subscribe((status) => {
                    console.log("Realtime subscription status:", status);

                    if (status !== "SUBSCRIBED") {
                        console.error(
                            "Realtime subscription not active:",
                            status
                        );
                        // TODO: Implement fallback polling if needed
                    }
                });

            return () => {
                console.log("Cleaning up realtime subscription");
                supabase.removeChannel(subscription);
            };
        }
    }, [
        user,
        checkConnectionStatus,
        updateConnectionStatus,
        onConnectionChange,
    ]);

    // updateConnectionStatus and checkConnectionStatus defined above

    const createInstance = async () => {
        if (!user) return;

        setLoading(true);
        setError(null);

        try {
            const { data, error } = await supabase.functions.invoke(
                "evolution-instance",
                {
                    body: {
                        user_id: user.id,
                        action: "create_instance",
                    },
                }
            );

            if (error) throw error;

            console.log("Create instance response:", data);

            if (data.success) {
                // Se já está conectado, atualizar status diretamente
                if (data.connected) {
                    setConnectionStatus("connected");
                    setQrCode(null);
                    toast({
                        title: "WhatsApp já conectado!",
                        description:
                            "Sua instância já está ativa e funcionando.",
                    });
                } else {
                    setConnectionStatus("connecting");

                    if (data.qrcode) {
                        setQrCode(data.qrcode);
                        toast({
                            title: "Instância criada!",
                            description:
                                "Escaneie o QR Code com seu WhatsApp para conectar.",
                        });
                    } else {
                        // Se não tiver QR code, tentar buscar em alguns segundos
                        toast({
                            title: "Instância criada!",
                            description: "Gerando QR Code... Aguarde.",
                        });

                        // Tentar buscar QR code após um delay
                        setTimeout(() => {
                            if (connectionStatus === "connecting" && !qrCode) {
                                refreshQRCode();
                            }
                        }, 3000);
                    }
                }
            } else {
                throw new Error(data.error || "Erro ao criar instância");
            }
        } catch (err) {
            const error = err as Error;
            console.error("Error creating instance:", error);
            setError(error.message || "Erro ao criar instância");
            toast({
                title: "Erro ao criar instância",
                description:
                    error.message ||
                    "Não foi possível criar a instância do WhatsApp.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const refreshQRCode = async () => {
        if (!user) return;

        setLoading(true);
        setError(null);

        try {
            console.log("Refreshing QR Code...");
            const { data, error } = await supabase.functions.invoke(
                "evolution-instance",
                {
                    body: {
                        user_id: user.id,
                        action: "get_qrcode",
                    },
                }
            );

            if (error) throw error;

            console.log("QR refresh response:", data);

            if (data.success && data.qrcode) {
                setQrCode(data.qrcode);
                toast({
                    title: "QR Code carregado!",
                    description: "Escaneie o QR Code com seu WhatsApp.",
                });
            } else {
                throw new Error(
                    data.error ||
                        "QR Code não disponível. Tente novamente em alguns segundos."
                );
            }
        } catch (err) {
            const error = err as Error;
            console.error("Error refreshing QR code:", error);
            setError(error.message || "Erro ao carregar QR Code");
            toast({
                title: "Erro ao carregar QR Code",
                description:
                    error.message || "Não foi possível carregar o QR Code.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const disconnect = async () => {
        if (!user) return;

        setLoading(true);
        setError(null);

        setConnectionStatus("disconnected");
        setQrCode(null);
        setProfileInfo(null);

        try {
            const { error } = await supabase.functions.invoke(
                "evolution-instance",
                {
                    body: {
                        user_id: user.id,
                        action: "logout_instance",
                    },
                }
            );

            if (error) throw error;

            toast({
                title: "Desconectado!",
                description:
                    "WhatsApp foi desconectado. Seus contatos e mensagens permanecem salvos.",
            });
        } catch (err) {
            const error = err as Error;
            console.error("Error disconnecting:", error);
            setError(error.message || "Erro ao desconectar");
            toast({
                title: "Erro ao desconectar",
                description:
                    error.message || "Não foi possível desconectar o WhatsApp.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
            setShowDisconnectDialog(false);
        }
    };

    // Polling removido: conexão será informada via realtime/webhook

    const getStatusBadge = () => {
        switch (connectionStatus) {
            case "connected":
                return (
                    <Badge
                        variant="default"
                        className="bg-success text-success-foreground"
                    >
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Conectado
                    </Badge>
                );
            case "connecting":
                return (
                    <Badge variant="secondary">
                        <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                        Conectando...
                    </Badge>
                );
            default:
                return (
                    <Badge variant="destructive">
                        <AlertCircle className="w-3 h-3 mr-1" />
                        Desconectado
                    </Badge>
                );
        }
    };

    const formatPhoneNumber = (number: string) => {
        if (!number) return "";

        // Formatar número brasileiro
        if (number.startsWith("55") && number.length === 13) {
            const re = /^55(\d{2})(\d{5})(\d{4})$/;
            const m = re.exec(number);
            if (m) {
                return `+55 (${m[1]}) ${m[2]}-${m[3]}`;
            }
        }

        return `+${number}`;
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="text-lg mb-1">
                            Conexão WhatsApp
                        </CardTitle>
                        <CardDescription>
                            Conecte seu WhatsApp para receber e enviar mensagens
                        </CardDescription>
                    </div>
                    {getStatusBadge()}
                </div>
            </CardHeader>

            <CardContent className="space-y-6">
                {error && (
                    <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                {connectionStatus === "disconnected" && (
                    <div className="text-center space-y-4">
                        <div className="p-8 bg-muted/30 rounded-lg">
                            <WifiOff className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                            <p className="text-muted-foreground mb-4">
                                Seu WhatsApp não está conectado. <br />
                                Clique no botão abaixo para iniciar a conexão.
                            </p>
                            <Button
                                onClick={createInstance}
                                disabled={loading}
                                size="lg"
                                className="w-full max-w-xs"
                            >
                                {loading ? (
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                ) : (
                                    <QrCode className="w-4 h-4 mr-2" />
                                )}
                                Conectar WhatsApp
                            </Button>
                        </div>
                    </div>
                )}

                {connectionStatus === "connecting" && (
                    <div className="text-center space-y-4">
                        {qrCode ? (
                            <>
                                <div className="space-y-2">
                                    <h3 className="text-lg font-semibold">
                                        Escaneie o QR Code
                                    </h3>
                                    <p className="text-sm text-muted-foreground">
                                        Abra o WhatsApp no seu celular, vá em
                                        Configurações &gt; Aparelhos conectados
                                        &gt; Conectar aparelho
                                    </p>
                                </div>

                                <div className="flex justify-center">
                                    <div className="bg-white p-6 rounded-xl shadow-lg border">
                                        <img
                                            src={
                                                qrCode?.startsWith("data:")
                                                    ? qrCode
                                                    : `data:image/png;base64,${qrCode}`
                                            }
                                            alt="QR Code WhatsApp"
                                            className="w-64 h-64"
                                        />
                                    </div>
                                </div>

                                <div className="flex gap-2 justify-center">
                                    <Button
                                        variant="outline"
                                        onClick={refreshQRCode}
                                        disabled={loading}
                                    >
                                        <RefreshCw className="w-4 h-4 mr-2" />
                                        Novo QR Code
                                    </Button>
                                    <Button
                                        variant="destructive"
                                        onClick={() =>
                                            setShowDisconnectDialog(true)
                                        }
                                        disabled={loading}
                                    >
                                        Cancelar
                                    </Button>
                                </div>

                                <p className="text-xs text-muted-foreground">
                                    Aguardando conexão... Isso pode levar alguns
                                    segundos.
                                </p>
                            </>
                        ) : (
                            <>
                                <div className="space-y-2">
                                    <h3 className="text-lg font-semibold">
                                        Gerando QR Code...
                                    </h3>
                                    <p className="text-sm text-muted-foreground">
                                        Aguarde enquanto o QR Code está sendo
                                        gerado
                                    </p>
                                </div>

                                <div className="flex justify-center">
                                    <div className="bg-muted/30 p-6 rounded-xl border border-dashed">
                                        <div className="w-64 h-64 flex items-center justify-center">
                                            <Loader2 className="w-16 h-16 animate-spin text-muted-foreground" />
                                        </div>
                                    </div>
                                </div>

                                <div className="flex gap-2 justify-center">
                                    <Button
                                        variant="outline"
                                        onClick={refreshQRCode}
                                        disabled={loading}
                                    >
                                        <RefreshCw className="w-4 h-4 mr-2" />
                                        Tentar Novamente
                                    </Button>
                                    <Button
                                        variant="destructive"
                                        onClick={() =>
                                            setShowDisconnectDialog(true)
                                        }
                                        disabled={loading}
                                    >
                                        Cancelar
                                    </Button>
                                </div>

                                <p className="text-xs text-muted-foreground">
                                    O QR Code será exibido quando estiver pronto
                                </p>
                            </>
                        )}
                    </div>
                )}

                {connectionStatus === "connected" && profileInfo && (
                    <div className="space-y-4">
                        <div className="text-center space-y-3">
                            <div className="inline-flex items-center justify-center w-20 h-20 bg-success/10 rounded-full">
                                <CheckCircle className="w-10 h-10 text-success" />
                            </div>
                            <h3 className="text-xl font-semibold text-success">
                                WhatsApp Conectado!
                            </h3>
                            <p className="text-sm text-muted-foreground">
                                Sua conta está pronta para enviar e receber
                                mensagens
                            </p>
                        </div>

                        <div className="bg-muted/30 p-6 rounded-lg space-y-3">
                            <h4 className="font-semibold flex items-center gap-2">
                                <Wifi className="w-4 h-4 text-success" />
                                Informações da Conexão
                            </h4>

                            <div className="space-y-2 text-sm">
                                {profileInfo.profile_name && (
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">
                                            Nome:
                                        </span>
                                        <span className="font-medium">
                                            {profileInfo.profile_name}
                                        </span>
                                    </div>
                                )}
                                {profileInfo.phone_number && (
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">
                                            Número:
                                        </span>
                                        <span className="font-medium">
                                            {formatPhoneNumber(
                                                profileInfo.phone_number
                                            )}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="flex justify-center">
                            <Button
                                variant="destructive"
                                onClick={() => setShowDisconnectDialog(true)}
                                disabled={loading}
                                className="w-full max-w-xs"
                            >
                                {loading ? (
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                ) : (
                                    <WifiOff className="w-4 h-4 mr-2" />
                                )}
                                Desconectar
                            </Button>
                        </div>
                    </div>
                )}
            </CardContent>

            <AlertDialog
                open={showDisconnectDialog}
                onOpenChange={setShowDisconnectDialog}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Desconectar WhatsApp
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta ação irá encerrar a conexão do seu WhatsApp com
                            o sistema, fazendo logout da instância atual.
                            <br />
                            <br />
                            <strong>O que será desconectado:</strong>
                            <br />
                            • Sessão ativa do WhatsApp
                            <br />
                            • Capacidade de enviar e receber mensagens
                            <br />
                            <br />
                            <strong>O que permanecerá salvo:</strong>
                            <br />
                            • Todos os seus contatos
                            <br />
                            • Histórico completo de mensagens
                            <br />
                            • Configurações do sistema
                            <br />
                            <br />
                            Você pode reconectar a qualquer momento escaneando
                            um novo QR Code.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={disconnect}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            Sim, desconectar
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </Card>
    );
};
