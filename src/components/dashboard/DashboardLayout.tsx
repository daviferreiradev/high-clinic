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
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { KanbanBoard } from "./KanbanBoard";
import { WhatsAppOnboarding } from "./WhatsAppOnboarding";
import { ConversationsList } from "@/components/chat/ConversationsList";
import { RealtimeNotifications } from "@/components/chat/RealtimeNotifications";
import { Link } from "react-router-dom";

export const DashboardLayout = () => {
    const { user, signOut } = useAuth();
    const [activeTab, setActiveTab] = useState<
        "pipeline" | "messages" | "analytics" | "settings"
    >("pipeline");
    const [showOnboarding, setShowOnboarding] = useState(false);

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
        return <WhatsAppOnboarding onComplete={handleOnboardingComplete} />;
    }

    return (
        <div className="min-h-screen bg-gradient-background">
            {/* Header */}
            <header className="bg-card border-b border-border shadow-sm">
                <div className="px-6 py-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-6">
                            <div className="flex items-center space-x-2">
                                <MessageSquare className="w-6 h-8 text-secondary" />
                                <h1 className="text-2xl font-bold">
                                    <span className="gradient-text">
                                        Harmoniza
                                    </span>
                                </h1>
                            </div>

                            <nav className="hidden md:flex space-x-1">
                                <Button
                                    variant={
                                        activeTab === "pipeline"
                                            ? "default"
                                            : "ghost"
                                    }
                                    onClick={() => setActiveTab("pipeline")}
                                    className="relative"
                                >
                                    <Users className="w-4 h-4 mr-2" />
                                    Pipeline
                                </Button>
                                <Button
                                    variant={
                                        activeTab === "messages"
                                            ? "default"
                                            : "ghost"
                                    }
                                    onClick={() => setActiveTab("messages")}
                                    className="relative"
                                >
                                    <MessageSquare className="w-4 h-4 mr-2" />
                                    Conversas
                                    <RealtimeNotifications />
                                </Button>
                                <Button
                                    variant={
                                        activeTab === "analytics"
                                            ? "default"
                                            : "ghost"
                                    }
                                    onClick={() => setActiveTab("analytics")}
                                >
                                    <BarChart3 className="w-4 h-4 mr-2" />
                                    Analytics
                                </Button>
                                <Button
                                    variant={
                                        activeTab === "settings"
                                            ? "default"
                                            : "ghost"
                                    }
                                    onClick={() => setActiveTab("settings")}
                                >
                                    <Settings className="w-4 h-4 mr-2" />
                                    Configurações
                                </Button>
                            </nav>
                        </div>

                        <div className="flex items-center space-x-4">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <Input
                                    placeholder="Buscar leads, conversas..."
                                    className="pl-10 w-80 hidden lg:block"
                                />
                            </div>

                            <Button variant="outline" size="icon">
                                <Bell className="w-4 h-4" />
                            </Button>

                            <Link to="/whatsapp-test">
                                <Button variant="outline" size="sm">
                                    <TestTube2 className="w-4 h-4 mr-2" />
                                    Teste WhatsApp
                                </Button>
                            </Link>

                            <div className="flex items-center space-x-2">
                                <Avatar className="w-8 h-8">
                                    <AvatarImage
                                        src={user?.user_metadata?.avatar_url}
                                    />
                                    <AvatarFallback className="bg-secondary text-secondary-foreground">
                                        {getUserInitials(
                                            user?.user_metadata?.full_name ||
                                                user?.email ||
                                                "U"
                                        )}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="hidden md:block">
                                    <p className="text-sm font-medium">
                                        {user?.user_metadata?.full_name ||
                                            "Usuário"}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {user?.user_metadata?.clinic_name ||
                                            "Clínica"}
                                    </p>
                                </div>
                            </div>

                            <Button
                                variant="outline"
                                size="icon"
                                onClick={signOut}
                            >
                                <LogOut className="w-4 h-4" />
                            </Button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 p-6">
                {activeTab === "pipeline" && (
                    <div className="space-y-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-3xl font-bold tracking-tight">
                                    Pipeline de Vendas
                                </h2>
                                <p className="text-muted-foreground">
                                    Gerencie seus leads e acompanhe o progresso
                                    dos seus negócios
                                </p>
                            </div>
                            <div className="flex items-center space-x-2">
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
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
                                                : metrics.conversionRate >= 25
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

                        <KanbanBoard />
                    </div>
                )}

                {activeTab === "messages" && <ConversationsList />}

                {activeTab === "analytics" && (
                    <div className="space-y-6">
                        <div className="text-center py-12">
                            <BarChart3 className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                            <h3 className="text-2xl font-bold mb-2">
                                Analytics em Breve
                            </h3>
                            <p className="text-muted-foreground">
                                Dashboards detalhados com métricas de vendas,
                                conversões e performance estarão disponíveis em
                                breve.
                            </p>
                        </div>
                    </div>
                )}

                {activeTab === "settings" && (
                    <div className="space-y-6">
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
            </main>
        </div>
    );
};
