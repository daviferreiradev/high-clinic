// Edge functions rodam fora do browser: sem DOM, mais rapido e sem
// conflito de realm entre Uint8Array do jsdom e do Node.
// @vitest-environment node

import { describe, it, expect } from "vitest";
import { slugifyClinicName, buildInstanceName } from "./instance-name";

describe("slugifyClinicName", () => {
    it("converte para minusculas", () => {
        expect(slugifyClinicName("HIGH CLINIC")).toBe("high_clinic");
    });

    it("remove acentos preservando a letra base", () => {
        expect(slugifyClinicName("Clínica São José")).toBe("clinica_sao_jose");
        expect(slugifyClinicName("Estética Avançada")).toBe(
            "estetica_avancada"
        );
    });

    it("troca caractere especial e pontuacao por underscore", () => {
        expect(slugifyClinicName("Dr. Silva & Cia")).toBe("dr_silva_cia");
    });

    it("colapsa underscores consecutivos", () => {
        expect(slugifyClinicName("Clinica   ---   Bela")).toBe("clinica_bela");
    });

    it("remove underscore do inicio e do fim", () => {
        expect(slugifyClinicName("...Clinica...")).toBe("clinica");
        expect(slugifyClinicName("   Bela Vista   ")).toBe("bela_vista");
    });

    it("preserva numeros", () => {
        expect(slugifyClinicName("Clinica 24 Horas")).toBe("clinica_24_horas");
    });

    it("trunca em 30 caracteres", () => {
        const result = slugifyClinicName(
            "Clinica de Estetica Avancada e Harmonizacao Facial Premium"
        );

        expect(result.length).toBeLessThanOrEqual(30);
        expect(result).toBe("clinica_de_estetica_avancada_e");
    });

    it("retorna string vazia quando nada aproveitavel sobra", () => {
        expect(slugifyClinicName("💆✨")).toBe("");
        expect(slugifyClinicName("---")).toBe("");
        expect(slugifyClinicName("")).toBe("");
    });
});

describe("buildInstanceName", () => {
    const userId = "a1b2c3d4-e5f6-7890-abcd-ef1234567890";

    it("junta o slug da clinica com os 8 primeiros caracteres do id", () => {
        expect(buildInstanceName("Clínica São José", userId)).toBe(
            "clinica_sao_jose_a1b2c3d4"
        );
    });

    it("gera nomes diferentes para clinicas homonimas de usuarios distintos", () => {
        const outroUserId = "99999999-0000-0000-0000-000000000000";

        expect(buildInstanceName("High Clinic", userId)).not.toBe(
            buildInstanceName("High Clinic", outroUserId)
        );
    });

    it("mantem o sufixo mesmo quando o nome da clinica nao gera slug", () => {
        expect(buildInstanceName("💆", userId)).toBe("_a1b2c3d4");
    });

    it("produz somente caracteres seguros para nome de instancia", () => {
        const result = buildInstanceName("Dr. Silva & Cia — Estética!", userId);

        expect(result).toMatch(/^[a-z0-9_]+$/);
    });
});
