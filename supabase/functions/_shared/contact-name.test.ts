// Edge functions rodam fora do browser: sem DOM, mais rapido e sem
// conflito de realm entre Uint8Array do jsdom e do Node.
// @vitest-environment node

import { describe, it, expect } from "vitest";
import {
    pickPreferredName,
    shouldUpdateExistingName,
    getCreateContactName,
} from "./contact-name";

const NUMERO = "5511999998888";

describe("pickPreferredName", () => {
    it("prefere pushName quando disponivel", () => {
        expect(
            pickPreferredName(
                { pushName: "Ana", name: "Contato", verifiedBizName: "Loja" },
                NUMERO
            )
        ).toBe("Ana");
    });

    it("cai para name quando nao ha pushName", () => {
        expect(
            pickPreferredName({ name: "Contato", verifiedBizName: "Loja" }, NUMERO)
        ).toBe("Contato");
    });

    it("cai para verifiedBizName como ultima opcao", () => {
        expect(pickPreferredName({ verifiedBizName: "Loja" }, NUMERO)).toBe(
            "Loja"
        );
    });

    it("retorna null quando nao ha nenhum nome", () => {
        expect(pickPreferredName({}, NUMERO)).toBeNull();
    });

    it("descarta nome vazio ou so com espacos", () => {
        expect(pickPreferredName({ pushName: "", name: "Ana" }, NUMERO)).toBe(
            "Ana"
        );
        expect(
            pickPreferredName({ pushName: "   ", name: "Ana" }, NUMERO)
        ).toBe("Ana");
    });

    // O WhatsApp costuma preencher o campo de nome com o proprio numero
    // quando o contato nao tem nome definido -- isso nao serve como nome.
    it("descarta candidato igual ao proprio numero", () => {
        expect(pickPreferredName({ pushName: NUMERO }, NUMERO)).toBeNull();
        expect(
            pickPreferredName({ pushName: NUMERO, name: "Ana" }, NUMERO)
        ).toBe("Ana");
    });

    it("preserva espacos internos do nome", () => {
        expect(pickPreferredName({ pushName: "Ana Paula" }, NUMERO)).toBe(
            "Ana Paula"
        );
    });
});

describe("shouldUpdateExistingName", () => {
    it("nao atualiza quando nao ha candidato", () => {
        expect(shouldUpdateExistingName("Ana", null, NUMERO)).toBe(false);
        expect(shouldUpdateExistingName(null, null, NUMERO)).toBe(false);
    });

    it("atualiza quando o contato ainda nao tem nome", () => {
        expect(shouldUpdateExistingName(null, "Ana", NUMERO)).toBe(true);
    });

    it("atualiza quando o nome salvo esta vazio", () => {
        expect(shouldUpdateExistingName("", "Ana", NUMERO)).toBe(true);
        expect(shouldUpdateExistingName("   ", "Ana", NUMERO)).toBe(true);
    });

    it("atualiza quando o nome salvo e apenas o numero", () => {
        expect(shouldUpdateExistingName(NUMERO, "Ana", NUMERO)).toBe(true);
    });

    it("nao sobrescreve um nome real ja existente", () => {
        expect(shouldUpdateExistingName("Ana Paula", "Ana", NUMERO)).toBe(
            false
        );
    });
});

describe("getCreateContactName", () => {
    it("usa o melhor nome disponivel", () => {
        expect(getCreateContactName({ pushName: "Ana" }, NUMERO)).toBe("Ana");
    });

    it("usa o proprio numero quando nao ha nome aproveitavel", () => {
        expect(getCreateContactName({}, NUMERO)).toBe(NUMERO);
        expect(getCreateContactName({ pushName: "  " }, NUMERO)).toBe(NUMERO);
        expect(getCreateContactName({ pushName: NUMERO }, NUMERO)).toBe(NUMERO);
    });

    it("nunca retorna string vazia", () => {
        expect(getCreateContactName({ name: "" }, NUMERO)).toBeTruthy();
    });
});
