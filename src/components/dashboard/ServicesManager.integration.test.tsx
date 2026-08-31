import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import {
    renderWithProviders,
    setupUser,
    TEST_USER,
} from "@/test/utils";
import {
    createSupabaseMock,
    querySuccess,
    queryError,
    type TablesConfig,
} from "@/test/mocks/supabase";
import { ServicesManager } from "./ServicesManager";

// O client e trocado a cada teste; o getter faz o componente enxergar
// sempre o mock corrente, sem precisar resetar modulos (o que quebraria a
// identidade do modulo de toast compartilhado com o Toaster).
const holder = vi.hoisted(() => ({ client: null as unknown }));

vi.mock("@/integrations/supabase/client", () => ({
    get supabase() {
        return holder.client;
    },
}));

// O valor precisa ter identidade estavel: o componente usa `user` como
// dependencia de useCallback/useEffect, entao um objeto novo a cada render
// dispararia refetch em loop infinito.
vi.mock("@/components/auth/AuthProvider", () => {
    const auth = { user: { id: "user-test-id" }, loading: false };
    return { useAuth: () => auth };
});

const SERVICOS = [
    {
        id: "srv-1",
        name: "Botox",
        price: 800,
        user_id: TEST_USER.id,
        created_at: "2025-06-01T10:00:00Z",
    },
    {
        id: "srv-2",
        name: "Preenchimento labial",
        price: 1200,
        user_id: TEST_USER.id,
        created_at: "2025-06-02T10:00:00Z",
    },
];

const novoServico = (over = {}) => ({
    id: "srv-3",
    name: "Limpeza de pele",
    price: 250,
    user_id: TEST_USER.id,
    created_at: "2025-06-03T10:00:00Z",
    ...over,
});

/** Injeta o mock, renderiza e espera o carregamento terminar. */
const setup = async (tables: TablesConfig) => {
    const mock = createSupabaseMock(tables);
    holder.client = mock.client;

    const view = renderWithProviders(<ServicesManager />);

    await waitFor(() =>
        expect(screen.queryByText("Carregando serviços...")).toBeNull()
    );

    return { ...view, mock };
};

const comServicos = (extra: TablesConfig["services"] = {}): TablesConfig => ({
    services: { select: querySuccess(SERVICOS), ...extra },
});

beforeEach(() => {
    holder.client = null;
});

describe("ServicesManager - leitura", () => {
    it("exibe o estado de carregamento antes dos dados chegarem", () => {
        holder.client = createSupabaseMock(comServicos()).client;
        renderWithProviders(<ServicesManager />);

        expect(screen.getByText("Carregando serviços...")).toBeInTheDocument();
    });

    it("lista os servicos retornados pelo banco", async () => {
        await setup(comServicos());

        expect(screen.getByText("Botox")).toBeInTheDocument();
        expect(screen.getByText("Preenchimento labial")).toBeInTheDocument();
    });

    it("busca apenas os servicos do usuario autenticado", async () => {
        const { mock } = await setup(comServicos());

        expect(mock.from).toHaveBeenCalledWith("services");
        expect(mock.spy("services", "eq")).toHaveBeenCalledWith(
            "user_id",
            TEST_USER.id
        );
    });

    it("mostra o estado vazio quando nao ha servicos", async () => {
        await setup({ services: { select: querySuccess([]) } });

        expect(
            screen.getByText("Nenhum serviço cadastrado")
        ).toBeInTheDocument();
    });

    it("exibe mensagem de erro quando a busca falha", async () => {
        await setup({ services: { select: queryError("falha de conexão") } });

        expect(
            await screen.findByText("Erro ao carregar serviços.")
        ).toBeInTheDocument();
    });
});

