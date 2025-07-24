import { useState, useEffect } from "react";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    MessageSquare,
    Send,
    Phone,
    User,
    Clock,
    CheckCircle,
    AlertCircle,
    Loader2,
    ArrowLeft,
    Home,
    Settings,
    Smartphone,
    ExternalLink,
    TestTube,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import { Link } from "react-router-dom";

interface Message {
    id: string;
    content: string;
    timestamp: string;
    is_from_contact: boolean;
    contact_id: string;
    message_type: string;
    contact: {
        name: string;
        whatsapp_number: string;
    };
}

interface Contact {
    id: string;
    name: string;
    whatsapp_number: string;
    created_at: string;
}

interface PublicCredentials {
    facebook_app_id: string;
    webhook_url: string;
}

export default function WhatsAppTest() {
    const { user } = useAuth();
    const { toast } = useToast();

    const [messages, setMessages] = useState<Message[]>([]);
    const [contacts, setContacts] = useState<Contact[]>([]);
    const [selectedContact, setSelectedContact] = useState<Contact | null>(
        null
    );
    const [loading, setLoading] = useState(false);
    const [sendingMessage, setSendingMessage] = useState(false);
    const [newMessage, setNewMessage] = useState("");
    const [whatsappSettings, setWhatsappSettings] = useState<any>(null);
    const [showConfig, setShowConfig] = useState(false);
    const [configLoading, setConfigLoading] = useState(false);
    const [publicCredentials, setPublicCredentials] =
        useState<PublicCredentials | null>(null);
    const [formData, setFormData] = useState({
        access_token: "",
        phone_number_id: "",
        business_account_id: "",
        app_id: "",
        webhook_url: "",
    });
    const [selectedTemplate, setSelectedTemplate] = useState<string>("");
    const [templateParameters, setTemplateParameters] = useState<string[]>([]);

    useEffect(() => {
        // Fetch public credentials
        fetchPublicCredentials();

        if (user) {
            fetchWhatsAppSettings();
            fetchContacts();
            fetchMessages();

            // Set up real-time subscription for new messages
            const messagesChannel = supabase
                .channel("messages-changes")
                .on(
                    "postgres_changes",
                    { event: "INSERT", schema: "public", table: "messages" },
                    (payload) => {
                        console.log("New message received:", payload.new);
                        fetchMessages();
                    }
                )
                .subscribe();

            const contactsChannel = supabase
                .channel("contacts-changes")
                .on(
                    "postgres_changes",
                    { event: "INSERT", schema: "public", table: "contacts" },
                    (payload) => {
                        console.log("New contact created:", payload.new);
                        fetchContacts();
                    }
                )
                .subscribe();

            return () => {
                supabase.removeChannel(messagesChannel);
                supabase.removeChannel(contactsChannel);
            };
        }
    }, [user]);

    const fetchPublicCredentials = async () => {
        try {
            const response = await supabase.functions.invoke(
                "get-public-credentials"
            );

            if (response.error) {
                console.error(
                    "Error fetching public credentials:",
                    response.error
                );
                return;
            }

            setPublicCredentials(response.data as PublicCredentials);

            // Update form data with webhook URL from credentials
            if (response.data?.webhook_url) {
                setFormData((prev) => ({
                    ...prev,
                    webhook_url: response.data.webhook_url,
                }));
            }
        } catch (error) {
            console.error("Error fetching public credentials:", error);
        }
    };

    const fetchWhatsAppSettings = async () => {
        if (!user) return;

        try {
            const { data, error } = await supabase
                .from("whatsapp_settings")
                .select("*")
                .eq("user_id", user.id)
                .maybeSingle();

            if (error) {
                console.error("Error fetching WhatsApp settings:", error);
                return;
            }

            setWhatsappSettings(data);
        } catch (error) {
            console.error("Error fetching WhatsApp settings:", error);
        }
    };

    const fetchContacts = async () => {
        if (!user) return;

        try {
            const { data, error } = await supabase
                .from("contacts")
                .select("*")
                .eq("user_id", user.id)
                .order("created_at", { ascending: false });

            if (error) {
                console.error("Error fetching contacts:", error);
                return;
            }

            setContacts(data || []);
        } catch (error) {
            console.error("Error fetching contacts:", error);
        }
    };

    const fetchMessages = async () => {
        if (!user) return;

        setLoading(true);
        try {
            const { data, error } = await supabase
                .from("messages")
                .select(
                    `
          *,
          contact:contacts(name, whatsapp_number)
        `
                )
                .eq("user_id", user.id)
                .order("timestamp", { ascending: false })
                .limit(50);

            if (error) {
                console.error("Error fetching messages:", error);
                return;
            }

            setMessages(data || []);
        } catch (error) {
            console.error("Error fetching messages:", error);
        } finally {
            setLoading(false);
        }
    };

    const sendMessage = async () => {
        if (!selectedContact || !newMessage.trim() || !whatsappSettings) return;

        setSendingMessage(true);
        try {
            const { error } = await supabase.functions.invoke("whatsapp-send", {
                body: {
                    user_id: user?.id,
                    contact_id: selectedContact.id,
                    message: newMessage,
                },
            });

            if (error) throw error;

            setNewMessage("");
            toast({
                title: "Mensagem enviada!",
                description: "Sua mensagem foi enviada com sucesso.",
            });

            // Refresh messages
            fetchMessages();
        } catch (error) {
            console.error("Error sending message:", error);
            toast({
                title: "Erro ao enviar mensagem",
                description:
                    "Falha ao enviar mensagem. Verifique sua configuração.",
                variant: "destructive",
            });
        } finally {
            setSendingMessage(false);
        }
    };

    const sendTemplateMessage = async () => {
        if (!selectedContact || !selectedTemplate || !whatsappSettings) return;

        setSendingMessage(true);
        try {
            const { error } = await supabase.functions.invoke(
                "whatsapp-send-template",
                {
                    body: {
                        user_id: user?.id,
                        contact_id: selectedContact.id,
                        template_name: selectedTemplate,
                        template_language: "pt_BR",
                        parameters: templateParameters,
                    },
                }
            );

            if (error) throw error;

            toast({
                title: "Template enviado!",
                description: "Sua mensagem template foi enviada com sucesso.",
            });

            fetchMessages();
        } catch (error) {
            console.error("Error sending template message:", error);
            toast({
                title: "Erro ao enviar template",
                description:
                    "Falha ao enviar mensagem template. Verifique sua configuração.",
                variant: "destructive",
            });
        } finally {
            setSendingMessage(false);
        }
    };

    const formatTimestamp = (timestamp: string) => {
        return new Date(timestamp).toLocaleString("pt-BR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const getContactMessages = (contactId: string) => {
        return messages.filter((msg) => msg.contact_id === contactId);
    };

    const getConnectionStatus = () => {
        if (!whatsappSettings) return "disconnected";
        return whatsappSettings.is_connected ? "connected" : "disconnected";
    };

    // WhatsApp Configuration Functions
    const handleInputChange = (field: string, value: string) => {
        setFormData((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    const loadFacebookSDK = (): Promise<void> => {
        return new Promise((resolve) => {
            if (window.FB) {
                resolve();
                return;
            }

            const script = document.createElement("script");
            script.src = "https://connect.facebook.net/pt_BR/sdk.js";
            script.async = true;
            script.defer = true;
            script.crossOrigin = "anonymous";
            script.onload = () => resolve();
            document.head.appendChild(script);
        });
    };

    const initiateEmbeddedSignup = async () => {
        if (!publicCredentials?.facebook_app_id) {
            toast({
                title: "Erro na configuração",
                description:
                    "Não foi possível carregar as credenciais necessárias.",
                variant: "destructive",
            });
            return;
        }

        setConfigLoading(true);

        try {
            await loadFacebookSDK();

            window.FB.init({
                appId: publicCredentials.facebook_app_id,
                version: "v20.0",
                xfbml: true,
            });

            console.log(
                "Iniciando processo de WhatsApp Embedded Signup com Coexistence"
            );

            // Usar o Embedded Signup com Coexistence habilitado
            window.FB.login(
                (response) => {
                    console.log("Facebook login response:", response);

                    if (response.status === "connected") {
                        const authResponse = response.authResponse;
                        if (authResponse && authResponse.accessToken) {
                            console.log(
                                "Received access token:",
                                authResponse.accessToken
                            );
                            handleEmbeddedSignupCallback(
                                authResponse.accessToken
                            );
                        } else {
                            console.error(
                                "No access token received in response:",
                                response
                            );
                            toast({
                                title: "Erro na autorização",
                                description:
                                    "Não foi possível obter o token de acesso.",
                                variant: "destructive",
                            });
                        }
                    } else {
                        console.error("Facebook login failed:", response);
                        toast({
                            title: "Erro na conexão",
                            description:
                                "Não foi possível conectar com o Facebook. Tente novamente.",
                            variant: "destructive",
                        });
                    }
                    setConfigLoading(false);
                },
                {
                    // Solicitar permissões específicas para Coexistence
                    scope: "whatsapp_business_management,whatsapp_business_messaging,business_management,pages_manage_metadata,pages_read_engagement",
                    extras: {
                        featureType: "whatsapp_embedded_signup",
                        // Habilitar Coexistence mode
                        setup: {
                            currency: "BRL",
                            business_config: {
                                business: {
                                    name: "High Clinic",
                                },
                            },
                            // Configurações específicas para Coexistence
                            coexistence: {
                                enabled: true,
                                partner_app_id:
                                    publicCredentials.facebook_app_id,
                            },
                        },
                    },
                }
            );
        } catch (error) {
            console.error(
                "Error initiating embedded signup with coexistence:",
                error
            );
            toast({
                title: "Erro na configuração",
                description:
                    "Falha ao iniciar conexão com Coexistence. Tente novamente.",
                variant: "destructive",
            });
            setConfigLoading(false);
        }
    };

    const handleEmbeddedSignupCallback = async (token: string) => {
        if (!user) return;

        setConfigLoading(true);

        try {
            console.log("Salvando token de acesso no banco de dados");

            const { error } = await supabase.from("whatsapp_settings").upsert(
                {
                    user_id: user.id,
                    access_token: token,
                    connection_status: "connected",
                    is_connected: true,
                    last_sync: new Date().toISOString(),
                },
                { onConflict: "user_id" }
            );

            if (error) {
                console.error("Erro ao salvar token:", error);
                console.error(
                    "Detalhes do erro:",
                    JSON.stringify(error, null, 2)
                );
                throw error;
            }

            console.log("Token salvo com sucesso");

            try {
                console.log(
                    "Iniciando configuração do WhatsApp Business com Coexistence"
                );

                // 1. Validar token
                const meResponse = await fetch(
                    "https://graph.facebook.com/v20.0/me",
                    {
                        headers: { Authorization: `Bearer ${token}` },
                    }
                );

                const meData = await meResponse.json();
                console.log("User data:", meData);

                if (meData.error) {
                    throw new Error(
                        `Erro na validação do token: ${meData.error.message}`
                    );
                }

                // 2. Buscar contas com suporte a Coexistence
                const accountResponse = await fetch(
                    "https://graph.facebook.com/v20.0/me/accounts?fields=id,name,access_token,whatsapp_business_accounts{id,name,currency,timezone_offset_minutes,message_template_namespace,phone_numbers{id,display_phone_number,verified_name,code_verification_status,quality_rating,throughput,phone_number,certificate}},whatsapp_business_api_data",
                    {
                        headers: { Authorization: `Bearer ${token}` },
                    }
                );

                const accountData = await accountResponse.json();
                console.log(
                    "Facebook accounts with Coexistence data:",
                    accountData
                );

                if (accountData.error) {
                    throw new Error(
                        `Erro ao obter contas: ${accountData.error.message}`
                    );
                }

                let businessAccountId = "";
                let phoneNumberId = "";
                let pageAccessToken = "";
                let pageId = "";
                let phoneNumberDetails = null;
                let coexistenceData = null;

                if (accountData.data && accountData.data.length > 0) {
                    for (const page of accountData.data) {
                        if (
                            page.whatsapp_business_accounts &&
                            page.whatsapp_business_accounts.data &&
                            page.whatsapp_business_accounts.data.length > 0
                        ) {
                            const wbAccount =
                                page.whatsapp_business_accounts.data[0];
                            businessAccountId = wbAccount.id;
                            pageAccessToken = page.access_token;
                            pageId = page.id;

                            console.log(
                                "Found WhatsApp Business account:",
                                wbAccount.name
                            );
                            console.log(
                                "Business account ID:",
                                businessAccountId
                            );

                            // Verificar se há números de telefone disponíveis
                            if (
                                wbAccount.phone_numbers &&
                                wbAccount.phone_numbers.data &&
                                wbAccount.phone_numbers.data.length > 0
                            ) {
                                const phoneNumber =
                                    wbAccount.phone_numbers.data[0];
                                phoneNumberId = phoneNumber.id;
                                phoneNumberDetails = phoneNumber;

                                console.log(
                                    "Found phone number:",
                                    phoneNumber.display_phone_number
                                );
                                console.log("Phone number ID:", phoneNumberId);
                                console.log(
                                    "Quality rating:",
                                    phoneNumber.quality_rating
                                );
                                console.log(
                                    "Verification status:",
                                    phoneNumber.code_verification_status
                                );
                            }

                            // Capturar dados de Coexistence se disponíveis
                            if (page.whatsapp_business_api_data) {
                                coexistenceData =
                                    page.whatsapp_business_api_data;
                                console.log(
                                    "Coexistence data:",
                                    coexistenceData
                                );
                            }

                            break;
                        }
                    }
                }

                if (!businessAccountId) {
                    console.log(
                        "Nenhuma conta do WhatsApp Business encontrada nas páginas do usuário"
                    );

                    // Tentar criar uma nova configuração de Coexistence
                    toast({
                        title: "Configuração necessária",
                        description:
                            "Precisamos configurar seu WhatsApp Business. Redirecionando para configuração...",
                    });

                    // Aqui você pode implementar a criação de uma nova configuração
                    await initializeCoexistenceSetup(token);
                } else {
                    // 3. Buscar informações adicionais do WhatsApp Business API
                    console.log(
                        `Buscando informações detalhadas para business account: ${businessAccountId}`
                    );

                    // Obter templates de mensagem
                    const templatesResponse = await fetch(
                        `https://graph.facebook.com/v20.0/${businessAccountId}/message_templates?fields=id,name,status,language,category,components`,
                        {
                            headers: {
                                Authorization: `Bearer ${
                                    pageAccessToken || token
                                }`,
                            },
                        }
                    );

                    const templatesData = await templatesResponse.json();
                    console.log("Message templates:", templatesData);

                    // Obter configurações de webhook
                    const webhookResponse = await fetch(
                        `https://graph.facebook.com/v20.0/${businessAccountId}?fields=id,name,webhook_configuration`,
                        {
                            headers: {
                                Authorization: `Bearer ${
                                    pageAccessToken || token
                                }`,
                            },
                        }
                    );

                    const webhookData = await webhookResponse.json();
                    console.log("Webhook configuration:", webhookData);

                    // 4. Atualizar configurações com dados básicos do Coexistence
                    const { error: updateError } = await supabase
                        .from("whatsapp_settings")
                        .update({
                            business_account_id: businessAccountId,
                            phone_number_id: phoneNumberId,
                            app_id: publicCredentials?.facebook_app_id || "",
                            webhook_url: publicCredentials?.webhook_url || "",
                        })
                        .eq("user_id", user.id);

                    if (updateError) {
                        console.error(
                            "Error updating WhatsApp settings:",
                            updateError
                        );
                        console.error(
                            "Update error details:",
                            JSON.stringify(updateError, null, 2)
                        );
                    } else {
                        console.log(
                            "Updated WhatsApp settings with Coexistence data"
                        );

                        // Salvar dados adicionais em campos separados se necessário
                        console.log("Dados adicionais do Coexistence:");
                        console.log("- Page ID:", pageId);
                        console.log(
                            "- Display Phone Number:",
                            phoneNumberDetails?.display_phone_number
                        );
                        console.log(
                            "- Phone Quality Rating:",
                            phoneNumberDetails?.quality_rating
                        );
                        console.log(
                            "- Verification Status:",
                            phoneNumberDetails?.code_verification_status
                        );
                        console.log(
                            "- Templates disponíveis:",
                            templatesData?.data?.length || 0
                        );
                    }

                    toast({
                        title: "WhatsApp Coexistence ativado!",
                        description: `Seu número ${
                            phoneNumberDetails?.display_phone_number ||
                            "do WhatsApp Business"
                        } foi configurado com sucesso. Você pode agora gerenciar o WhatsApp diretamente no aplicativo.`,
                    });
                }
            } catch (whatsappError: unknown) {
                console.error("Erro ao configurar Coexistence:", whatsappError);

                let errorMessage =
                    "Ocorreu um erro ao configurar o WhatsApp Coexistence.";

                if (
                    whatsappError &&
                    typeof whatsappError === "object" &&
                    "message" in whatsappError
                ) {
                    errorMessage = String(whatsappError.message);
                }

                toast({
                    title: "Erro na configuração do Coexistence",
                    description: errorMessage,
                    variant: "destructive",
                });
            }

            await fetchWhatsAppSettings();
            setShowConfig(false);
        } catch (error: unknown) {
            console.error("Error in embedded signup callback:", error);

            let errorMessage =
                "Falha ao configurar WhatsApp Coexistence. Tente novamente.";

            if (error && typeof error === "object") {
                if ("code" in error && error.code === "PGRST204") {
                    errorMessage =
                        "Erro de banco de dados: " +
                        ("message" in error
                            ? String(error.message)
                            : "Campo não encontrado");
                } else if ("message" in error) {
                    errorMessage = String(error.message);
                }
            }

            toast({
                title: "Erro na configuração",
                description: errorMessage,
                variant: "destructive",
            });
        } finally {
            setConfigLoading(false);
        }
    };

    const saveManualConfiguration = async () => {
        if (!user) {
            console.error("User not authenticated");
            return;
        }

        setConfigLoading(true);

        try {
            console.log("Saving manual configuration for user:", user.id);

            const { error } = await supabase.from("whatsapp_settings").upsert(
                {
                    user_id: user.id,
                    access_token: formData.access_token,
                    phone_number_id: formData.phone_number_id,
                    business_account_id: formData.business_account_id,
                    app_id: formData.app_id,
                    webhook_url: formData.webhook_url,
                    connection_status: "connected",
                    is_connected: true,
                    last_sync: new Date().toISOString(),
                },
                { onConflict: "user_id" }
            );

            if (error) {
                console.error("Supabase error:", error);
                throw error;
            }

            console.log("Manual configuration saved successfully");

            toast({
                title: "Configuração salva!",
                description:
                    "Sua configuração WhatsApp Business foi salva com sucesso.",
            });

            // Refresh settings
            await fetchWhatsAppSettings();
            setShowConfig(false);
        } catch (error) {
            console.error("Error saving manual configuration:", error);
            toast({
                title: "Erro na configuração",
                description:
                    "Falha ao salvar configuração. Verifique os dados e tente novamente.",
                variant: "destructive",
            });
        } finally {
            setConfigLoading(false);
        }
    };

    const isFormValid = () => {
        return (
            formData.access_token.trim() !== "" &&
            formData.phone_number_id.trim() !== ""
        );
    };

    // Preencher formulário com dados existentes quando carregam as configurações
    useEffect(() => {
        if (whatsappSettings) {
            setFormData({
                access_token: whatsappSettings.access_token || "",
                phone_number_id: whatsappSettings.phone_number_id || "",
                business_account_id: whatsappSettings.business_account_id || "",
                app_id: whatsappSettings.app_id || "",
                webhook_url:
                    whatsappSettings.webhook_url ||
                    publicCredentials?.webhook_url ||
                    "",
            });
        }
    }, [whatsappSettings, publicCredentials]);

    const initializeCoexistenceSetup = async (token: string) => {
        try {
            console.log("Iniciando setup de Coexistence para nova conta");

            // Por enquanto, apenas logar que seria necessário criar uma configuração
            console.log(
                "Setup de Coexistence seria necessário, mas será implementado posteriormente"
            );

            toast({
                title: "Configuração detectada",
                description:
                    "Sua conta foi configurada, mas não foram encontradas contas WhatsApp Business associadas.",
            });
        } catch (error) {
            console.error("Erro no setup de Coexistence:", error);
            toast({
                title: "Erro no setup",
                description:
                    "Falha ao inicializar WhatsApp Coexistence. Tente novamente.",
                variant: "destructive",
            });
        }
    };

    return (
        <div className="min-h-screen bg-background">
            <div className="container mx-auto p-4">
                <div className="mb-6">
                    <div className="flex items-center gap-4 mb-4">
                        <Link to="/">
                            <Button variant="outline" size="sm">
                                <ArrowLeft className="w-4 h-4 mr-2" />
                                Voltar ao Dashboard
                            </Button>
                        </Link>
                        <div className="flex items-center gap-2">
                            <Home className="w-5 h-5 text-muted-foreground" />
                            <span className="text-muted-foreground">
                                Dashboard
                            </span>
                            <span className="text-muted-foreground">/</span>
                            <span className="font-medium">WhatsApp Test</span>
                        </div>
                    </div>
                    <h1 className="text-3xl font-bold text-foreground mb-2">
                        WhatsApp Business - Teste
                    </h1>
                    <p className="text-muted-foreground">
                        Monitor e gerencie suas mensagens do WhatsApp Business
                    </p>
                </div>

                {/* Status Card */}
                <Card className="mb-6">
                    <CardHeader>
                        <CardTitle className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <MessageSquare className="w-5 h-5" />
                                Status da Conexão
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setShowConfig(!showConfig)}
                                disabled={configLoading}
                            >
                                <Settings className="w-4 h-4 mr-2" />
                                {getConnectionStatus() === "connected"
                                    ? "Reconfigurar"
                                    : "Configurar"}
                            </Button>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center gap-4 mb-4">
                            <div className="flex items-center gap-2">
                                {getConnectionStatus() === "connected" ? (
                                    <CheckCircle className="w-5 h-5 text-green-600" />
                                ) : (
                                    <AlertCircle className="w-5 h-5 text-red-600" />
                                )}
                                <span className="font-medium">
                                    {getConnectionStatus() === "connected"
                                        ? "Conectado"
                                        : "Desconectado"}
                                </span>
                            </div>
                            <Badge
                                variant={
                                    getConnectionStatus() === "connected"
                                        ? "default"
                                        : "destructive"
                                }
                            >
                                {getConnectionStatus() === "connected"
                                    ? "Ativo"
                                    : "Inativo"}
                            </Badge>
                        </div>

                        {whatsappSettings && (
                            <div className="text-sm text-muted-foreground space-y-1">
                                <p>
                                    Phone Number ID:{" "}
                                    {whatsappSettings.phone_number_id ||
                                        "Não configurado"}
                                </p>
                                <p>
                                    Business Account ID:{" "}
                                    {whatsappSettings.business_account_id ||
                                        "Não configurado"}
                                </p>
                                <p>
                                    Webhook URL:{" "}
                                    {whatsappSettings.webhook_url ||
                                        "Não configurado"}
                                </p>
                                <p>
                                    Última sincronização:{" "}
                                    {whatsappSettings.last_sync
                                        ? formatTimestamp(
                                              whatsappSettings.last_sync
                                          )
                                        : "Nunca"}
                                </p>
                                {/* Mostrar indicador de Coexistence se o token estiver salvo */}
                                {whatsappSettings.access_token && (
                                    <p className="flex items-center gap-2">
                                        <CheckCircle className="w-4 h-4 text-green-600" />
                                        WhatsApp Coexistence Configurado
                                    </p>
                                )}
                            </div>
                        )}

                        {/* WhatsApp Configuration Section */}
                        {showConfig && (
                            <>
                                <Separator className="my-4" />
                                <div className="space-y-4">
                                    <div className="text-center space-y-2">
                                        <h3 className="text-lg font-semibold">
                                            Configurar WhatsApp Business
                                        </h3>
                                        <p className="text-sm text-muted-foreground">
                                            Escolha como conectar seu WhatsApp
                                            Business ao CRM
                                        </p>
                                    </div>

                                    <Tabs
                                        defaultValue="embedded"
                                        className="w-full"
                                    >
                                        <TabsList className="grid w-full grid-cols-2">
                                            <TabsTrigger value="embedded">
                                                <Smartphone className="w-4 h-4 mr-2" />
                                                WhatsApp Oficial
                                            </TabsTrigger>
                                            <TabsTrigger value="manual">
                                                <TestTube className="w-4 h-4 mr-2" />
                                                Configuração Manual
                                            </TabsTrigger>
                                        </TabsList>

                                        <TabsContent
                                            value="embedded"
                                            className="space-y-4 mt-4"
                                        >
                                            <Card>
                                                <CardContent className="p-4">
                                                    <div className="text-center space-y-4">
                                                        <div className="bg-primary/10 p-3 rounded-full w-fit mx-auto">
                                                            <Smartphone className="w-8 h-8 text-primary" />
                                                        </div>
                                                        <div>
                                                            <h4 className="font-semibold mb-2">
                                                                Conectar Número
                                                                Oficial do
                                                                WhatsApp
                                                            </h4>
                                                            <p className="text-sm text-muted-foreground mb-4">
                                                                Conecte
                                                                automaticamente
                                                                seu número
                                                                oficial do
                                                                WhatsApp
                                                                Business através
                                                                do Facebook.
                                                                Processo rápido
                                                                e seguro com
                                                                apenas alguns
                                                                cliques.
                                                            </p>
                                                            <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground mb-4">
                                                                <ExternalLink className="w-4 h-4" />
                                                                <span>
                                                                    Autorização
                                                                    via Facebook
                                                                    (Meta)
                                                                </span>
                                                            </div>
                                                        </div>
                                                        <Button
                                                            onClick={
                                                                initiateEmbeddedSignup
                                                            }
                                                            disabled={
                                                                configLoading
                                                            }
                                                            className="w-full mb-2"
                                                        >
                                                            {configLoading ? (
                                                                <>
                                                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                                    Conectando...
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <Smartphone className="w-4 h-4 mr-2" />
                                                                    Conectar com
                                                                    Facebook
                                                                </>
                                                            )}
                                                        </Button>

                                                        <div className="border border-blue-200 bg-blue-50 p-3 rounded-md text-sm text-blue-800 mt-4">
                                                            <p className="text-xs flex items-start gap-1 mb-2">
                                                                <AlertCircle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                                                                <span>
                                                                    <strong>
                                                                        Importante:
                                                                    </strong>{" "}
                                                                    Este
                                                                    processo
                                                                    conecta seu
                                                                    WhatsApp
                                                                    Business
                                                                    oficial
                                                                    através da
                                                                    API da Meta
                                                                    (julho
                                                                    2025). Você
                                                                    precisará
                                                                    dar
                                                                    permissão
                                                                    para acesso
                                                                    ao WhatsApp
                                                                    Business na
                                                                    próxima
                                                                    tela.
                                                                </span>
                                                            </p>
                                                            <p className="text-xs flex items-start gap-1">
                                                                <CheckCircle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                                                                <span>
                                                                    Certifique-se
                                                                    de que você
                                                                    já
                                                                    configurou
                                                                    seu número
                                                                    do WhatsApp
                                                                    Business na
                                                                    plataforma
                                                                    da Meta e
                                                                    que está
                                                                    logado com a
                                                                    mesma conta
                                                                    do Facebook
                                                                    que
                                                                    administra
                                                                    esse número.
                                                                </span>
                                                            </p>
                                                        </div>
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        </TabsContent>

                                        <TabsContent
                                            value="manual"
                                            className="space-y-4 mt-4"
                                        >
                                            <Card>
                                                <CardContent className="p-4">
                                                    <div className="space-y-4">
                                                        <div className="text-center">
                                                            <div className="bg-warning/10 p-3 rounded-full w-fit mx-auto mb-3">
                                                                <TestTube className="w-8 h-8 text-warning" />
                                                            </div>
                                                            <h4 className="font-semibold mb-2">
                                                                Configuração
                                                                Manual para
                                                                Desenvolvimento
                                                            </h4>
                                                            <p className="text-sm text-muted-foreground">
                                                                Configure
                                                                manualmente
                                                                usando
                                                                credenciais do
                                                                Facebook
                                                                Developer
                                                                Dashboard.
                                                            </p>
                                                        </div>

                                                        <div className="grid grid-cols-1 gap-4">
                                                            <div>
                                                                <Label htmlFor="access_token">
                                                                    Access Token
                                                                    *
                                                                </Label>
                                                                <Input
                                                                    id="access_token"
                                                                    placeholder="EAAx..."
                                                                    value={
                                                                        formData.access_token
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        handleInputChange(
                                                                            "access_token",
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                />
                                                            </div>

                                                            <div>
                                                                <Label htmlFor="phone_number_id">
                                                                    Phone Number
                                                                    ID *
                                                                </Label>
                                                                <Input
                                                                    id="phone_number_id"
                                                                    placeholder="1234567890"
                                                                    value={
                                                                        formData.phone_number_id
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        handleInputChange(
                                                                            "phone_number_id",
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                />
                                                            </div>

                                                            <div>
                                                                <Label htmlFor="business_account_id">
                                                                    Business
                                                                    Account ID
                                                                </Label>
                                                                <Input
                                                                    id="business_account_id"
                                                                    placeholder="1234567890"
                                                                    value={
                                                                        formData.business_account_id
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        handleInputChange(
                                                                            "business_account_id",
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                />
                                                            </div>

                                                            <div>
                                                                <Label htmlFor="app_id">
                                                                    App ID
                                                                </Label>
                                                                <Input
                                                                    id="app_id"
                                                                    placeholder="1234567890"
                                                                    value={
                                                                        formData.app_id
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        handleInputChange(
                                                                            "app_id",
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                />
                                                            </div>

                                                            <div>
                                                                <Label htmlFor="webhook_url">
                                                                    Webhook URL
                                                                </Label>
                                                                <Textarea
                                                                    id="webhook_url"
                                                                    placeholder="https://sua-url-webhook.com"
                                                                    value={
                                                                        formData.webhook_url
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        handleInputChange(
                                                                            "webhook_url",
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                    rows={2}
                                                                />
                                                            </div>
                                                        </div>

                                                        <Button
                                                            onClick={
                                                                saveManualConfiguration
                                                            }
                                                            disabled={
                                                                configLoading ||
                                                                !isFormValid()
                                                            }
                                                            className="w-full"
                                                        >
                                                            {configLoading ? (
                                                                <>
                                                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                                    Salvando...
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <Settings className="w-4 h-4 mr-2" />
                                                                    Salvar
                                                                    Configuração
                                                                </>
                                                            )}
                                                        </Button>
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        </TabsContent>
                                    </Tabs>

                                    <div className="flex justify-end">
                                        <Button
                                            variant="outline"
                                            onClick={() => setShowConfig(false)}
                                            disabled={configLoading}
                                        >
                                            Cancelar
                                        </Button>
                                    </div>
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Contacts List */}
                    <Card className="lg:col-span-1">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <User className="w-5 h-5" />
                                Contatos ({contacts.length})
                            </CardTitle>
                            <CardDescription>
                                Contatos que enviaram mensagens
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ScrollArea className="h-[400px]">
                                <div className="space-y-2">
                                    {contacts.map((contact) => (
                                        <div
                                            key={contact.id}
                                            className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                                                selectedContact?.id ===
                                                contact.id
                                                    ? "bg-primary/10 border-primary"
                                                    : "hover:bg-muted/50"
                                            }`}
                                            onClick={() =>
                                                setSelectedContact(contact)
                                            }
                                        >
                                            <div className="flex items-center gap-2">
                                                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                                                    <User className="w-4 h-4 text-primary" />
                                                </div>
                                                <div className="flex-1">
                                                    <p className="font-medium text-sm">
                                                        {contact.name}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {
                                                            contact.whatsapp_number
                                                        }
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="mt-2 text-xs text-muted-foreground">
                                                {
                                                    getContactMessages(
                                                        contact.id
                                                    ).length
                                                }{" "}
                                                mensagens
                                            </div>
                                        </div>
                                    ))}
                                    {contacts.length === 0 && (
                                        <div className="text-center py-8 text-muted-foreground">
                                            <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                            <p>Nenhum contato encontrado</p>
                                        </div>
                                    )}
                                </div>
                            </ScrollArea>
                        </CardContent>
                    </Card>

                    {/* Messages */}
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <MessageSquare className="w-5 h-5" />
                                {selectedContact
                                    ? `Conversas com ${selectedContact.name}`
                                    : "Todas as Mensagens"}
                            </CardTitle>
                            <CardDescription>
                                {selectedContact
                                    ? `WhatsApp: ${selectedContact.whatsapp_number}`
                                    : "Mensagens recebidas no WhatsApp"}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {loading ? (
                                <div className="flex items-center justify-center py-8">
                                    <Loader2 className="w-6 h-6 animate-spin" />
                                    <span className="ml-2">
                                        Carregando mensagens...
                                    </span>
                                </div>
                            ) : (
                                <>
                                    <ScrollArea className="h-[400px] mb-4">
                                        <div className="space-y-4">
                                            {(selectedContact
                                                ? getContactMessages(
                                                      selectedContact.id
                                                  )
                                                : messages
                                            ).map((message) => (
                                                <div
                                                    key={message.id}
                                                    className={`flex ${
                                                        message.is_from_contact
                                                            ? "justify-start"
                                                            : "justify-end"
                                                    }`}
                                                >
                                                    <div
                                                        className={`max-w-[80%] p-3 rounded-lg ${
                                                            message.is_from_contact
                                                                ? "bg-muted text-foreground"
                                                                : "bg-primary text-primary-foreground"
                                                        }`}
                                                    >
                                                        {!selectedContact && (
                                                            <div className="text-xs opacity-70 mb-1">
                                                                {
                                                                    message
                                                                        .contact
                                                                        ?.name
                                                                }{" "}
                                                                (
                                                                {
                                                                    message
                                                                        .contact
                                                                        ?.whatsapp_number
                                                                }
                                                                )
                                                            </div>
                                                        )}
                                                        <p className="text-sm">
                                                            {message.content}
                                                        </p>
                                                        <div className="flex items-center gap-1 mt-1">
                                                            <Clock className="w-3 h-3 opacity-70" />
                                                            <span className="text-xs opacity-70">
                                                                {formatTimestamp(
                                                                    message.timestamp
                                                                )}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                            {(selectedContact
                                                ? getContactMessages(
                                                      selectedContact.id
                                                  )
                                                : messages
                                            ).length === 0 && (
                                                <div className="text-center py-8 text-muted-foreground">
                                                    <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                                    <p>
                                                        Nenhuma mensagem
                                                        encontrada
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    </ScrollArea>

                                    {/* Send Message */}
                                    {selectedContact &&
                                        getConnectionStatus() ===
                                            "connected" && (
                                            <>
                                                <Separator className="mb-4" />
                                                <div className="flex gap-2">
                                                    <Input
                                                        placeholder="Digite sua mensagem..."
                                                        value={newMessage}
                                                        onChange={(e) =>
                                                            setNewMessage(
                                                                e.target.value
                                                            )
                                                        }
                                                        onKeyPress={(e) =>
                                                            e.key === "Enter" &&
                                                            !sendingMessage &&
                                                            sendMessage()
                                                        }
                                                        disabled={
                                                            sendingMessage
                                                        }
                                                    />
                                                    <Button
                                                        onClick={sendMessage}
                                                        disabled={
                                                            sendingMessage ||
                                                            !newMessage.trim()
                                                        }
                                                        size="sm"
                                                    >
                                                        {sendingMessage ? (
                                                            <Loader2 className="w-4 h-4 animate-spin" />
                                                        ) : (
                                                            <Send className="w-4 h-4" />
                                                        )}
                                                    </Button>
                                                </div>
                                            </>
                                        )}
                                </>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Statistics */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-sm font-medium">
                                Total de Mensagens
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {messages.length}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Mensagens recebidas
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-sm font-medium">
                                Contatos Ativos
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {contacts.length}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Contatos únicos
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-sm font-medium">
                                Status da API
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {getConnectionStatus() === "connected"
                                    ? "✓"
                                    : "✗"}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                {getConnectionStatus() === "connected"
                                    ? "Conectado"
                                    : "Desconectado"}
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Seção de templates será adicionada posteriormente quando a estrutura do banco estiver completa */}
                {whatsappSettings?.business_account_id && (
                    <>
                        <Separator className="my-4" />
                        <div className="space-y-4">
                            <h4 className="font-semibold flex items-center gap-2">
                                <MessageSquare className="w-4 h-4" />
                                WhatsApp Business API Configurado
                            </h4>
                            <div className="p-4 border rounded-lg bg-green-50 border-green-200">
                                <p className="text-sm text-green-800">
                                    Seu WhatsApp Business está configurado e
                                    pronto para uso com Coexistence.
                                </p>
                                <p className="text-xs text-green-600 mt-1">
                                    Business Account ID:{" "}
                                    {whatsappSettings.business_account_id}
                                </p>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
