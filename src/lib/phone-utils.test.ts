import { describe, it, expect } from "vitest";
import {
    formatPhoneNumber,
    cleanPhoneNumber,
    isValidBrazilianPhone,
} from "./phone-utils";

describe("formatPhoneNumber", () => {
    it("formata 13 digitos (55 + DDD + 9 digitos) no padrao completo", () => {
        expect(formatPhoneNumber("5511987654321")).toBe("+55 (11) 98765-4321");
    });

    it("formata 11 digitos (DDD + 9 digitos) adicionando o +55", () => {
        expect(formatPhoneNumber("11987654321")).toBe("+55 (11) 98765-4321");
    });

    it("injeta o 9 em numeros de 12 digitos (55 + DDD + 8 digitos)", () => {
        // Numero antigo sem o nono digito: 55 + 11 + 87654321
        expect(formatPhoneNumber("551187654321")).toBe("+55 (11) 98765-4321");
    });

    it("injeta o 9 em numeros de 10 digitos (DDD + 8 digitos)", () => {
        expect(formatPhoneNumber("1187654321")).toBe("+55 (11) 98765-4321");
    });

    it("ignora mascara ja aplicada e reformata a partir dos digitos", () => {
        expect(formatPhoneNumber("+55 (11) 98765-4321")).toBe(
            "+55 (11) 98765-4321"
        );
        expect(formatPhoneNumber("(11) 98765-4321")).toBe(
            "+55 (11) 98765-4321"
        );
    });

    it("preserva DDDs diferentes de Sao Paulo", () => {
        expect(formatPhoneNumber("5521999887766")).toBe("+55 (21) 99988-7766");
        expect(formatPhoneNumber("5585988776655")).toBe("+55 (85) 98877-6655");
    });

    it("retorna string vazia para entrada vazia", () => {
        expect(formatPhoneNumber("")).toBe("");
    });

    it("retorna a entrada original quando nao bate com nenhum formato conhecido", () => {
        expect(formatPhoneNumber("123")).toBe("123");
        expect(formatPhoneNumber("12345678901234")).toBe("12345678901234");
        expect(formatPhoneNumber("abc")).toBe("abc");
    });

    it("nao aplica o formato de 13 digitos quando nao comeca com 55", () => {
        // 13 digitos que nao sao brasileiros caem no retorno original
        expect(formatPhoneNumber("1234567890123")).toBe("1234567890123");
    });

    it("nao aplica o formato de 12 digitos quando nao comeca com 55", () => {
        expect(formatPhoneNumber("123456789012")).toBe("123456789012");
    });
});

describe("cleanPhoneNumber", () => {
    it("remove parenteses, espacos, hifen e o sinal de mais", () => {
        expect(cleanPhoneNumber("+55 (11) 98765-4321")).toBe("5511987654321");
    });

    it("mantem uma string ja limpa intacta", () => {
        expect(cleanPhoneNumber("5511987654321")).toBe("5511987654321");
    });

    it("retorna string vazia quando nao ha nenhum digito", () => {
        expect(cleanPhoneNumber("abc-def")).toBe("");
        expect(cleanPhoneNumber("")).toBe("");
    });
});

describe("isValidBrazilianPhone", () => {
    it("aceita numeros de 10 a 13 digitos", () => {
        expect(isValidBrazilianPhone("1187654321")).toBe(true); // 10
        expect(isValidBrazilianPhone("11987654321")).toBe(true); // 11
        expect(isValidBrazilianPhone("551187654321")).toBe(true); // 12
        expect(isValidBrazilianPhone("5511987654321")).toBe(true); // 13
    });

    it("rejeita menos de 10 digitos", () => {
        expect(isValidBrazilianPhone("118765432")).toBe(false); // 9
        expect(isValidBrazilianPhone("")).toBe(false);
    });

    it("rejeita mais de 13 digitos", () => {
        expect(isValidBrazilianPhone("55119876543210")).toBe(false); // 14
    });

    it("exige prefixo 55 quando o numero tem 12 ou 13 digitos", () => {
        expect(isValidBrazilianPhone("441187654321")).toBe(false); // 12, prefixo errado
        expect(isValidBrazilianPhone("4411987654321")).toBe(false); // 13, prefixo errado
    });

    it("valida a partir dos digitos, ignorando a mascara", () => {
        expect(isValidBrazilianPhone("+55 (11) 98765-4321")).toBe(true);
        expect(isValidBrazilianPhone("(11) 9876-543")).toBe(false);
    });

    // Limitacao conhecida, documentada de proposito: a funcao so checa
    // tamanho e prefixo de pais. Nao valida se o DDD existe de verdade.
    it("aceita DDD inexistente (limitacao conhecida)", () => {
        expect(isValidBrazilianPhone("0000000000")).toBe(true);
        expect(isValidBrazilianPhone("1234567890")).toBe(true);
    });
});
