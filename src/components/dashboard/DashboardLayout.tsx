import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useAuth } from "@/components/auth/AuthProvider";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
    Settings,
    LogOut,
    Menu,
    ChevronLeft,
    HelpCircle,
    UserCheck,
    Tags,
    MessageCircle,
    BarChart3,
    Users,
    Zap,
    Sparkles,
    Briefcase,
    Calendar,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { WhatsAppOnboarding } from "./WhatsAppOnboarding";
import { DashboardView } from "./DashboardView";
import { ContactsManager } from "./ContactsManager";
import { TagsManager } from "./TagsManager";
import { QuickResponsesManager } from "./QuickResponsesManager";
import { ServicesManager } from "./ServicesManager";
import { ProfessionalsPage } from "@/pages/ProfessionalsPage";
import { AnalyticsView } from "./AnalyticsView";
import { SettingsView } from "./SettingsView";
import { HelpCenter } from "./HelpCenter";
import { ChatView } from "./ChatView";
import { AIView } from "./AIView";
import { AgendaPage } from "@/pages/AgendaPage";
import { Contact } from "@/types/dashboard";

export const DashboardLayout = () => {
    const { user, signOut } = useAuth();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState<
        | "pipeline"
        | "chat"
        | "agenda"
        | "analytics"
        | "ai"
        | "settings"
        | "help"
        | "contacts"
        | "tags"
        | "services"
        | "professionals"
        | "quick-responses"
    >("pipeline");
    const [showOnboarding, setShowOnboarding] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [selectedChatContact, setSelectedChatContact] =
        useState<Contact | null>(null);

    // Processar parâmetros de URL para navegação direta
    useEffect(() => {
        const view = searchParams.get("view");
        const contactId = searchParams.get("contact");

        if (view === "chat" && contactId && user?.id) {
            // Buscar o contato e abrir o chat
            const fetchContact = async () => {
                try {
                    const { data, error } = await supabase
                        .from("contacts")
                        .select("*")
                        .eq("id", contactId)
                        .eq("user_id", user.id)
                        .single();

                    if (error) {
                        console.error("Erro ao buscar contato:", error);
                        return;
                    }

                    if (data) {
                        setSelectedChatContact(data);
                        setActiveTab("chat");
                    }
                } catch (error) {
                    console.error("Erro ao buscar contato:", error);
                }
            };

            fetchContact();
        }
    }, [searchParams, user?.id]);

    const handleOnboardingComplete = () => {
        setShowOnboarding(false);
    };

    const handleOpenChat = (
        contactOrWhatsappNumber: Contact | string,
        dealId?: string
    ) => {
        let contact: Contact;

        if (typeof contactOrWhatsappNumber === "string") {
            // Se recebemos um whatsapp_number, precisamos encontrar o contato
            // Por enquanto, vamos criar um contato temporário para manter compatibilidade
            contact = {
                id: contactOrWhatsappNumber,
                name: contactOrWhatsappNumber,
                whatsapp_number: contactOrWhatsappNumber,
                email: null,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
                user_id: "",
                notes: null,
                profile_picture_url: null,
            };
        } else {
            // Recebemos um objeto Contact (vindo do DraggableCard)
            contact = contactOrWhatsappNumber;
        }

        setSelectedChatContact(contact);
        setActiveTab("chat");

        // Atualizar URL com parâmetros do chat, incluindo dealId se fornecido
        const params = new URLSearchParams();
        params.set("view", "chat");
        params.set("contact", contact.id);
        if (dealId) {
            params.set("dealId", dealId);
        }
        navigate(`/?${params.toString()}`, { replace: true });
    };

    // Limpar contato selecionado quando sair da aba de chat
    const handleTabChange = (tab: typeof activeTab) => {
        if (activeTab === "chat" && tab !== "chat") {
            setSelectedChatContact(null);
            // Limpar parâmetros de URL quando sair do chat
            navigate("/", { replace: true });
        }
        setActiveTab(tab);
    };

    const getUserInitials = (name: string) => {
        return name
            .split(" ")
            .map((word) => word[0])
            .join("")
            .toUpperCase()
            .slice(0, 2);
    };

    if (showOnboarding) {
        return <WhatsAppOnboarding onComplete={handleOnboardingComplete} />;
    }

    const renderActiveTab = () => {
        switch (activeTab) {
            case "pipeline":
                return <DashboardView onOpenChat={handleOpenChat} />;
            case "chat":
                return <ChatView initialContact={selectedChatContact} />;
            case "agenda":
                return <AgendaPage />;
            case "contacts":
                return <ContactsManager onOpenChat={handleOpenChat} />;
            case "tags":
                return <TagsManager />;
            case "services":
                return <ServicesManager />;
            case "professionals":
                return <ProfessionalsPage />;
            case "quick-responses":
                return <QuickResponsesManager />;
            case "analytics":
                return <AnalyticsView />;
            case "ai":
                return <AIView />;
            case "settings":
                return <SettingsView />;
            case "help":
                return <HelpCenter />;
            default:
                return <DashboardView onOpenChat={handleOpenChat} />;
        }
    };

    return (
        <div className="min-h-screen bg-gradient-background flex overflow-hidden">
            {/* Sidebar */}
            <aside
                className={`${
                    sidebarCollapsed ? "w-16" : "w-64"
                } bg-sidebar border-r border-sidebar-border transition-all duration-300 flex-shrink-0`}
            >
                <div className="flex flex-col h-full">
                    {/* Logo and Toggle */}
                    <div className="p-4 border-b border-sidebar-border flex items-center justify-between">
                        {!sidebarCollapsed && (
                            <div className="flex items-center">
                                <img
                                    src="/high-clinic-white.svg"
                                    alt="HighClinic Logo"
                                    className="h-5 w-5 mr-3"
                                />
                                <h1 className="text-lg font-semibold">
                                    <span className="text-white tracking-wider">
                                        HighClinic
                                    </span>
                                </h1>
                            </div>
                        )}
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                                setSidebarCollapsed(!sidebarCollapsed)
                            }
                            className="h-8 w-8 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                        >
                            {sidebarCollapsed ? (
                                <Menu className="w-4 h-4" />
                            ) : (
                                <ChevronLeft className="w-4 h-4" />
                            )}
                        </Button>
                    </div>

                    {/* Navigation */}
                    <nav className="flex-1 p-4 space-y-2">
                        <Button
                            variant={
                                activeTab === "pipeline" ? "default" : "ghost"
                            }
                            onClick={() => handleTabChange("pipeline")}
                            className={`w-full ${
                                sidebarCollapsed
                                    ? "justify-center px-0"
                                    : "justify-start"
                            } ${
                                activeTab === "pipeline"
                                    ? ""
                                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                            }`}
                            title={sidebarCollapsed ? "Dashboard" : ""}
                        >
                            <Users className="w-4 h-4 flex-shrink-0" />
                            {!sidebarCollapsed && (
                                <span className="ml-2">Dashboard</span>
                            )}
                        </Button>
                        <Button
                            variant={activeTab === "chat" ? "default" : "ghost"}
                            onClick={() => handleTabChange("chat")}
                            className={`w-full ${
                                sidebarCollapsed
                                    ? "justify-center px-0"
                                    : "justify-start"
                            } ${
                                activeTab === "chat"
                                    ? ""
                                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                            }`}
                            title={sidebarCollapsed ? "Chat" : ""}
                        >
                            <MessageCircle className="w-4 h-4 flex-shrink-0" />
                            {!sidebarCollapsed && (
                                <span className="ml-2">Chat</span>
                            )}
                        </Button>
                        <Button
                            variant={
                                activeTab === "agenda" ? "default" : "ghost"
                            }
                            onClick={() => handleTabChange("agenda")}
                            className={`w-full ${
                                sidebarCollapsed
                                    ? "justify-center px-0"
                                    : "justify-start"
                            } ${
                                activeTab === "agenda"
                                    ? ""
                                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                            }`}
                            title={sidebarCollapsed ? "Agenda" : ""}
                        >
                            <Calendar className="w-4 h-4 flex-shrink-0" />
                            {!sidebarCollapsed && (
                                <span className="ml-2">Agenda</span>
                            )}
                        </Button>
                        <Button
                            variant={
                                activeTab === "contacts" ? "default" : "ghost"
                            }
                            onClick={() => handleTabChange("contacts")}
                            className={`w-full ${
                                sidebarCollapsed
                                    ? "justify-center px-0"
                                    : "justify-start"
                            } ${
                                activeTab === "contacts"
                                    ? ""
                                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                            }`}
                            title={sidebarCollapsed ? "Contatos" : ""}
                        >
                            <UserCheck className="w-4 h-4 flex-shrink-0" />
                            {!sidebarCollapsed && (
                                <span className="ml-2">Contatos</span>
                            )}
                        </Button>
                        <Button
                            variant={activeTab === "tags" ? "default" : "ghost"}
                            onClick={() => handleTabChange("tags")}
                            className={`w-full ${
                                sidebarCollapsed
                                    ? "justify-center px-0"
                                    : "justify-start"
                            } ${
                                activeTab === "tags"
                                    ? ""
                                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                            }`}
                            title={sidebarCollapsed ? "Tags" : ""}
                        >
                            <Tags className="w-4 h-4 flex-shrink-0" />
                            {!sidebarCollapsed && (
                                <span className="ml-2">Tags</span>
                            )}
                        </Button>
                        <Button
                            variant={
                                activeTab === "services" ? "default" : "ghost"
                            }
                            onClick={() => handleTabChange("services")}
                            className={`w-full ${
                                sidebarCollapsed
                                    ? "justify-center px-0"
                                    : "justify-start"
                            } ${
                                activeTab === "services"
                                    ? ""
                                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                            }`}
                            title={sidebarCollapsed ? "Serviços" : ""}
                        >
                            <Briefcase className="w-4 h-4 flex-shrink-0" />
                            {!sidebarCollapsed && (
                                <span className="ml-2">Serviços</span>
                            )}
                        </Button>
                        <Button
                            variant={
                                activeTab === "professionals"
                                    ? "default"
                                    : "ghost"
                            }
                            onClick={() => handleTabChange("professionals")}
                            className={`w-full ${
                                sidebarCollapsed
                                    ? "justify-center px-0"
                                    : "justify-start"
                            } ${
                                activeTab === "professionals"
                                    ? ""
                                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                            }`}
                            title={sidebarCollapsed ? "Equipe" : ""}
                        >
                            <Users className="w-4 h-4 flex-shrink-0" />
                            {!sidebarCollapsed && (
                                <span className="ml-2">Equipe</span>
                            )}
                        </Button>
                        <Button
                            variant={
                                activeTab === "quick-responses"
                                    ? "default"
                                    : "ghost"
                            }
                            onClick={() => handleTabChange("quick-responses")}
                            className={`w-full ${
                                sidebarCollapsed
                                    ? "justify-center px-0"
                                    : "justify-start"
                            } ${
                                activeTab === "quick-responses"
                                    ? ""
                                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                            }`}
                            title={sidebarCollapsed ? "Respostas Rápidas" : ""}
                        >
                            <Zap className="w-4 h-4 flex-shrink-0" />
                            {!sidebarCollapsed && (
                                <span className="ml-2">Respostas Rápidas</span>
                            )}
                        </Button>
                        <Button
                            variant={
                                activeTab === "analytics" ? "default" : "ghost"
                            }
                            onClick={() => handleTabChange("analytics")}
                            className={`w-full ${
                                sidebarCollapsed
                                    ? "justify-center px-0"
                                    : "justify-start"
                            } ${
                                activeTab === "analytics"
                                    ? ""
                                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                            }`}
                            title={sidebarCollapsed ? "Relatórios" : ""}
                        >
                            <BarChart3 className="w-4 h-4 flex-shrink-0" />
                            {!sidebarCollapsed && (
                                <span className="ml-2">Relatórios</span>
                            )}
                        </Button>
                        <Button
                            variant={activeTab === "ai" ? "default" : "ghost"}
                            onClick={() => handleTabChange("ai")}
                            className={`w-full ${
                                sidebarCollapsed
                                    ? "justify-center px-0"
                                    : "justify-start"
                            } ${
                                activeTab === "ai"
                                    ? ""
                                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                            }`}
                            title={sidebarCollapsed ? "IA & Chatbot" : ""}
                        >
                            <Sparkles className="w-4 h-4 flex-shrink-0" />
                            {!sidebarCollapsed && (
                                <span className="ml-2">IA & Chatbot</span>
                            )}
                        </Button>
                        <Button
                            variant={
                                activeTab === "settings" ? "default" : "ghost"
                            }
                            onClick={() => handleTabChange("settings")}
                            className={`w-full ${
                                sidebarCollapsed
                                    ? "justify-center px-0"
                                    : "justify-start"
                            } ${
                                activeTab === "settings"
                                    ? ""
                                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                            }`}
                            title={sidebarCollapsed ? "Configurações" : ""}
                        >
                            <Settings className="w-4 h-4 flex-shrink-0" />
                            {!sidebarCollapsed && (
                                <span className="ml-2">Configurações</span>
                            )}
                        </Button>
                        <Button
                            variant={activeTab === "help" ? "default" : "ghost"}
                            onClick={() => handleTabChange("help")}
                            className={`w-full ${
                                sidebarCollapsed
                                    ? "justify-center px-0"
                                    : "justify-start"
                            } ${
                                activeTab === "help"
                                    ? ""
                                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                            }`}
                            title={sidebarCollapsed ? "Ajuda" : ""}
                        >
                            <HelpCircle className="w-4 h-4 flex-shrink-0" />
                            {!sidebarCollapsed && (
                                <span className="ml-2">Ajuda</span>
                            )}
                        </Button>
                    </nav>

                    {/* User Profile */}
                    <div className="p-4 border-t border-sidebar-border">
                        {!sidebarCollapsed ? (
                            <>
                                <div className="flex items-center space-x-3 mb-3">
                                    <Avatar className="w-10 h-10 flex-shrink-0">
                                        <AvatarImage
                                            src={
                                                user?.user_metadata?.avatar_url
                                            }
                                        />
                                        <AvatarFallback className="bg-sidebar-accent text-sidebar-accent-foreground">
                                            {getUserInitials(
                                                user?.user_metadata
                                                    ?.full_name ||
                                                    user?.email ||
                                                    "U"
                                            )}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium truncate text-sidebar-foreground">
                                            {user?.user_metadata?.full_name ||
                                                "Usuário"}
                                        </p>
                                        <p className="text-xs text-sidebar-foreground/70 truncate">
                                            {user?.user_metadata?.clinic_name ||
                                                "Clínica"}
                                        </p>
                                    </div>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={signOut}
                                    className="w-full text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                                >
                                    <LogOut className="w-4 h-4 mr-2" />
                                    Sair
                                </Button>
                            </>
                        ) : (
                            <div className="flex flex-col items-center space-y-2">
                                <Avatar className="w-8 h-8">
                                    <AvatarImage
                                        src={user?.user_metadata?.avatar_url}
                                    />
                                    <AvatarFallback className="bg-sidebar-accent text-sidebar-accent-foreground text-xs">
                                        {getUserInitials(
                                            user?.user_metadata?.full_name ||
                                                user?.email ||
                                                "U"
                                        )}
                                    </AvatarFallback>
                                </Avatar>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={signOut}
                                    className="w-8 h-8 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                                    title="Sair"
                                >
                                    <LogOut className="w-4 h-4" />
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            </aside>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                {/* Main Content */}
                <main className="flex-1 overflow-auto">
                    {renderActiveTab()}
                </main>
            </div>
        </div>
    );
};