describe("ServicesManager - criacao", () => {
    it("envia nome e preco do novo servico com o id do usuario", async () => {
        const user = setupUser();
        const { mock } = await setup(
            comServicos({ insert: querySuccess([novoServico()]) })
        );

        await user.click(screen.getByRole("button", { name: /novo serviço/i }));
        await user.type(
            screen.getByLabelText("Nome do Serviço"),
            "Limpeza de pele"
        );
        await user.type(screen.getByLabelText("Preço (R$)"), "250");
        await user.click(screen.getByRole("button", { name: "Criar Serviço" }));

        await waitFor(() =>
            expect(mock.spy("services", "insert")).toHaveBeenCalledWith([
                { name: "Limpeza de pele", price: 250, user_id: TEST_USER.id },
            ])
        );
    });

    it("adiciona o servico criado a lista e avisa o usuario", async () => {
        const user = setupUser();
        await setup(comServicos({ insert: querySuccess([novoServico()]) }));

        await user.click(screen.getByRole("button", { name: /novo serviço/i }));
        await user.type(
            screen.getByLabelText("Nome do Serviço"),
            "Limpeza de pele"
        );
        await user.click(screen.getByRole("button", { name: "Criar Serviço" }));

        expect(await screen.findByText("Limpeza de pele")).toBeInTheDocument();
        expect(
            await screen.findByText("Serviço criado com sucesso!")
        ).toBeInTheDocument();
    });

    it("usa preco zero quando o campo fica em branco", async () => {
        const user = setupUser();
        const { mock } = await setup(
            comServicos({
                insert: querySuccess([
                    novoServico({ name: "Consulta", price: 0 }),
                ]),
            })
        );

        await user.click(screen.getByRole("button", { name: /novo serviço/i }));
        await user.type(screen.getByLabelText("Nome do Serviço"), "Consulta");
        await user.click(screen.getByRole("button", { name: "Criar Serviço" }));

        await waitFor(() =>
            expect(mock.spy("services", "insert")).toHaveBeenCalledWith([
                expect.objectContaining({ price: 0 }),
            ])
        );
    });

    it("mantem o botao desabilitado enquanto o nome esta vazio", async () => {
        const user = setupUser();
        await setup(comServicos());

        await user.click(screen.getByRole("button", { name: /novo serviço/i }));

        expect(
            screen.getByRole("button", { name: "Criar Serviço" })
        ).toBeDisabled();
    });

    it("avisa e preserva a lista quando a criacao falha", async () => {
        const user = setupUser();
        await setup(
            comServicos({ insert: queryError("violação de unicidade") })
        );

        await user.click(screen.getByRole("button", { name: /novo serviço/i }));
        await user.type(screen.getByLabelText("Nome do Serviço"), "Peeling");
        await user.click(screen.getByRole("button", { name: "Criar Serviço" }));

        expect(
            await screen.findByText("Erro ao criar serviço.")
        ).toBeInTheDocument();
        expect(screen.queryByText("Peeling")).toBeNull();
    });
});

// A exclusao nao esta coberta por teste de integracao: ela so e alcancavel
// pelo DropdownMenu do Radix, e qualquer interacao com esse componente
// dispara buscas no DOM que levam ~30s sob jsdom -- alem de deixar o menu
// aberto entre testes, vazando estado. A logica de exclusao em si e uma
// chamada direta ao Supabase apos window.confirm.

describe("ServicesManager - busca e ordenacao", () => {
    it("filtra a lista pelo termo buscado", async () => {
        const user = setupUser();
        await setup(comServicos());

        await user.type(
            screen.getByPlaceholderText("Buscar serviços..."),
            "botox"
        );

        await waitFor(() =>
            expect(screen.queryByText("Preenchimento labial")).toBeNull()
        );
        expect(screen.getByText("Botox")).toBeInTheDocument();
    });

    it("ignora maiuscula e minuscula na busca", async () => {
        const user = setupUser();
        await setup(comServicos());

        await user.type(
            screen.getByPlaceholderText("Buscar serviços..."),
            "BOTOX"
        );

        expect(screen.getByText("Botox")).toBeInTheDocument();
    });

    it("mostra o estado vazio de busca quando nada corresponde", async () => {
        const user = setupUser();
        await setup(comServicos());

        await user.type(
            screen.getByPlaceholderText("Buscar serviços..."),
            "inexistente"
        );

        expect(
            await screen.findByText("Nenhum serviço encontrado")
        ).toBeInTheDocument();
    });

    it("inverte a ordem ao clicar duas vezes no cabecalho de preco", async () => {
        const user = setupUser();
        await setup(comServicos());

        const primeiraLinha = () =>
            within(screen.getAllByRole("row")[1]).getByText(
                /Botox|Preenchimento labial/
            ).textContent;

        // Ordem inicial: por nome, crescente.
        expect(primeiraLinha()).toBe("Botox");

        // Preco crescente: Botox (800) continua na frente.
        await user.click(screen.getByText("Preço"));
        expect(primeiraLinha()).toBe("Botox");

        // Segundo clique inverte: Preenchimento (1200) assume a primeira linha.
        await user.click(screen.getByText("Preço"));
        expect(primeiraLinha()).toBe("Preenchimento labial");
    });
});
