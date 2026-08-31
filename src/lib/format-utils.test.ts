import { describe, it, expect } from "vitest";
import {
    formatCurrency,
    getInitials,
    formatFileSize,
    formatDuration,
    getMediaType,
} from "./format-utils";

// O Intl usa espaco nao separavel (U+00A0) entre "R$" e o numero.
const nbsp = " ";

describe("formatCurrency", () => {
    it("formata valor inteiro no padrao brasileiro", () => {
        expect(formatCurrency(1500)).toBe(`R$${nbsp}1.500,00`);
    });

    it("formata valor com centavos", () => {
        expect(formatCurrency(1234.56)).toBe(`R$${nbsp}1.234,56`);
    });

    it("usa ponto como separador de milhar e virgula como decimal", () => {
        expect(formatCurrency(1000000.5)).toBe(`R$${nbsp}1.000.000,50`);
    });

    it("arredonda para duas casas decimais", () => {
        expect(formatCurrency(10.999)).toBe(`R$${nbsp}11,00`);
        expect(formatCurrency(10.994)).toBe(`R$${nbsp}10,99`);
    });

    it("formata zero como R$ 0,00", () => {
        expect(formatCurrency(0)).toBe(`R$${nbsp}0,00`);
    });

    it("trata null e undefined como zero", () => {
        expect(formatCurrency(null)).toBe(`R$${nbsp}0,00`);
        expect(formatCurrency(undefined)).toBe(`R$${nbsp}0,00`);
    });

    it("formata valor negativo", () => {
        expect(formatCurrency(-50)).toBe(`-R$${nbsp}50,00`);
    });
});

describe("getInitials", () => {
    it("extrai as iniciais de nome e sobrenome", () => {
        expect(getInitials("Maria Silva")).toBe("MS");
    });

    it("limita a duas iniciais em nomes compostos", () => {
        expect(getInitials("Ana Paula Silva Santos")).toBe("AP");
    });

    it("retorna uma unica inicial para nome sem sobrenome", () => {
        expect(getInitials("Carlos")).toBe("C");
    });

    it("converte para maiuscula", () => {
        expect(getInitials("joão santos")).toBe("JS");
    });

    it("ignora espacos extras entre e ao redor dos nomes", () => {
        expect(getInitials("  Maria   Silva  ")).toBe("MS");
    });

    it('retorna "?" quando nao ha nome nem numero de fallback', () => {
        expect(getInitials(null)).toBe("?");
        expect(getInitials(undefined)).toBe("?");
        expect(getInitials("")).toBe("?");
        expect(getInitials("   ")).toBe("?");
    });

    it("usa os dois ultimos digitos do numero quando nao ha nome", () => {
        expect(getInitials(null, "5511987654321")).toBe("21");
        expect(getInitials("", "5511987654321")).toBe("21");
    });

    it("prefere o nome ao numero quando ambos existem", () => {
        expect(getInitials("Maria Silva", "5511987654321")).toBe("MS");
    });
});

describe("formatFileSize", () => {
    it('formata zero como "0 Bytes"', () => {
        expect(formatFileSize(0)).toBe("0 Bytes");
    });

    it("formata bytes", () => {
        expect(formatFileSize(512)).toBe("512 Bytes");
    });

    it("formata kilobytes", () => {
        expect(formatFileSize(1024)).toBe("1 KB");
        expect(formatFileSize(1536)).toBe("1.5 KB");
    });

    it("formata megabytes", () => {
        expect(formatFileSize(1048576)).toBe("1 MB");
        expect(formatFileSize(5242880)).toBe("5 MB");
    });

    it("formata gigabytes", () => {
        expect(formatFileSize(1073741824)).toBe("1 GB");
    });

    it("limita a duas casas decimais e remove zeros a direita", () => {
        expect(formatFileSize(1234567)).toBe("1.18 MB");
    });
});

describe("formatDuration", () => {
    it("formata segundos abaixo de um minuto", () => {
        expect(formatDuration(45)).toBe("0:45");
    });

    it("aplica zero a esquerda nos segundos", () => {
        expect(formatDuration(65)).toBe("1:05");
        expect(formatDuration(9)).toBe("0:09");
    });

    it("formata minutos exatos", () => {
        expect(formatDuration(60)).toBe("1:00");
        expect(formatDuration(120)).toBe("2:00");
    });

    it("nao limita a duracao a uma hora", () => {
        expect(formatDuration(3661)).toBe("61:01");
    });

    it("trunca fracoes de segundo", () => {
        expect(formatDuration(45.9)).toBe("0:45");
    });

    it('retorna "0:00" para zero, negativo, Infinity e NaN', () => {
        expect(formatDuration(0)).toBe("0:00");
        expect(formatDuration(-5)).toBe("0:00");
        expect(formatDuration(Infinity)).toBe("0:00");
        expect(formatDuration(NaN)).toBe("0:00");
    });
});

describe("getMediaType", () => {
    it("classifica imagens", () => {
        expect(getMediaType("image/jpeg")).toBe("image");
        expect(getMediaType("image/png")).toBe("image");
        expect(getMediaType("image/webp")).toBe("image");
    });

    it("classifica videos", () => {
        expect(getMediaType("video/mp4")).toBe("video");
        expect(getMediaType("video/webm")).toBe("video");
    });

    it("classifica audios", () => {
        expect(getMediaType("audio/mpeg")).toBe("audio");
        expect(getMediaType("audio/ogg; codecs=opus")).toBe("audio");
    });

    it('classifica qualquer outro tipo como "document"', () => {
        expect(getMediaType("application/pdf")).toBe("document");
        expect(getMediaType("text/plain")).toBe("document");
        expect(getMediaType("application/octet-stream")).toBe("document");
    });

    it('trata MIME vazio como "document"', () => {
        expect(getMediaType("")).toBe("document");
    });
});
