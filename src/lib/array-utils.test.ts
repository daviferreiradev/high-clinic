import { describe, it, expect } from "vitest";
import { arrayMove, arrayInsert, arrayRemove } from "./array-utils";

describe("arrayMove", () => {
    it("move um item para frente", () => {
        expect(arrayMove(["a", "b", "c", "d"], 0, 2)).toEqual([
            "b",
            "c",
            "a",
            "d",
        ]);
    });

    it("move um item para tras", () => {
        expect(arrayMove(["a", "b", "c", "d"], 3, 1)).toEqual([
            "a",
            "d",
            "b",
            "c",
        ]);
    });

    it("mantem a ordem quando origem e destino sao iguais", () => {
        expect(arrayMove(["a", "b", "c"], 1, 1)).toEqual(["a", "b", "c"]);
    });

    it("interpreta destino negativo como posicao a partir do fim", () => {
        // O length e lido ANTES da remocao (ordem de avaliacao dos argumentos),
        // entao -1 resolve para 3 - 1 = 2 sobre o array ainda completo.
        expect(arrayMove(["a", "b", "c"], 0, -1)).toEqual(["b", "c", "a"]);
        expect(arrayMove(["a", "b", "c", "d"], 0, -2)).toEqual([
            "b",
            "c",
            "a",
            "d",
        ]);
    });

    it("nao muta o array original", () => {
        const original = ["a", "b", "c"];
        const result = arrayMove(original, 0, 2);

        expect(original).toEqual(["a", "b", "c"]);
        expect(result).not.toBe(original);
    });

    it("funciona com objetos, preservando as referencias", () => {
        const first = { id: 1 };
        const second = { id: 2 };
        const result = arrayMove([first, second], 0, 1);

        expect(result[0]).toBe(second);
        expect(result[1]).toBe(first);
    });

    it("lida com array de um unico elemento", () => {
        expect(arrayMove(["only"], 0, 0)).toEqual(["only"]);
    });
});

describe("arrayInsert", () => {
    it("insere no inicio", () => {
        expect(arrayInsert(["b", "c"], 0, "a")).toEqual(["a", "b", "c"]);
    });

    it("insere no meio", () => {
        expect(arrayInsert(["a", "c"], 1, "b")).toEqual(["a", "b", "c"]);
    });

    it("insere no fim", () => {
        expect(arrayInsert(["a", "b"], 2, "c")).toEqual(["a", "b", "c"]);
    });

    it("anexa ao fim quando o indice ultrapassa o tamanho", () => {
        expect(arrayInsert(["a"], 99, "b")).toEqual(["a", "b"]);
    });

    it("insere em array vazio", () => {
        expect(arrayInsert<string>([], 0, "a")).toEqual(["a"]);
    });

    it("nao muta o array original", () => {
        const original = ["a"];
        const result = arrayInsert(original, 1, "b");

        expect(original).toEqual(["a"]);
        expect(result).not.toBe(original);
    });
});

describe("arrayRemove", () => {
    it("remove pelo indice", () => {
        expect(arrayRemove(["a", "b", "c"], 1)).toEqual(["a", "c"]);
    });

    it("remove o primeiro elemento", () => {
        expect(arrayRemove(["a", "b"], 0)).toEqual(["b"]);
    });

    it("remove o ultimo elemento", () => {
        expect(arrayRemove(["a", "b"], 1)).toEqual(["a"]);
    });

    it("retorna copia inalterada quando o indice nao existe", () => {
        expect(arrayRemove(["a", "b"], 99)).toEqual(["a", "b"]);
    });

    it("nao muta o array original", () => {
        const original = ["a", "b"];
        const result = arrayRemove(original, 0);

        expect(original).toEqual(["a", "b"]);
        expect(result).not.toBe(original);
    });
});
