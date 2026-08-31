import { describe, it, expect } from "vitest";
import {
    isValidEmail,
    validateContactForm,
    validateDealForm,
    isFormValid,
    normalizeWhatsAppNumber,
} from "./validation";

describe("isValidEmail", () => {
    it("aceita emails bem formados", () => {
        expect(isValidEmail("ana@email.com")).toBe(true);
        expect(isValidEmail("ana.paula+tag@sub.dominio.com.br")).toBe(true);
    });

    it("ignora espacos nas pontas", () => {
        expect(isValidEmail("  ana@email.com  ")).toBe(true);
    });

    it("rejeita emails sem arroba, sem dominio ou sem ponto", () => {
        expect(isValidEmail("anaemail.com")).toBe(false);
        expect(isValidEmail("ana@")).toBe(false);
        expect(isValidEmail("ana@email")).toBe(false);
        expect(isValidEmail("@email.com")).toBe(false);
    });

    it("rejeita email com espaco no meio e string vazia", () => {
        expect(isValidEmail("ana silva@email.com")).toBe(false);
        expect(isValidEmail("")).toBe(false);
    });
});

describe("validateContactForm", () => {
    const valid = {
        name: "Maria Silva",
        whatsapp_number: "11987654321",
        email: "maria@email.com",
    };

    it("nao acusa erro em formulario valido", () => {
        expect(isFormValid(validateContactForm(valid))).toBe(true);
    });

    it("exige nome", () => {
        const errors = validateContactForm({ ...valid, name: "" });
        expect(errors.name).toBe("Nome é obrigatório");
    });

    it("trata nome so de espacos como vazio", () => {
        const errors = validateContactForm({ ...valid, name: "   " });
        expect(errors.name).toBe("Nome é obrigatório");
    });

    it("exige WhatsApp", () => {
        const errors = validateContactForm({ ...valid, whatsapp_number: "" });
        expect(errors.whatsapp_number).toBe("WhatsApp é obrigatório");
    });

    it("rejeita WhatsApp com formato invalido", () => {
        const errors = validateContactForm({
            ...valid,
            whatsapp_number: "123",
        });
        expect(errors.whatsapp_number).toContain("inválido");
    });

    it("aceita WhatsApp com mascara", () => {
        const errors = validateContactForm({
            ...valid,
            whatsapp_number: "+55 (11) 98765-4321",
        });
        expect(errors.whatsapp_number).toBe("");
    });

    it("aceita email vazio, por ser opcional", () => {
        expect(validateContactForm({ ...valid, email: "" }).email).toBe("");
        expect(validateContactForm({ ...valid, email: undefined }).email).toBe(
            ""
        );
    });

    it("rejeita email preenchido com formato invalido", () => {
        const errors = validateContactForm({ ...valid, email: "invalido" });
        expect(errors.email).toBe("Email inválido");
    });

    it("acusa varios erros de uma vez", () => {
        const errors = validateContactForm({
            name: "",
            whatsapp_number: "",
            email: "invalido",
        });

        expect(errors.name).toBeTruthy();
        expect(errors.whatsapp_number).toBeTruthy();
        expect(errors.email).toBeTruthy();
        expect(isFormValid(errors)).toBe(false);
    });
});

describe("validateDealForm", () => {
    const valid = { title: "Harmonização facial", contact_id: "abc-123" };

    it("nao acusa erro em formulario valido", () => {
        expect(validateDealForm(valid)).toEqual({});
    });

    it("exige titulo", () => {
        expect(validateDealForm({ ...valid, title: "  " }).title).toBe(
            "Título é obrigatório"
        );
    });

    it("exige contato", () => {
        expect(validateDealForm({ ...valid, contact_id: "" }).contact_id).toBe(
            "Contato é obrigatório"
        );
    });

    it("aceita valor numerico valido", () => {
        expect(validateDealForm({ ...valid, value: "1500" }).value).toBe(
            undefined
        );
        expect(validateDealForm({ ...valid, value: "1500.50" }).value).toBe(
            undefined
        );
    });

    it("rejeita valor nao numerico", () => {
        expect(validateDealForm({ ...valid, value: "abc" }).value).toBe(
            "Valor deve ser um número válido"
        );
    });

    it("rejeita valor negativo", () => {
        expect(validateDealForm({ ...valid, value: "-100" }).value).toBe(
            "Valor não pode ser negativo"
        );
    });

    it("aceita valor zero", () => {
        expect(validateDealForm({ ...valid, value: "0" }).value).toBe(
            undefined
        );
    });

    // Divergencia corrigida: o EditDealModal checava Number(value) < 0 fora do
    // guard de campo preenchido. Como Number("") e 0, o campo vazio passava
    // por acaso — mas Number("   ") tambem e 0, entao a regra era fragil.
    it("nao acusa erro de valor quando o campo esta vazio", () => {
        expect(validateDealForm({ ...valid, value: "" }).value).toBe(undefined);
        expect(validateDealForm({ ...valid, value: "   " }).value).toBe(
            undefined
        );
        expect(validateDealForm(valid).value).toBe(undefined);
    });
});

describe("isFormValid", () => {
    it("considera valido quando todos os campos estao sem mensagem", () => {
        expect(isFormValid({ name: "", email: "" })).toBe(true);
        expect(isFormValid({})).toBe(true);
    });

    it("considera invalido quando ha ao menos uma mensagem", () => {
        expect(isFormValid({ name: "", email: "Email inválido" })).toBe(false);
    });
});

describe("normalizeWhatsAppNumber", () => {
    it("adiciona o codigo do pais quando falta", () => {
        expect(normalizeWhatsAppNumber("11987654321")).toBe("5511987654321");
    });

    it("nao duplica o codigo do pais quando ja existe", () => {
        expect(normalizeWhatsAppNumber("5511987654321")).toBe("5511987654321");
    });

    it("remove a mascara antes de normalizar", () => {
        expect(normalizeWhatsAppNumber("+55 (11) 98765-4321")).toBe(
            "5511987654321"
        );
        expect(normalizeWhatsAppNumber("(11) 98765-4321")).toBe(
            "5511987654321"
        );
    });

    it("retorna string vazia quando nao ha digitos", () => {
        expect(normalizeWhatsAppNumber("")).toBe("");
        expect(normalizeWhatsAppNumber("abc")).toBe("");
    });
});
