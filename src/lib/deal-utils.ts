/**
 * Logica de negocio de negociacoes (deals): rotulos de status e metricas
 * do dashboard.
 */

export type DealStatus = "open" | "won" | "lost";

/** Forma minima de um deal necessaria para calcular metricas. */
export interface DealMetricsInput {
    value: number | null;
    status: string;
    created_at: string;
}

export interface DealMetrics {
    totalLeads: number;
    totalValue: number;
    conversionRate: number;
    procedures: number;
}

/**
 * Rotulo em portugues para o status de uma negociacao.
 *
 * @param status - Status vindo do banco ("open" | "won" | "lost")
 * @returns Rotulo exibido na interface; status desconhecido cai em "Aberto"
 */
export const getStatusLabel = (status: string): string => {
    switch (status) {
        case "won":
            return "Ganho";
        case "lost":
            return "Perdido";
        default:
            return "Aberto";
    }
};

/**
 * Classes Tailwind do badge de status.
 *
 * @param status - Status vindo do banco
 * @returns Classes de cor; status desconhecido cai no amarelo de "Aberto"
 */
export const getStatusColor = (status: string): string => {
    switch (status) {
        case "won":
            return "bg-green-100 text-green-800 hover:bg-green-200";
        case "lost":
            return "bg-red-100 text-red-800 hover:bg-red-200";
        default:
            return "bg-yellow-100 text-yellow-800 hover:bg-yellow-200";
    }
};

/**
 * Cor do valor monetario conforme o status da negociacao.
 *
 * @param status - Status vindo do banco
 * @returns Classe Tailwind de cor do texto
 */
export const getValueColor = (status: string): string => {
    switch (status) {
        case "won":
            return "text-green-600";
        case "lost":
            return "text-red-600";
        default:
            return "text-yellow-600";
    }
};

/**
 * Calcula as metricas exibidas no dashboard de analytics.
 *
 * Recebe `now` por parametro (em vez de chamar new Date() internamente)
 * para que o corte de "procedimentos do mes" seja deterministico em teste.
 *
 * @param deals - Negociacoes do usuario
 * @param contactsCount - Total de contatos, usado como total de leads
 * @param now - Momento de referencia para o recorte mensal
 * @returns Valor total, taxa de conversao em % inteiro e procedimentos do mes
 */
export const calculateDealMetrics = (
    deals: DealMetricsInput[],
    contactsCount: number,
    now: Date = new Date()
): DealMetrics => {
    const totalValue = deals.reduce((sum, deal) => sum + (deal.value || 0), 0);

    const wonDeals = deals.filter((deal) => deal.status === "won").length;
    const totalDeals = deals.length;
    const conversionRate =
        totalDeals > 0 ? Math.round((wonDeals / totalDeals) * 100) : 0;

    // "Procedimentos" = negociacoes ganhas criadas no mes corrente.
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const procedures = deals.filter(
        (deal) =>
            deal.status === "won" &&
            new Date(deal.created_at) >= firstDayOfMonth
    ).length;

    return {
        totalLeads: contactsCount,
        totalValue,
        conversionRate,
        procedures,
    };
};
