import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    RefreshCw,
    BarChart3,
    Users,
    TrendingUp,
    Calendar,
} from "lucide-react";

interface Metrics {
    totalLeads: number;
    totalValue: number;
    conversionRate: number;
    procedures: number;
    loading: boolean;
}

export const AnalyticsView = () => {
    const { user } = useAuth();

    // Estados para métricas
    const [metrics, setMetrics] = useState({
        totalLeads: 0,
        totalValue: 0,
        conversionRate: 0,
        procedures: 0,
        loading: true,
    });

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

            const newMetrics = {
                totalLeads,
                totalValue,
                conversionRate,
                procedures,
                loading: false,
            };

            setMetrics(newMetrics);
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

    return (
        <div className="space-y-6 min-w-0 p-8">
            <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="min-w-0">
                    <h2 className="text-2xl font-semibold tracking-tight mb-1">
                        Relatórios
                    </h2>
                    <p className="text-muted-foreground">
                        Acompanhe suas métricas de vendas e performance do
                        negócio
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
                                metrics.loading ? "animate-spin" : ""
                            }`}
                        />
                        Atualizar
                    </Button>
                </div>
            </div>

            {/* Métricas Principais */}
            <div className="space-y-6">
                <div>
                    <h3 className="text-lg font-semibold mb-4">
                        Métricas Principais
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 min-w-0">
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">
                                    Total de Leads
                                </CardTitle>
                                <Users className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-gray-600">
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
                                <div className="text-2xl font-bold text-gray-600">
                                    {metrics.loading ? (
                                        <div className="animate-pulse bg-muted h-8 w-24 rounded"></div>
                                    ) : (
                                        <span className="animate-in fade-in duration-500">
                                            {formatCurrency(metrics.totalValue)}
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
                                    className={`text-2xl font-bold text-gray-600`}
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
                                <div className="text-2xl font-bold text-gray-600">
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
                </div>

                {/* Espaço reservado para futuros gráficos e análises mais detalhadas */}
                <div>
                    <h3 className="text-lg font-semibold mb-4">
                        Análises Detalhadas
                    </h3>
                    <Card className="p-8">
                        <div className="text-center">
                            <BarChart3 className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                            <h4 className="text-xl font-semibold mb-2">
                                Gráficos e Análises em Breve
                            </h4>
                            <p className="text-muted-foreground">
                                Gráficos detalhados, análises de tendências e
                                relatórios avançados estarão disponíveis em
                                breve para uma visão ainda mais completa do seu
                                negócio.
                            </p>
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    );
};
