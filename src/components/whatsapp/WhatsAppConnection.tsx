import { useState, useEffect, useRef } from "react";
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
    QrCode,
    Smartphone,
    CheckCircle,
    AlertCircle,
    Loader2,
    RefreshCw,
    Wifi,
    WifiOff,
    Power,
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
    const [profileInfo, setProfileInfo] = useState<any>(null);
    const [instanceName, setInstanceName] = useState<string>("");
    const [error, setError] = useState<string | null>(null);

    const statusCheckInterval = useRef<NodeJS.Timeout | null>(null);
    const maxStatusChecks = useRef(0);

    useEffect(() => {
        if (user) {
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
                        console.log("WhatsApp status update:", payload.new);
                        if (payload.new) {
                            updateConnectionStatus(payload.new);
                        }
                    }
                )
                .subscribe();

            return () => {
                if (statusCheckInterval.current) {
                    clearInterval(statusCheckInterval.current);
                }
                supabase.removeChannel(subscription);
            };
        }
    }, [user]);

    const checkConnectionStatus = async () => {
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
                updateConnectionStatus(data);

                // Iniciar polling apenas se estiver conectando, tiver QR code E não estiver conectado
                if (
                    data.connection_status === "connecting" &&
                    data.qr_code_base64 &&
                    !data.is_connected
                ) {
                    startStatusPolling();
                } else if (
                    data.is_connected ||
                    data.connection_status === "disconnected"
                ) {
                    // Parar polling se conectado ou desconectado
                    stopStatusPolling();
                }
            } else {
                // Se não há dados, garantir que está em estado disconnected
                setConnectionStatus("disconnected");
                setQrCode(null);
                setProfileInfo(null);
                stopStatusPolling();
            }
        } catch (error) {
            console.error("Error checking connection status:", error);
            setError("Erro ao verificar status da conexão");
        }
    };

    const updateConnectionStatus = (data: any) => {
        setConnectionStatus(
            data.is_connected
                ? "connected"
                : data.connection_status || "disconnected"
        );
        setQrCode(data.qr_code_base64);
        setInstanceName(data.evolution_instance_name || "");

        if (data.is_connected) {
            setProfileInfo({
                phone_number: data.phone_number,
                profile_name: data.profile_name,
                profile_picture_url: data.profile_picture_url,
            });
            stopStatusPolling();
        } else {
            setProfileInfo(null);
        }

        onConnectionChange?.(data.is_connected);
    };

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

            if (data.success) {
                setConnectionStatus("connecting");
                setQrCode(data.qrcode);

                toast({
                    title: "Instância criada!",
                    description:
                        "Escaneie o QR Code com seu WhatsApp para conectar.",
                });

                // Iniciar polling para verificar status
                startStatusPolling();
            } else {
                throw new Error(data.error || "Erro ao criar instância");
            }
        } catch (error: any) {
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

            if (data.success) {
                setQrCode(data.qrcode);

                toast({
                    title: "QR Code atualizado!",
                    description: "Escaneie o novo QR Code com seu WhatsApp.",
                });

                // Reiniciar polling
                startStatusPolling();
            } else {
                throw new Error(data.error || "Erro ao atualizar QR Code");
            }
        } catch (error: any) {
            console.error("Error refreshing QR code:", error);
            setError(error.message || "Erro ao atualizar QR Code");
            toast({
                title: "Erro ao atualizar QR Code",
                description:
                    error.message || "Não foi possível atualizar o QR Code.",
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

        // Limpar imediatamente o estado local para evitar loops
        stopStatusPolling();
        setConnectionStatus("disconnected");
        setQrCode(null);
        setProfileInfo(null);

        try {
            const { data, error } = await supabase.functions.invoke(
                "evolution-instance",
                {
                    body: {
                        user_id: user.id,
                        action: "delete_instance",
                    },
                }
            );

            if (error) throw error;

            toast({
                title: "Desconectado!",
                description: "WhatsApp foi desconectado com sucesso.",
            });
        } catch (error: any) {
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
        }
    };

    const restartInstance = async () => {
        if (!user) return;

        setLoading(true);
        setError(null);

        try {
            const { data, error } = await supabase.functions.invoke(
                "evolution-instance",
                {
                    body: {
                        user_id: user.id,
                        action: "restart_instance",
                    },
                }
            );

            if (error) throw error;

            toast({
                title: "Instância reiniciada!",
                description:
                    "A instância está sendo reiniciada. Aguarde alguns segundos.",
            });

            // Verificar status após reiniciar
            setTimeout(() => {
                checkConnectionStatus();
            }, 3000);
        } catch (error: any) {
            console.error("Error restarting instance:", error);
            setError(error.message || "Erro ao reiniciar instância");
            toast({
                title: "Erro ao reiniciar",
                description:
                    error.message || "Não foi possível reiniciar a instância.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const startStatusPolling = () => {
        // Parar polling anterior se existir
        stopStatusPolling();
        maxStatusChecks.current = 0;

        console.log("Starting status polling...");

        statusCheckInterval.current = setInterval(async () => {
            if (!user) {
                console.log("No user, stopping polling");
                stopStatusPolling();
                return;
            }

            maxStatusChecks.current++;

            // Parar após 60 tentativas (3 minutos) para evitar polling infinito
            if (maxStatusChecks.current > 60) {
                console.log("Max status checks reached, stopping polling");
                stopStatusPolling();
                setError("Tempo limite excedido. Tente gerar um novo QR Code.");
                setConnectionStatus("disconnected");
                return;
            }

            try {
                const { data, error } = await supabase.functions.invoke(
                    "evolution-instance",
                    {
                        body: {
                            user_id: user.id,
                            action: "get_status",
                        },
                    }
                );

                if (error) {
                    console.error("Error in status polling:", error);
                    return;
                }

                console.log("Status polling result:", data);

                if (data.isConnected) {
                    console.log("Connection established, stopping polling");
                    stopStatusPolling();
                    await checkConnectionStatus(); // Atualizar todas as informações
                    toast({
                        title: "Conectado!",
                        description: "WhatsApp conectado com sucesso!",
                    });
                }
            } catch (error) {
                console.error("Error polling status:", error);
                // Se houver muitos erros seguidos, parar o polling
                if (maxStatusChecks.current > 10) {
                    stopStatusPolling();
                    setError("Erro ao verificar status da conexão.");
                }
            }
        }, 3000); // Verificar a cada 3 segundos
    };

    const stopStatusPolling = () => {
        if (statusCheckInterval.current) {
            clearInterval(statusCheckInterval.current);
            statusCheckInterval.current = null;
        }
        maxStatusChecks.current = 0;
    };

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
            const match = number.match(/^55(\d{2})(\d{5})(\d{4})$/);
            if (match) {
                return `+55 (${match[1]}) ${match[2]}-${match[3]}`;
            }
        }

        return `+${number}`;
    };

    return (
        <Card className="shadow-lg">
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="flex items-center gap-2">
                            <Smartphone className="w-5 h-5" />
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
                                Seu WhatsApp não está conectado. <br />Clique no botão
                                abaixo para iniciar a conexão.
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

                {connectionStatus === "connecting" && qrCode && (
                    <div className="text-center space-y-4">
                        <div className="space-y-2">
                            <h3 className="text-lg font-semibold">
                                Escaneie o QR Code
                            </h3>
                            <p className="text-sm text-muted-foreground">
                                Abra o WhatsApp no seu celular, vá em
                                Configurações &gt; Aparelhos conectados &gt;
                                Conectar aparelho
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
                                onClick={disconnect}
                                disabled={loading}
                            >
                                Cancelar
                            </Button>
                        </div>

                        <p className="text-xs text-muted-foreground">
                            Aguardando conexão... Isso pode levar alguns
                            segundos.
                        </p>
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
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">
                                        Instância:
                                    </span>
                                    <span className="font-mono text-xs">
                                        {instanceName}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                onClick={restartInstance}
                                disabled={loading}
                                className="flex-1"
                            >
                                {loading ? (
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                ) : (
                                    <Power className="w-4 h-4 mr-2" />
                                )}
                                Reiniciar
                            </Button>
                            <Button
                                variant="destructive"
                                onClick={disconnect}
                                disabled={loading}
                                className="flex-1"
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
        </Card>
    );
};
