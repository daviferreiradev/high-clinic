import { describe, it, expect } from "vitest";
import { reducer } from "./use-toast";

type ToastState = Parameters<typeof reducer>[0];

const toast = (id: string, over: Record<string, unknown> = {}) => ({
    id,
    title: `Toast ${id}`,
    open: true,
    ...over,
});

const state = (...toasts: ReturnType<typeof toast>[]): ToastState =>
    ({ toasts }) as ToastState;

describe("reducer / ADD_TOAST", () => {
    it("adiciona um toast a lista vazia", () => {
        const result = reducer(state(), {
            type: "ADD_TOAST",
            toast: toast("1"),
        } as never);

        expect(result.toasts).toHaveLength(1);
        expect(result.toasts[0].id).toBe("1");
    });

    it("insere o toast novo no inicio da lista", () => {
        const result = reducer(state(toast("1")), {
            type: "ADD_TOAST",
            toast: toast("2"),
        } as never);

        expect(result.toasts[0].id).toBe("2");
    });

    // TOAST_LIMIT = 1: por design so um toast fica visivel de cada vez.
    it("descarta os anteriores ao respeitar o limite de um toast", () => {
        const result = reducer(state(toast("1")), {
            type: "ADD_TOAST",
            toast: toast("2"),
        } as never);

        expect(result.toasts).toHaveLength(1);
        expect(result.toasts[0].id).toBe("2");
    });

    it("nao muta o estado anterior", () => {
        const previous = state(toast("1"));
        const result = reducer(previous, {
            type: "ADD_TOAST",
            toast: toast("2"),
        } as never);

        expect(previous.toasts).toHaveLength(1);
        expect(previous.toasts[0].id).toBe("1");
        expect(result).not.toBe(previous);
    });
});

describe("reducer / UPDATE_TOAST", () => {
    it("faz merge dos campos no toast de mesmo id", () => {
        const result = reducer(state(toast("1", { title: "Antigo" })), {
            type: "UPDATE_TOAST",
            toast: { id: "1", title: "Novo" },
        } as never);

        expect(result.toasts[0].title).toBe("Novo");
        expect(result.toasts[0].open).toBe(true); // campo nao enviado e preservado
    });

    it("ignora toasts de outro id", () => {
        const result = reducer(state(toast("1", { title: "Original" })), {
            type: "UPDATE_TOAST",
            toast: { id: "999", title: "Nao deve aplicar" },
        } as never);

        expect(result.toasts[0].title).toBe("Original");
    });
});

describe("reducer / DISMISS_TOAST", () => {
    it("marca o toast como fechado sem remover da lista", () => {
        const result = reducer(state(toast("1")), {
            type: "DISMISS_TOAST",
            toastId: "1",
        } as never);

        expect(result.toasts).toHaveLength(1);
        expect(result.toasts[0].open).toBe(false);
    });

    it("fecha todos os toasts quando nenhum id e informado", () => {
        const result = reducer(state(toast("1"), toast("2")), {
            type: "DISMISS_TOAST",
        } as never);

        expect(result.toasts.every((t) => t.open === false)).toBe(true);
    });
});

describe("reducer / REMOVE_TOAST", () => {
    it("remove o toast pelo id", () => {
        const result = reducer(state(toast("1"), toast("2")), {
            type: "REMOVE_TOAST",
            toastId: "1",
        } as never);

        expect(result.toasts).toHaveLength(1);
        expect(result.toasts[0].id).toBe("2");
    });

    it("esvazia a lista quando nenhum id e informado", () => {
        const result = reducer(state(toast("1"), toast("2")), {
            type: "REMOVE_TOAST",
        } as never);

        expect(result.toasts).toEqual([]);
    });

    it("mantem a lista intacta quando o id nao existe", () => {
        const result = reducer(state(toast("1")), {
            type: "REMOVE_TOAST",
            toastId: "999",
        } as never);

        expect(result.toasts).toHaveLength(1);
    });
});
