// Edge functions rodam fora do browser: sem DOM, mais rapido e sem
// conflito de realm entre Uint8Array do jsdom e do Node.
// @vitest-environment node

import { describe, it, expect } from "vitest";
import { extractPhoneNumber } from "./phone";

describe("extractPhoneNumber", () => {
    it("extrai o numero de um JID individual", () => {
        expect(extractPhoneNumber("5511999998888@s.whatsapp.net")).toBe(
            "5511999998888"
        );
    });

    it("funciona com o sufixo alternativo @c.us", () => {
        expect(extractPhoneNumber("5511999998888@c.us")).toBe("5511999998888");
    });

    it("aceita um numero sem sufixo nenhum", () => {
        expect(extractPhoneNumber("5511999998888")).toBe("5511999998888");
    });

    it("rejeita JID de grupo, que contem hifen", () => {
        expect(extractPhoneNumber("5511999998888-1234567890@g.us")).toBeNull();
        expect(extractPhoneNumber("120363-987654@g.us")).toBeNull();
    });

    it("rejeita o JID de status", () => {
        expect(extractPhoneNumber("status@broadcast")).toBeNull();
    });

    it("rejeita numero curto demais para ser telefone", () => {
        expect(extractPhoneNumber("123456789@s.whatsapp.net")).toBeNull(); // 9 digitos
        expect(extractPhoneNumber("55@s.whatsapp.net")).toBeNull();
    });

    it("aceita exatamente 10 caracteres, o limite inferior", () => {
        expect(extractPhoneNumber("1234567890@s.whatsapp.net")).toBe(
            "1234567890"
        );
    });

    it("rejeita entrada vazia", () => {
        expect(extractPhoneNumber("")).toBeNull();
    });

    it("rejeita JID que comeca com arroba", () => {
        expect(extractPhoneNumber("@s.whatsapp.net")).toBeNull();
    });
});
