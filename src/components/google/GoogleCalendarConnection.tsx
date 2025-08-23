import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import { useToast } from "@/hooks/use-toast";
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
    CheckCircle,
    AlertCircle,
    Calendar,
    Unlink,
    Loader2,
} from "lucide-react";

interface GoogleCredentials {
    id: string;
    google_email: string;
    expires_at: string;
    created_at: string;
}

interface GoogleCalendarConnectionProps {
    onConnectionChange?: (isConnected: boolean) => void;
}

export const GoogleCalendarConnection = ({
    onConnectionChange,
}: GoogleCalendarConnectionProps) => {
    const { user } = useAuth();
    const { toast } = useToast();

    const [loading, setLoading] = useState(false);
    const [credentials, setCredentials] = useState<GoogleCredentials | null>(
        null
    );
    const [showDisconnectDialog, setShowDisconnectDialog] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Google OAuth configuration
    const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    const N8N_WEBHOOK_URL = import.meta.env.VITE_N8N_WEBHOOK_GOOGLE_AUTH;
    const GOOGLE_SCOPES = [
        "https://www.googleapis.com/auth/calendar.events",
        "https://www.googleapis.com/auth/calendar.readonly",
        "https://www.googleapis.com/auth/userinfo.email",
    ].join(" ");

    const checkConnection = useCallback(async () => {
        if (!user) return;

        try {
            setLoading(true);
            const { data, error } = await supabase
                .from("google_credentials")
                .select("id, google_email, expires_at, created_at")
                .eq("user_id", user.id)
                .maybeSingle();

            if (error && error.code !== "PGRST116") {
                throw error;
            }

            if (data) {
                // Check if token is expired
                const expiresAt = new Date(data.expires_at);
                const now = new Date();

                if (expiresAt > now) {
                    setCredentials(data);
                    onConnectionChange?.(true);
                } else {
                    // Token expired, remove from state but don't delete from DB
                    // (refresh will be handled by n8n workflow)
                    setCredentials(null);
                    onConnectionChange?.(false);
                    setError("Token expirado. Reconecte sua conta Google.");
                }
            } else {
                setCredentials(null);
                onConnectionChange?.(false);
            }

            setError(null);
        } catch (error) {
            console.error("Error checking Google Calendar connection:", error);
            setError("Erro ao verificar conexão com Google Calendar");
            setCredentials(null);
            onConnectionChange?.(false);
        } finally {
            setLoading(false);
        }
    }, [user, onConnectionChange]);

    useEffect(() => {
        checkConnection();
    }, [checkConnection]);

    const handleConnect = () => {
        if (!GOOGLE_CLIENT_ID || !N8N_WEBHOOK_URL) {
            setError(
                "Configuração do Google OAuth incompleta. Verifique as variáveis de ambiente."
            );
            return;
        }

        if (!user) {
            setError("Usuário não autenticado");
            return;
        }

        // Build Google OAuth URL
        const params = new URLSearchParams({
            client_id: GOOGLE_CLIENT_ID,
            redirect_uri: N8N_WEBHOOK_URL,
            response_type: "code",
            scope: GOOGLE_SCOPES,
            access_type: "offline",
            prompt: "consent",
            state: user.id, // Pass user ID to identify the tenant in n8n
        });

        const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;

        // Open in new tab
        window.open(authUrl, "_blank", "width=500,height=600");

        // Start polling for connection
        pollForConnection();
    };

    const pollForConnection = () => {
        const interval = setInterval(async () => {
            await checkConnection();
            if (credentials) {
                clearInterval(interval);
                toast({
                    title: "Google Calendar Conectado!",
                    description:
                        "Agora você pode criar eventos automaticamente.",
                });
            }
        }, 3000);

        // Stop polling after 5 minutes
        setTimeout(() => {
            clearInterval(interval);
        }, 300000);
    };

    const handleDisconnect = async () => {
        if (!user || !credentials) return;

        try {
            setLoading(true);

            const { error } = await supabase
                .from("google_credentials")
                .delete()
                .eq("user_id", user.id);

            if (error) throw error;

            setCredentials(null);
            onConnectionChange?.(false);
            setShowDisconnectDialog(false);

            toast({
                title: "Google Calendar Desconectado",
                description: "Sua conta foi desconectada com sucesso.",
            });
        } catch (error) {
            console.error("Error disconnecting Google Calendar:", error);
            toast({
                title: "Erro ao desconectar",
                description: "Não foi possível desconectar sua conta Google.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const getStatusBadge = () => {
        if (loading) {
            return (
                <Badge variant="secondary" className="flex items-center gap-1">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Verificando...
                </Badge>
            );
        }

        if (credentials) {
            return (
                <Badge
                    variant="default"
                    className="bg-success hover:bg-success/90"
                >
                    <CheckCircle className="w-3 h-3 mr-1" />
                    Conectado
                </Badge>
            );
        }

        return (
            <Badge variant="outline" className="text-muted-foreground">
                <Calendar className="w-3 h-3 mr-1" />
                Desconectado
            </Badge>
        );
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString("pt-BR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    return (
        <>
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="text-lg mb-1">
                                Google Calendar
                            </CardTitle>
                            <CardDescription>
                                Conecte sua conta Google para criar eventos
                                automaticamente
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

                    {!credentials ? (
                        <div className="space-y-4">
                            <div className="text-center space-y-3">
                                <Calendar className="w-12 h-12 mx-auto text-muted-foreground" />
                                <div>
                                    <h4 className="font-medium">
                                        Conectar Google Calendar
                                    </h4>
                                    <p className="text-sm text-muted-foreground">
                                        Permita que o sistema crie eventos
                                        automaticamente quando novos negócios
                                        forem agendados.
                                    </p>
                                </div>
                            </div>

                            <div className="bg-muted/30 p-4 rounded-lg">
                                <h5 className="font-medium mb-2">
                                    Funcionalidades:
                                </h5>
                                <ul className="text-sm text-muted-foreground space-y-1">
                                    <li>
                                        • Criação automática de eventos no seu
                                        calendário
                                    </li>
                                    <li>
                                        • Sincronização com horários de negócios
                                    </li>
                                    <li>
                                        • Notificações automáticas para você e
                                        clientes
                                    </li>
                                </ul>
                            </div>

                            <Button
                                onClick={handleConnect}
                                disabled={loading}
                                className="w-full"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                        Conectando...
                                    </>
                                ) : (
                                    <>
                                        <Calendar className="w-4 h-4 mr-2" />
                                        Conectar com Google Calendar
                                    </>
                                )}
                            </Button>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <div className="text-center space-y-3">
                                <div className="inline-flex items-center justify-center w-20 h-20 bg-success/10 rounded-full">
                                    <CheckCircle className="w-10 h-10 text-success" />
                                </div>
                                <h3 className="text-xl font-semibold text-success">
                                    Google Calendar Conectado!
                                </h3>
                                <p className="text-sm text-muted-foreground">
                                    Sua conta está conectada e pronta para criar
                                    eventos automaticamente
                                </p>
                            </div>

                            <div className="bg-muted/30 p-6 rounded-lg space-y-3">
                                <h4 className="font-semibold flex items-center gap-2">
                                    <Calendar className="w-4 h-4 text-success" />
                                    Informações da Conexão
                                </h4>

                                <div className="space-y-2 text-sm">
                                    {credentials.google_email && (
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">
                                                Conta:
                                            </span>
                                            <span className="font-medium">
                                                {credentials.google_email}
                                            </span>
                                        </div>
                                    )}
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">
                                            Conectado em:
                                        </span>
                                        <span className="font-medium">
                                            {formatDate(credentials.created_at)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">
                                            Expira em:
                                        </span>
                                        <span className="font-medium">
                                            {formatDate(credentials.expires_at)}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-center">
                                <Button
                                    variant="destructive"
                                    onClick={() =>
                                        setShowDisconnectDialog(true)
                                    }
                                    disabled={loading}
                                    className="w-full max-w-xs"
                                >
                                    {loading ? (
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    ) : (
                                        <Unlink className="w-4 h-4 mr-2" />
                                    )}
                                    Desconectar
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            <AlertDialog
                open={showDisconnectDialog}
                onOpenChange={setShowDisconnectDialog}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Desconectar Google Calendar
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta ação irá desconectar sua conta Google e remover
                            todos os tokens salvos. Você não poderá mais criar
                            eventos automaticamente até reconectar sua conta.
                            <br />
                            <br />
                            Esta ação não pode ser desfeita.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDisconnect}
                            className="bg-destructive hover:bg-destructive/90"
                        >
                            Desconectar
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
};
