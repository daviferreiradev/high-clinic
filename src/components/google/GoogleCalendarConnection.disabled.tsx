/* 
   GOOGLE CALENDAR INTEGRATION - TEMPORARILY DISABLED
   
   This file contains the complete Google Calendar integration code.
   It has been temporarily disabled to focus on internal calendar functionality.
   
   To re-enable:
   1. Rename this file to GoogleCalendarConnection.tsx
   2. Delete the placeholder GoogleCalendarConnection.tsx
   3. Update environment variables for Google OAuth and n8n webhooks
   4. Test the integration
*/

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
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Separator } from "@/components/ui/separator";
import {
    CheckCircle2,
    AlertTriangle,
    Calendar,
    Clock,
    Link,
    Unlink,
    Loader2,
    RefreshCw,
} from "lucide-react";

interface GoogleCredential {
    id: string;
    user_id: string;
    access_token: string;
    refresh_token: string | null;
    expires_at: string;
    scope: string;
    token_type: string;
    created_at: string;
    updated_at: string;
}

interface GoogleCalendarConnectionProps {
    onConnectionChange?: (connected: boolean) => void;
}

export const GoogleCalendarConnection = ({
    onConnectionChange,
}: GoogleCalendarConnectionProps) => {
    const { user } = useAuth();
    const { toast } = useToast();
    const [isConnected, setIsConnected] = useState(false);
    const [credential, setCredential] = useState<GoogleCredential | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isChecking, setIsChecking] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [showDisconnectDialog, setShowDisconnectDialog] = useState(false);

    // Check if Google Calendar is connected
    const checkConnection = useCallback(async () => {
        if (!user?.id) return;

        setIsChecking(true);
        setError(null);

        try {
            const { data, error } = await supabase
                .from("google_credentials")
                .select("*")
                .eq("user_id", user.id)
                .maybeSingle();

            if (error && error.code !== "PGRST116") {
                throw error;
            }

            const connected = !!data;
            setIsConnected(connected);
            setCredential(data);
            onConnectionChange?.(connected);

            if (connected && data) {
                // Check if token is expired
                const expiresAt = new Date(data.expires_at);
                const now = new Date();

                if (expiresAt <= now) {
                    setError(
                        "Token expirado. Reconecte sua conta para continuar usando o Google Calendar."
                    );
                }
            }
        } catch (error) {
            console.error("Error checking Google Calendar connection:", error);
            setError("Erro ao verificar conexão com Google Calendar");
        } finally {
            setIsChecking(false);
        }
    }, [user?.id, onConnectionChange]);

    useEffect(() => {
        checkConnection();
    }, [checkConnection]);

    const handleConnect = async () => {
        if (!user?.id) {
            toast({
                title: "Erro",
                description: "Usuário não autenticado",
                variant: "destructive",
            });
            return;
        }

        const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
        const redirectUri = import.meta.env.VITE_GOOGLE_REDIRECT_URI;

        if (!clientId || !redirectUri) {
            toast({
                title: "Configuração incompleta",
                description: "Credenciais do Google não configuradas",
                variant: "destructive",
            });
            return;
        }

        setIsLoading(true);
        setError(null);

        try {
            // Build OAuth URL
            const scope = "https://www.googleapis.com/auth/calendar";
            const authUrl = new URL(
                "https://accounts.google.com/o/oauth2/v2/auth"
            );

            authUrl.searchParams.append("client_id", clientId);
            authUrl.searchParams.append("redirect_uri", redirectUri);
            authUrl.searchParams.append("response_type", "code");
            authUrl.searchParams.append("scope", scope);
            authUrl.searchParams.append("access_type", "offline");
            authUrl.searchParams.append("prompt", "consent");
            authUrl.searchParams.append("state", user.id);

            // Open OAuth popup
            const popup = window.open(
                authUrl.toString(),
                "google-oauth",
                "width=500,height=600,scrollbars=yes,resizable=yes"
            );

            if (!popup) {
                throw new Error(
                    "Popup bloqueado. Permita popups para este site."
                );
            }

            // Listen for messages from the popup
            const handleMessage = (event: MessageEvent) => {
                if (event.origin !== window.location.origin) return;

                if (event.data.type === "GOOGLE_AUTH_SUCCESS") {
                    toast({
                        title: "Sucesso!",
                        description: "Google Calendar conectado com sucesso",
                    });
                    checkConnection();
                    popup.close();
                    window.removeEventListener("message", handleMessage);
                } else if (event.data.type === "GOOGLE_AUTH_ERROR") {
                    toast({
                        title: "Erro na autenticação",
                        description:
                            event.data.message ||
                            "Erro ao conectar com Google Calendar",
                        variant: "destructive",
                    });
                    popup.close();
                    window.removeEventListener("message", handleMessage);
                }
            };

            window.addEventListener("message", handleMessage);

            // Check if popup was closed manually
            const checkClosed = setInterval(() => {
                if (popup.closed) {
                    clearInterval(checkClosed);
                    window.removeEventListener("message", handleMessage);
                    setIsLoading(false);
                }
            }, 1000);
        } catch (error) {
            console.error("Error connecting Google Calendar:", error);
            toast({
                title: "Erro",
                description:
                    error instanceof Error
                        ? error.message
                        : "Erro ao conectar com Google Calendar",
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleDisconnect = async () => {
        if (!user?.id || !credential) return;

        setIsLoading(true);
        setError(null);

        try {
            // Revoke the token with Google
            if (credential.access_token) {
                await fetch(
                    `https://oauth2.googleapis.com/revoke?token=${credential.access_token}`,
                    {
                        method: "POST",
                    }
                );
            }

            // Delete from our database
            const { error } = await supabase
                .from("google_credentials")
                .delete()
                .eq("user_id", user.id);

            if (error) throw error;

            setIsConnected(false);
            setCredential(null);
            onConnectionChange?.(false);

            toast({
                title: "Desconectado",
                description: "Google Calendar desconectado com sucesso",
            });
        } catch (error) {
            console.error("Error disconnecting Google Calendar:", error);
            toast({
                title: "Erro",
                description: "Erro ao desconectar Google Calendar",
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
            setShowDisconnectDialog(false);
        }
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

    if (isChecking) {
        return (
            <Card>
                <CardContent className="flex items-center justify-center p-8">
                    <div className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Verificando conexão...</span>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Calendar className="h-5 w-5" />
                        <CardTitle>Google Calendar</CardTitle>
                    </div>
                    <Badge variant={isConnected ? "default" : "secondary"}>
                        {isConnected ? (
                            <div className="flex items-center gap-1">
                                <CheckCircle2 className="h-3 w-3" />
                                Conectado
                            </div>
                        ) : (
                            <div className="flex items-center gap-1">
                                <AlertTriangle className="h-3 w-3" />
                                Desconectado
                            </div>
                        )}
                    </Badge>
                </div>
                <CardDescription>
                    {isConnected
                        ? "Sua conta Google está conectada. Os eventos serão sincronizados automaticamente."
                        : "Conecte sua conta Google para criar eventos automaticamente no calendário."}
                </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
                {error && (
                    <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                {!isConnected ? (
                    <div className="space-y-4">
                        <div className="text-sm text-muted-foreground space-y-2">
                            <p>
                                <strong>Benefícios da conexão:</strong>
                            </p>
                            <ul className="list-disc list-inside space-y-1 ml-2">
                                <li>
                                    Criação automática de eventos no Google
                                    Calendar
                                </li>
                                <li>
                                    Sincronização em tempo real dos agendamentos
                                </li>
                                <li>Notificações automáticas do Google</li>
                                <li>
                                    Acesso aos eventos em qualquer dispositivo
                                </li>
                            </ul>
                        </div>

                        <Button
                            onClick={handleConnect}
                            disabled={isLoading}
                            className="w-full"
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                    Conectando...
                                </>
                            ) : (
                                <>
                                    <Link className="h-4 w-4 mr-2" />
                                    Conectar Google Calendar
                                </>
                            )}
                        </Button>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg border border-green-200">
                            <CheckCircle2 className="h-5 w-5 text-green-600" />
                            <div>
                                <div className="font-medium text-green-900">
                                    Google Calendar Conectado!
                                </div>
                                <div className="text-sm text-green-700">
                                    Os eventos serão criados automaticamente no
                                    seu calendário.
                                </div>
                            </div>
                        </div>

                        <Separator />

                        <div className="space-y-3">
                            <div className="text-sm font-medium">
                                Status da Conexão:
                            </div>
                            <div className="grid grid-cols-1 gap-2 text-sm">
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">
                                        Status do Token:
                                    </span>
                                    <Badge variant="outline">
                                        {credential &&
                                        new Date(credential.expires_at) >
                                            new Date()
                                            ? "Válido"
                                            : "Expirado"}
                                    </Badge>
                                </div>
                                {credential && (
                                    <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground">
                                            Expira em:
                                        </span>
                                        <span className="text-xs">
                                            {formatDate(credential.expires_at)}
                                        </span>
                                    </div>
                                )}
                                {credential && (
                                    <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground">
                                            Conectado em:
                                        </span>
                                        <span className="text-xs">
                                            {formatDate(credential.created_at)}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>

                        <Separator />

                        <div className="flex gap-2">
                            <Button
                                onClick={checkConnection}
                                variant="outline"
                                size="sm"
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <RefreshCw className="h-4 w-4" />
                                )}
                            </Button>

                            <AlertDialog
                                open={showDisconnectDialog}
                                onOpenChange={setShowDisconnectDialog}
                            >
                                <AlertDialogTrigger asChild>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={isLoading}
                                        className="flex-1"
                                    >
                                        <Unlink className="h-4 w-4 mr-2" />
                                        Desconectar
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>
                                            Desconectar Google Calendar?
                                        </AlertDialogTitle>
                                        <AlertDialogDescription>
                                            Isso irá remover a conexão com sua
                                            conta Google e parar a sincronização
                                            automática de eventos. Você pode
                                            reconectar a qualquer momento.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>
                                            Cancelar
                                        </AlertDialogCancel>
                                        <AlertDialogAction
                                            onClick={handleDisconnect}
                                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                        >
                                            Desconectar
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
};
