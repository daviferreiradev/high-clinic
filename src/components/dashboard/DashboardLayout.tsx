import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
    MessageSquare,
    Smartphone,
    Settings,
    LogOut,
    Bell,
    Search,
    Plus,
    Filter,
    Calendar,
    BarChart3,
    Users,
    TrendingUp,
    TestTube2,
    RefreshCw,
    TrendingDown,
    Menu,
    ChevronLeft,
    HelpCircle,
    UserCheck,
    Tags,
    MessageCircle,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { KanbanBoard } from "./KanbanBoard";
import { EvolutionOnboarding } from "./EvolutionOnboarding";
import { Link } from "react-router-dom";

export const DashboardLayout = () => {
    const { user, signOut } = useAuth();
    const [activeTab, setActiveTab] = useState<
        | "pipeline"
        | "analytics"
        | "settings"
        | "help"
        | "contacts"
        | "tags"
        | "quick-responses"
    >("pipeline");
    const [showOnboarding, setShowOnboarding] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

    // Estados para métricas
    const [metrics, setMetrics] = useState({
        totalLeads: 0,
        totalValue: 0,
        conversionRate: 0,
        procedures: 0,
        loading: true,
    });

    const handleGetStarted = () => {
        setShowOnboarding(true);
    };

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

    const fetchMetrics = useCallback(async () => {
        if (!user?.id) return;

        try {
            setMetrics((prev) => ({ ...prev, loading: true }));

            // Buscar total de leads (contatos únicos)
            const { data: contacts, error: contactsError } = await supabase
                .from("contacts")
                .select("id")
                .eq("user_id", user.id);

            if (contactsError) {
                console.error("Error fetching contacts:", contactsError);
                return;
            }

            // Buscar deals com valores
            const { data: deals, error: dealsError } = await supabase
                .from("deals")
                .select("value, status, created_at")
                .eq("user_id", user.id);

            if (dealsError) {
                console.error("Error fetching deals:", dealsError);
                return;
            }

            // Calcular métricas
            const totalLeads = contacts?.length || 0;
            const totalValue =
                deals?.reduce((sum, deal) => sum + (deal.value || 0), 0) || 0;

            // Calcular taxa de conversão (deals ganhos / total de deals)
            const wonDeals =
                deals?.filter((deal) => deal.status === "won").length || 0;
            const totalDeals = deals?.length || 0;
            const conversionRate =
                totalDeals > 0 ? Math.round((wonDeals / totalDeals) * 100) : 0;

            // Para "Procedimentos", vamos usar deals fechados neste mês
            const currentMonth = new Date();
            const firstDayOfMonth = new Date(
                currentMonth.getFullYear(),
                currentMonth.getMonth(),
                1
            );
            const procedures =
                deals?.filter(
                    (deal) =>
                        deal.status === "won" &&
                        new Date(deal.created_at) >= firstDayOfMonth
                ).length || 0;

            setMetrics({
                totalLeads,
                totalValue,
                conversionRate,
                procedures,
                loading: false,
            });
        } catch (error) {
            console.error("Error fetching metrics:", error);
            setMetrics((prev) => ({ ...prev, loading: false }));
        }
    }, [user?.id]);

    useEffect(() => {
        if (user) {
            fetchMetrics();

            // Configurar subscriptions para atualização em tempo real
            const dealsChannel = supabase
                .channel("deals-changes")
                .on(
                    "postgres_changes",
                    {
                        event: "*",
                        schema: "public",
                        table: "deals",
                        filter: `user_id=eq.${user.id}`,
                    },
                    () => {
                        console.log("Deals changed, refreshing metrics");
                        fetchMetrics();
                    }
                )
                .subscribe();

            const contactsChannel = supabase
                .channel("contacts-changes")
                .on(
                    "postgres_changes",
                    {
                        event: "*",
                        schema: "public",
                        table: "contacts",
                        filter: `user_id=eq.${user.id}`,
                    },
                    () => {
                        console.log("Contacts changed, refreshing metrics");
                        fetchMetrics();
                    }
                )
                .subscribe();

            return () => {
                dealsChannel.unsubscribe();
                contactsChannel.unsubscribe();
            };
        }
    }, [user, fetchMetrics]);

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL",
        }).format(value);
    };

    if (showOnboarding) {
        return <EvolutionOnboarding onComplete={handleOnboardingComplete} />;
    }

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
                            <MessageCircle className="w-4 h-4 flex-shrink-0" />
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
                            title={sidebarCollapsed ? "Analytics" : ""}
                        >
                            <BarChart3 className="w-4 h-4 flex-shrink-0" />
                            {!sidebarCollapsed && (
                                <span className="ml-2">Analytics</span>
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
                                <Button variant="outline" size="icon">
                                    <Bell className="w-4 h-4" />
                                </Button>

                                <Link to="/evolution-settings">
                                    <Button variant="outline" size="sm">
                                        <Smartphone className="w-4 h-4 mr-2" />
                                        Configurar WhatsApp
                                    </Button>
                                </Link>

                                <Link to="/whatsapp-test">
                                    <Button variant="outline" size="sm">
                                        <TestTube2 className="w-4 h-4 mr-2" />
                                        Teste WhatsApp
                                    </Button>
                                </Link>
                            </div>
                        </div>
                    </div>
                </header>

                {/* Main Content */}
                <main className="flex-1 p-6 overflow-auto">
                    {activeTab === "pipeline" && (
                        <div className="space-y-6 min-w-0">
                            <div className="flex items-center justify-between flex-wrap gap-4">
                                <div className="min-w-0">
                                    <h2 className="text-3xl font-bold tracking-tight">
                                        Pipeline de Vendas
                                    </h2>
                                    <p className="text-muted-foreground">
                                        Gerencie seus leads e acompanhe o
                                        progresso dos seus negócios
                                    </p>
                                </div>
                                <div className="flex items-center space-x-2 flex-shrink-0">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={fetchMetrics}
                                        disabled={metrics.loading}
                                    >
                                        <RefreshCw
                                            className={`w-4 h-4 mr-2 ${
                                                metrics.loading
                                                    ? "animate-spin"
                                                    : ""
                                            }`}
                                        />
                                        Atualizar
                                    </Button>
                                    <Button variant="outline" size="sm">
                                        <Filter className="w-4 h-4 mr-2" />
                                        Filtrar
                                    </Button>
                                    <Button variant="outline" size="sm">
                                        <Calendar className="w-4 h-4 mr-2" />
                                        Período
                                    </Button>
                                </div>
                            </div>

                            {/* Stats Cards */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 min-w-0">
                                <Card>
                                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                        <CardTitle className="text-sm font-medium">
                                            Total de Leads
                                        </CardTitle>
                                        <Users className="h-4 w-4 text-muted-foreground" />
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-2xl font-bold text-blue-600">
                                            {metrics.loading ? (
                                                <div className="animate-pulse bg-muted h-8 w-16 rounded"></div>
                                            ) : (
                                                <span className="animate-in fade-in duration-500">
                                                    {metrics.totalLeads}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            {metrics.totalLeads === 0
                                                ? "Conecte o WhatsApp para começar"
                                                : "Contatos únicos no sistema"}
                                        </p>
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                        <CardTitle className="text-sm font-medium">
                                            Valor Total
                                        </CardTitle>
                                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-2xl font-bold text-green-600">
                                            {metrics.loading ? (
                                                <div className="animate-pulse bg-muted h-8 w-24 rounded"></div>
                                            ) : (
                                                <span className="animate-in fade-in duration-500">
                                                    {formatCurrency(
                                                        metrics.totalValue
                                                    )}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            {metrics.totalValue === 0
                                                ? "Em negociação"
                                                : "Valor total do pipeline"}
                                        </p>
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                        <CardTitle className="text-sm font-medium">
                                            Taxa de Conversão
                                        </CardTitle>
                                        <BarChart3 className="h-4 w-4 text-muted-foreground" />
                                    </CardHeader>
                                    <CardContent>
                                        <div
                                            className={`text-2xl font-bold ${
                                                metrics.conversionRate >= 50
                                                    ? "text-green-600"
                                                    : metrics.conversionRate >=
                                                      25
                                                    ? "text-yellow-600"
                                                    : "text-red-600"
                                            }`}
                                        >
                                            {metrics.loading ? (
                                                <div className="animate-pulse bg-muted h-8 w-12 rounded"></div>
                                            ) : (
                                                <span className="animate-in fade-in duration-500">
                                                    {metrics.conversionRate}%
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            Últimos 30 dias
                                        </p>
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                        <CardTitle className="text-sm font-medium">
                                            Procedimentos
                                        </CardTitle>
                                        <Calendar className="h-4 w-4 text-muted-foreground" />
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-2xl font-bold text-purple-600">
                                            {metrics.loading ? (
                                                <div className="animate-pulse bg-muted h-8 w-8 rounded"></div>
                                            ) : (
                                                <span className="animate-in fade-in duration-500">
                                                    {metrics.procedures}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            Este mês
                                        </p>
                                    </CardContent>
                                </Card>
                            </div>

                            <div className="min-w-0">
                                <KanbanBoard />
                            </div>
                        </div>
                    )}

                    {activeTab === "contacts" && (
                        <div className="space-y-6 min-w-0">
                            <div>
                                <h2 className="text-3xl font-bold tracking-tight">
                                    Gerenciar Contatos
                                </h2>
                                <p className="text-muted-foreground">
                                    Visualize e gerencie todos os seus contatos
                                    e leads
                                </p>
                            </div>

                            <div className="flex items-center justify-between flex-wrap gap-4">
                                <div className="flex items-center space-x-2">
                                    <div className="relative">
                                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                        <Input
                                            placeholder="Buscar contatos..."
                                            className="pl-10 w-64"
                                        />
                                    </div>
                                    <Button variant="outline" size="sm">
                                        <Filter className="w-4 h-4 mr-2" />
                                        Filtrar
                                    </Button>
                                </div>
                                <Button variant="default" size="sm">
                                    <Plus className="w-4 h-4 mr-2" />
                                    Novo Contato
                                </Button>
                            </div>

                            <div className="text-center py-12">
                                <UserCheck className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                                <h3 className="text-2xl font-bold mb-2">
                                    Lista de Contatos
                                </h3>
                                <p className="text-muted-foreground">
                                    Interface de gerenciamento de contatos será
                                    implementada em breve.
                                </p>
                            </div>
                        </div>
                    )}

                    {activeTab === "tags" && (
                        <div className="space-y-6 min-w-0">
                            <div>
                                <h2 className="text-3xl font-bold tracking-tight">
                                    Gerenciar Tags
                                </h2>
                                <p className="text-muted-foreground">
                                    Organize seus contatos e conversas com tags
                                    personalizadas
                                </p>
                            </div>

                            <div className="flex items-center justify-between flex-wrap gap-4">
                                <div className="flex items-center space-x-2">
                                    <div className="relative">
                                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                        <Input
                                            placeholder="Buscar tags..."
                                            className="pl-10 w-64"
                                        />
                                    </div>
                                </div>
                                <Button variant="default" size="sm">
                                    <Plus className="w-4 h-4 mr-2" />
                                    Nova Tag
                                </Button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                                <Card>
                                    <CardHeader className="pb-3">
                                        <CardTitle className="flex items-center justify-between">
                                            <div className="flex items-center">
                                                <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
                                                <span>Lead Quente</span>
                                            </div>
                                            <Badge variant="secondary">
                                                12
                                            </Badge>
                                        </CardTitle>
                                    </CardHeader>
                                </Card>
                                <Card>
                                    <CardHeader className="pb-3">
                                        <CardTitle className="flex items-center justify-between">
                                            <div className="flex items-center">
                                                <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                                                <span>Cliente</span>
                                            </div>
                                            <Badge variant="secondary">8</Badge>
                                        </CardTitle>
                                    </CardHeader>
                                </Card>
                                <Card>
                                    <CardHeader className="pb-3">
                                        <CardTitle className="flex items-center justify-between">
                                            <div className="flex items-center">
                                                <div className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></div>
                                                <span>Follow-up</span>
                                            </div>
                                            <Badge variant="secondary">5</Badge>
                                        </CardTitle>
                                    </CardHeader>
                                </Card>
                            </div>

                            <div className="text-center py-8">
                                <Tags className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                                <p className="text-muted-foreground text-sm">
                                    Sistema completo de tags será implementado
                                    em breve.
                                </p>
                            </div>
                        </div>
                    )}

                    {activeTab === "quick-responses" && (
                        <div className="space-y-6 min-w-0">
                            <div>
                                <h2 className="text-3xl font-bold tracking-tight">
                                    Respostas Rápidas
                                </h2>
                                <p className="text-muted-foreground">
                                    Crie e gerencie templates de mensagens para
                                    agilizar o atendimento
                                </p>
                            </div>

                            <div className="flex items-center justify-between flex-wrap gap-4">
                                <div className="flex items-center space-x-2">
                                    <div className="relative">
                                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                        <Input
                                            placeholder="Buscar respostas..."
                                            className="pl-10 w-64"
                                        />
                                    </div>
                                    <Button variant="outline" size="sm">
                                        <Filter className="w-4 h-4 mr-2" />
                                        Categorias
                                    </Button>
                                </div>
                                <Button variant="default" size="sm">
                                    <Plus className="w-4 h-4 mr-2" />
                                    Nova Resposta
                                </Button>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center justify-between">
                                            <span className="text-base">
                                                Boas-vindas
                                            </span>
                                            <Badge variant="outline">
                                                Saudação
                                            </Badge>
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <p className="text-sm text-muted-foreground mb-3">
                                            Olá! 👋 Seja bem-vindo(a) à nossa
                                            clínica. Como posso ajudá-lo(a)
                                            hoje?
                                        </p>
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs text-muted-foreground">
                                                Usado 24 vezes
                                            </span>
                                            <div className="flex space-x-1">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                >
                                                    Editar
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                >
                                                    Usar
                                                </Button>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center justify-between">
                                            <span className="text-base">
                                                Agendamento
                                            </span>
                                            <Badge variant="outline">
                                                Consulta
                                            </Badge>
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <p className="text-sm text-muted-foreground mb-3">
                                            Para agendar uma consulta, preciso
                                            de algumas informações...
                                        </p>
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs text-muted-foreground">
                                                Usado 18 vezes
                                            </span>
                                            <div className="flex space-x-1">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                >
                                                    Editar
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                >
                                                    Usar
                                                </Button>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center justify-between">
                                            <span className="text-base">
                                                Preços
                                            </span>
                                            <Badge variant="outline">
                                                Informação
                                            </Badge>
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <p className="text-sm text-muted-foreground mb-3">
                                            Nossos procedimentos têm preços que
                                            variam conforme...
                                        </p>
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs text-muted-foreground">
                                                Usado 31 vezes
                                            </span>
                                            <div className="flex space-x-1">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                >
                                                    Editar
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                >
                                                    Usar
                                                </Button>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center justify-between">
                                            <span className="text-base">
                                                Horário de Funcionamento
                                            </span>
                                            <Badge variant="outline">
                                                Informação
                                            </Badge>
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <p className="text-sm text-muted-foreground mb-3">
                                            Funcionamos de segunda a sexta das
                                            8h às 18h...
                                        </p>
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs text-muted-foreground">
                                                Usado 15 vezes
                                            </span>
                                            <div className="flex space-x-1">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                >
                                                    Editar
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                >
                                                    Usar
                                                </Button>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>
                        </div>
                    )}

                    {activeTab === "analytics" && (
                        <div className="space-y-6 min-w-0">
                            <div className="text-center py-12">
                                <BarChart3 className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                                <h3 className="text-2xl font-bold mb-2">
                                    Analytics em Breve
                                </h3>
                                <p className="text-muted-foreground">
                                    Dashboards detalhados com métricas de
                                    vendas, conversões e performance estarão
                                    disponíveis em breve.
                                </p>
                            </div>
                        </div>
                    )}

                    {activeTab === "settings" && (
                        <div className="space-y-6 min-w-0">
                            <div className="text-center py-12">
                                <Settings className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                                <h3 className="text-2xl font-bold mb-2">
                                    Configurações
                                </h3>
                                <p className="text-muted-foreground">
                                    Painel de configurações será implementado em
                                    breve.
                                </p>
                            </div>
                        </div>
                    )}

                    {activeTab === "help" && (
                        <div className="space-y-6 min-w-0">
                            <div>
                                <h2 className="text-3xl font-bold tracking-tight">
                                    Central de Ajuda
                                </h2>
                                <p className="text-muted-foreground">
                                    Encontre respostas para suas dúvidas e
                                    aprenda a usar o HighClinic
                                </p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 min-w-0">
                                <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                                    <CardHeader>
                                        <CardTitle className="flex items-center">
                                            <Users className="w-5 h-5 text-primary mr-2" />
                                            Primeiros Passos
                                        </CardTitle>
                                        <CardDescription>
                                            Como começar a usar o HighClinic
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <ul className="space-y-2 text-sm">
                                            <li>
                                                • Conectar WhatsApp Business
                                            </li>
                                            <li>
                                                • Configurar perfil da clínica
                                            </li>
                                            <li>
                                                • Importar contatos existentes
                                            </li>
                                            <li>
                                                • Criar primeiro funil de vendas
                                            </li>
                                        </ul>
                                    </CardContent>
                                </Card>

                                <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                                    <CardHeader>
                                        <CardTitle className="flex items-center">
                                            <MessageSquare className="w-5 h-5 text-primary mr-2" />
                                            WhatsApp
                                        </CardTitle>
                                        <CardDescription>
                                            Integração e automações
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <ul className="space-y-2 text-sm">
                                            <li>• Configurar webhook</li>
                                            <li>• Mensagens automáticas</li>
                                            <li>• Templates de mensagens</li>
                                            <li>• Chatbot inteligente</li>
                                        </ul>
                                    </CardContent>
                                </Card>

                                <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                                    <CardHeader>
                                        <CardTitle className="flex items-center">
                                            <TrendingUp className="w-5 h-5 text-primary mr-2" />
                                            Vendas & CRM
                                        </CardTitle>
                                        <CardDescription>
                                            Gestão de leads e negociações
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <ul className="space-y-2 text-sm">
                                            <li>
                                                • Organizar leads por status
                                            </li>
                                            <li>• Acompanhar negociações</li>
                                            <li>• Relatórios de performance</li>
                                            <li>• Metas e conversões</li>
                                        </ul>
                                    </CardContent>
                                </Card>

                                <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                                    <CardHeader>
                                        <CardTitle className="flex items-center">
                                            <BarChart3 className="w-5 h-5 text-primary mr-2" />
                                            Relatórios
                                        </CardTitle>
                                        <CardDescription>
                                            Analytics e métricas importantes
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <ul className="space-y-2 text-sm">
                                            <li>• Dashboards personalizados</li>
                                            <li>• Métricas de conversão</li>
                                            <li>• Análise de funil</li>
                                            <li>• ROI por campanha</li>
                                        </ul>
                                    </CardContent>
                                </Card>

                                <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                                    <CardHeader>
                                        <CardTitle className="flex items-center">
                                            <Settings className="w-5 h-5 text-primary mr-2" />
                                            Configurações
                                        </CardTitle>
                                        <CardDescription>
                                            Personalização e ajustes
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <ul className="space-y-2 text-sm">
                                            <li>• Perfil da empresa</li>
                                            <li>• Usuários e permissões</li>
                                            <li>• Integrações externas</li>
                                            <li>• Backup e segurança</li>
                                        </ul>
                                    </CardContent>
                                </Card>

                                <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                                    <CardHeader>
                                        <CardTitle className="flex items-center">
                                            <HelpCircle className="w-5 h-5 text-primary mr-2" />
                                            Suporte
                                        </CardTitle>
                                        <CardDescription>
                                            Precisa de ajuda personalizada?
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="space-y-3">
                                            <Button
                                                variant="outline"
                                                className="w-full justify-start"
                                                size="sm"
                                            >
                                                <MessageSquare className="w-4 h-4 mr-2" />
                                                Chat ao vivo
                                            </Button>
                                            <Button
                                                variant="outline"
                                                className="w-full justify-start"
                                                size="sm"
                                            >
                                                <Bell className="w-4 h-4 mr-2" />
                                                Abrir ticket
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
};
