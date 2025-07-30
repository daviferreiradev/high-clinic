import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/button";
import {
    Smartphone,
    Settings,
    LogOut,
    Search,
    Menu,
    ChevronLeft,
    HelpCircle,
    UserCheck,
    Tags,
    MessageCircle,
    BarChart3,
    Users,
    Zap,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { WhatsAppOnboarding } from "./WhatsAppOnboarding";
import { DashboardView } from "./DashboardView";
import { ContactsManager } from "./ContactsManager";
import { TagsManager } from "./TagsManager";
import { QuickResponsesManager } from "./QuickResponsesManager";
import { AnalyticsView } from "./AnalyticsView";
import { SettingsView } from "./SettingsView";
import { HelpCenter } from "./HelpCenter";
import { ChatView } from "./ChatView";
import { Link } from "react-router-dom";

export const DashboardLayout = () => {
    const { user, signOut } = useAuth();
    const [activeTab, setActiveTab] = useState<
        | "pipeline"
        | "chat"
        | "analytics"
        | "settings"
        | "help"
        | "contacts"
        | "tags"
        | "quick-responses"
    >("pipeline");
    const [showOnboarding, setShowOnboarding] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

    const handleOnboardingComplete = () => {
        setShowOnboarding(false);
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
                return <DashboardView />;
            case "chat":
                return <ChatView />;
            case "contacts":
                return <ContactsManager />;
            case "tags":
                return <TagsManager />;
            case "quick-responses":
                return <QuickResponsesManager />;
            case "analytics":
                return <AnalyticsView />;
            case "settings":
                return <SettingsView />;
            case "help":
                return <HelpCenter />;
            default:
                return <DashboardView />;
        }
    };

    return (
        <div className="min-h-screen bg-gradient-background flex overflow-hidden">
            {/* Sidebar */}
            <aside
                className={`${
                    sidebarCollapsed ? "w-16" : "w-64"
                } bg-sidebar-background border-r border-sidebar-border transition-all duration-300 flex-shrink-0`}
            >
                <div className="flex flex-col h-full">
                    {/* Logo and Toggle */}
                    <div className="p-4 border-b border-sidebar-border flex items-center justify-between">
                        {!sidebarCollapsed && (
                            <h1 className="text-xl font-bold">
                                <span className="gradient-text">
                                    HighClinic
                                </span>
                            </h1>
                        )}
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                                setSidebarCollapsed(!sidebarCollapsed)
                            }
                            className="h-8 w-8"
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
                            onClick={() => setActiveTab("pipeline")}
                            className={`w-full ${
                                sidebarCollapsed
                                    ? "justify-center px-0"
                                    : "justify-start"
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
                            onClick={() => setActiveTab("chat")}
                            className={`w-full ${
                                sidebarCollapsed
                                    ? "justify-center px-0"
                                    : "justify-start"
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
                                activeTab === "contacts" ? "default" : "ghost"
                            }
                            onClick={() => setActiveTab("contacts")}
                            className={`w-full ${
                                sidebarCollapsed
                                    ? "justify-center px-0"
                                    : "justify-start"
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
                            onClick={() => setActiveTab("tags")}
                            className={`w-full ${
                                sidebarCollapsed
                                    ? "justify-center px-0"
                                    : "justify-start"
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
                                activeTab === "quick-responses"
                                    ? "default"
                                    : "ghost"
                            }
                            onClick={() => setActiveTab("quick-responses")}
                            className={`w-full ${
                                sidebarCollapsed
                                    ? "justify-center px-0"
                                    : "justify-start"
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
                            onClick={() => setActiveTab("analytics")}
                            className={`w-full ${
                                sidebarCollapsed
                                    ? "justify-center px-0"
                                    : "justify-start"
                            }`}
                            title={sidebarCollapsed ? "Relatórios" : ""}
                        >
                            <BarChart3 className="w-4 h-4 flex-shrink-0" />
                            {!sidebarCollapsed && (
                                <span className="ml-2">Relatórios</span>
                            )}
                        </Button>
                        <Button
                            variant={
                                activeTab === "settings" ? "default" : "ghost"
                            }
                            onClick={() => setActiveTab("settings")}
                            className={`w-full ${
                                sidebarCollapsed
                                    ? "justify-center px-0"
                                    : "justify-start"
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
                            onClick={() => setActiveTab("help")}
                            className={`w-full ${
                                sidebarCollapsed
                                    ? "justify-center px-0"
                                    : "justify-start"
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
                                        <AvatarFallback className="bg-secondary text-secondary-foreground">
                                            {getUserInitials(
                                                user?.user_metadata
                                                    ?.full_name ||
                                                    user?.email ||
                                                    "U"
                                            )}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium truncate">
                                            {user?.user_metadata?.full_name ||
                                                "Usuário"}
                                        </p>
                                        <p className="text-xs text-muted-foreground truncate">
                                            {user?.user_metadata?.clinic_name ||
                                                "Clínica"}
                                        </p>
                                    </div>
                                </div>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={signOut}
                                    className="w-full"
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
                                    <AvatarFallback className="bg-secondary text-secondary-foreground text-xs">
                                        {getUserInitials(
                                            user?.user_metadata?.full_name ||
                                                user?.email ||
                                                "U"
                                        )}
                                    </AvatarFallback>
                                </Avatar>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    onClick={signOut}
                                    className="w-8 h-8"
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
                {/* Top Header */}
                <header className="bg-card border-b border-border shadow-sm flex-shrink-0">
                    <div className="px-6 py-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-4 min-w-0">
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                    <Input
                                        placeholder="Buscar leads, conversas..."
                                        className="pl-10 w-80 max-w-xs"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center space-x-4 flex-shrink-0">
                                <Link to="/whatsapp-settings">
                                    <Button variant="outline" size="sm">
                                        <Smartphone className="w-4 h-4 mr-2" />
                                        Configurar WhatsApp
                                    </Button>
                                </Link>
                            </div>
                        </div>
                    </div>
                </header>

                {/* Main Content */}
                <main className="flex-1 p-6 overflow-auto">
                    {renderActiveTab()}
                </main>
            </div>
        </div>
    );
};
