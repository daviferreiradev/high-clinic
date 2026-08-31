import { describe, it, expect } from "vitest";
import {
    getStatusLabel,
    getStatusColor,
    getValueColor,
    calculateDealMetrics,
    type DealMetricsInput,
} from "./deal-utils";

/** Cria um deal de teste, sobrescrevendo so o que o caso precisa. */
const deal = (over: Partial<DealMetricsInput> = {}): DealMetricsInput => ({
    value: 100,
    status: "open",
    created_at: "2025-06-15T10:00:00Z",
    ...over,
});

describe("getStatusLabel", () => {
    it("traduz os tres status conhecidos", () => {
        expect(getStatusLabel("won")).toBe("Ganho");
        expect(getStatusLabel("lost")).toBe("Perdido");
        expect(getStatusLabel("open")).toBe("Aberto");
    });

    it('usa "Aberto" para status desconhecido ou vazio', () => {
        expect(getStatusLabel("qualquer_coisa")).toBe("Aberto");
        expect(getStatusLabel("")).toBe("Aberto");
    });
});

describe("getStatusColor", () => {
    it("usa verde para ganho, vermelho para perdido e amarelo para aberto", () => {
        expect(getStatusColor("won")).toContain("green");
        expect(getStatusColor("lost")).toContain("red");
        expect(getStatusColor("open")).toContain("yellow");
    });

    it("cai no amarelo para status desconhecido", () => {
        expect(getStatusColor("invalido")).toContain("yellow");
    });
});

describe("getValueColor", () => {
    it("mapeia cada status para a cor do valor", () => {
        expect(getValueColor("won")).toBe("text-green-600");
        expect(getValueColor("lost")).toBe("text-red-600");
        expect(getValueColor("open")).toBe("text-yellow-600");
        expect(getValueColor("invalido")).toBe("text-yellow-600");
    });
});

describe("calculateDealMetrics", () => {
    const now = new Date(2025, 5, 20); // 20 de junho de 2025

    it("usa a contagem de contatos como total de leads", () => {
        const result = calculateDealMetrics([], 42, now);
        expect(result.totalLeads).toBe(42);
    });

    it("soma o valor de todas as negociacoes, independente do status", () => {
        const deals = [
            deal({ value: 100, status: "won" }),
            deal({ value: 250, status: "open" }),
            deal({ value: 50, status: "lost" }),
        ];

        expect(calculateDealMetrics(deals, 0, now).totalValue).toBe(400);
    });

    it("trata valor nulo como zero na soma", () => {
        const deals = [deal({ value: null }), deal({ value: 100 })];
        expect(calculateDealMetrics(deals, 0, now).totalValue).toBe(100);
    });

    it("calcula a taxa de conversao como percentual inteiro", () => {
        const deals = [
            deal({ status: "won" }),
            deal({ status: "won" }),
            deal({ status: "lost" }),
            deal({ status: "open" }),
        ];

        // 2 de 4 ganhos = 50%
        expect(calculateDealMetrics(deals, 0, now).conversionRate).toBe(50);
    });

    it("arredonda a taxa de conversao", () => {
        const deals = [
            deal({ status: "won" }),
            deal({ status: "lost" }),
            deal({ status: "lost" }),
        ];

        // 1/3 = 33,33% -> 33
        expect(calculateDealMetrics(deals, 0, now).conversionRate).toBe(33);
    });

    it("retorna 0% de conversao sem dividir por zero quando nao ha negociacoes", () => {
        const result = calculateDealMetrics([], 10, now);

        expect(result.conversionRate).toBe(0);
        expect(result.totalValue).toBe(0);
        expect(result.procedures).toBe(0);
    });

    it("retorna 100% quando todas as negociacoes foram ganhas", () => {
        const deals = [deal({ status: "won" }), deal({ status: "won" })];
        expect(calculateDealMetrics(deals, 0, now).conversionRate).toBe(100);
    });

    it("conta como procedimento apenas negociacoes ganhas do mes corrente", () => {
        const deals = [
            deal({ status: "won", created_at: "2025-06-10T10:00:00" }), // junho, ganho
            deal({ status: "won", created_at: "2025-06-18T10:00:00" }), // junho, ganho
            deal({ status: "open", created_at: "2025-06-12T10:00:00" }), // junho, aberto
            deal({ status: "won", created_at: "2025-05-28T10:00:00" }), // maio, ganho
        ];

        expect(calculateDealMetrics(deals, 0, now).procedures).toBe(2);
    });

    it("inclui negociacao criada exatamente no primeiro instante do mes", () => {
        const deals = [
            deal({ status: "won", created_at: "2025-06-01T00:00:00" }),
        ];

        expect(calculateDealMetrics(deals, 0, now).procedures).toBe(1);
    });

    it("exclui negociacao do ultimo instante do mes anterior", () => {
        const deals = [
            deal({ status: "won", created_at: "2025-05-31T23:59:59" }),
        ];

        expect(calculateDealMetrics(deals, 0, now).procedures).toBe(0);
    });

    it("recorta o mes corretamente na virada do ano", () => {
        const janeiro = new Date(2025, 0, 15);
        const deals = [
            deal({ status: "won", created_at: "2025-01-05T10:00:00" }),
            deal({ status: "won", created_at: "2024-12-28T10:00:00" }),
        ];

        expect(calculateDealMetrics(deals, 0, janeiro).procedures).toBe(1);
    });

    it("nao muta o array de negociacoes recebido", () => {
        const deals = [deal({ status: "won" }), deal({ status: "lost" })];
        const snapshot = JSON.parse(JSON.stringify(deals));

        calculateDealMetrics(deals, 0, now);

        expect(deals).toEqual(snapshot);
    });
});
