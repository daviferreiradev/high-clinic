import { describe, it, expect } from "vitest";
import { formatLocalDateTime, parseLocalDateTime } from "./date-time-utils";

// Todas as datas sao construidas com o construtor de horario LOCAL
// (new Date(ano, mes, dia, ...)), e formatLocalDateTime tambem le em horario
// local. Assim os testes valem em qualquer fuso, sem depender de TZ.

describe("formatLocalDateTime", () => {
    it("formata uma data completa no padrao do banco", () => {
        const date = new Date(2025, 8, 3, 14, 30, 45); // 03/09/2025 14:30:45
        expect(formatLocalDateTime(date)).toBe("2025-09-03 14:30:45");
    });

    it("aplica zero a esquerda em mes e dia", () => {
        const date = new Date(2025, 0, 5, 9, 3, 7); // 05/01/2025 09:03:07
        expect(formatLocalDateTime(date)).toBe("2025-01-05 09:03:07");
    });

    it("formata meia-noite como 00:00:00", () => {
        const date = new Date(2025, 5, 15, 0, 0, 0);
        expect(formatLocalDateTime(date)).toBe("2025-06-15 00:00:00");
    });

    it("formata o ultimo segundo do dia", () => {
        const date = new Date(2025, 11, 31, 23, 59, 59);
        expect(formatLocalDateTime(date)).toBe("2025-12-31 23:59:59");
    });

    it("converte o mes de base zero do JS para base um", () => {
        // Dezembro e o mes 11 no JS, mas deve sair como 12
        expect(formatLocalDateTime(new Date(2025, 11, 1, 12, 0, 0))).toContain(
            "2025-12-01"
        );
        // Janeiro e o mes 0, deve sair como 01
        expect(formatLocalDateTime(new Date(2025, 0, 1, 12, 0, 0))).toContain(
            "2025-01-01"
        );
    });

    it("nao inclui indicador de timezone", () => {
        const result = formatLocalDateTime(new Date(2025, 8, 3, 14, 30, 45));

        expect(result).not.toContain("Z");
        expect(result).not.toContain("T");
        expect(result).not.toContain("+");
    });

    it("lida com ano bissexto", () => {
        const date = new Date(2024, 1, 29, 10, 0, 0); // 29/02/2024
        expect(formatLocalDateTime(date)).toBe("2024-02-29 10:00:00");
    });
});

describe("parseLocalDateTime", () => {
    it("faz round-trip preservando o horario local", () => {
        const original = new Date(2025, 8, 3, 14, 30, 45);
        const roundTripped = parseLocalDateTime(formatLocalDateTime(original));

        expect(formatLocalDateTime(roundTripped)).toBe(
            formatLocalDateTime(original)
        );
    });

    it("le cada componente da string como horario local", () => {
        const parsed = parseLocalDateTime("2025-09-03 14:30:45");

        expect(parsed.getFullYear()).toBe(2025);
        expect(parsed.getMonth()).toBe(8); // setembro, base zero
        expect(parsed.getDate()).toBe(3);
        expect(parsed.getHours()).toBe(14);
        expect(parsed.getMinutes()).toBe(30);
        expect(parsed.getSeconds()).toBe(45);
    });

    it("retorna Invalid Date para string sem sentido", () => {
        expect(Number.isNaN(parseLocalDateTime("nao e data").getTime())).toBe(
            true
        );
    });
});
