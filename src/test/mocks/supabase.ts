import { vi } from "vitest";

/**
 * Mock encadeavel do cliente Supabase.
 *
 * O client real permite encadear qualquer combinacao de filtros antes de
 * resolver (`.from().select().eq().order()`), entao cada elo precisa devolver
 * a si mesmo e o resultado final precisa ser aguardavel. Aqui isso e feito
 * com um Proxy: qualquer metodo desconhecido retorna o proprio builder, e o
 * `then` resolve a resposta configurada.
 */

export interface QueryResult<T = unknown> {
    data: T | null;
    error: { message: string; code?: string } | null;
}

/** Resposta por operacao, para uma tabela. */
export interface TableResponses {
    select?: QueryResult;
    insert?: QueryResult;
    update?: QueryResult;
    delete?: QueryResult;
}

export type TablesConfig = Record<string, TableResponses>;

const ok = (data: unknown = []): QueryResult => ({ data, error: null });

/** Erro no formato que o supabase-js devolve. */
export const queryError = (
    message: string,
    code?: string
): QueryResult => ({ data: null, error: { message, code } });

/**
 * Cria um mock do cliente Supabase.
 *
 * @param tables - Resposta de cada operacao por tabela
 * @returns O mock, mais os spies para inspecionar as chamadas nos testes
 */
export const createSupabaseMock = (tables: TablesConfig = {}) => {
    // Spies por tabela e operacao, para os testes assertarem os argumentos.
    const spies: Record<string, Record<string, ReturnType<typeof vi.fn>>> = {};

    const spyFor = (table: string, op: string) => {
        spies[table] = spies[table] || {};
        spies[table][op] = spies[table][op] || vi.fn();
        return spies[table][op];
    };

    const from = vi.fn((table: string) => {
        // Operacao corrente da cadeia; define qual resposta sera resolvida.
        let operation: keyof TableResponses = "select";

        const resolve = (): QueryResult => {
            const configured = tables[table]?.[operation];
            if (configured) return configured;
            // Sem configuracao, devolve sucesso vazio em vez de estourar.
            return operation === "select" ? ok([]) : ok(null);
        };

        const builder: Record<string, unknown> = {};

        const proxy = new Proxy(builder, {
            get(_target, prop: string) {
                if (prop === "then") {
                    // Torna o builder aguardavel: await resolve a resposta.
                    return (
                        onFulfilled: (value: QueryResult) => unknown
                    ) => Promise.resolve(resolve()).then(onFulfilled);
                }

                return (...args: unknown[]) => {
                    if (
                        prop === "select" ||
                        prop === "insert" ||
                        prop === "update" ||
                        prop === "delete"
                    ) {
                        // `.insert(...).select()` mantem a operacao original.
                        if (!(prop === "select" && operation !== "select")) {
                            operation = prop as keyof TableResponses;
                        }
                    }

                    spyFor(table, prop)(...args);

                    // `single`/`maybeSingle` encerram a cadeia com um objeto,
                    // nao com uma lista.
                    if (prop === "single" || prop === "maybeSingle") {
                        const result = resolve();
                        const data = Array.isArray(result.data)
                            ? result.data[0] ?? null
                            : result.data;
                        return Promise.resolve({ ...result, data });
                    }

                    return proxy;
                };
            },
        });

        return proxy;
    });

    const client = {
        from,
        rpc: vi.fn(() => Promise.resolve(ok(null))),
        functions: {
            invoke: vi.fn(() => Promise.resolve(ok(null))),
        },
        auth: {
            getUser: vi.fn(() =>
                Promise.resolve({ data: { user: null }, error: null })
            ),
            getSession: vi.fn(() =>
                Promise.resolve({ data: { session: null }, error: null })
            ),
            signInWithPassword: vi.fn(() =>
                Promise.resolve({ data: {}, error: null })
            ),
            signOut: vi.fn(() => Promise.resolve({ error: null })),
            resetPasswordForEmail: vi.fn(() =>
                Promise.resolve({ data: {}, error: null })
            ),
            onAuthStateChange: vi.fn(() => ({
                data: { subscription: { unsubscribe: vi.fn() } },
            })),
        },
        channel: vi.fn(() => ({
            on: vi.fn().mockReturnThis(),
            subscribe: vi.fn().mockReturnThis(),
        })),
        removeChannel: vi.fn(),
    };

    return {
        client,
        from,
        /** Spy de uma operacao: `spy("services", "insert")`. */
        spy: (table: string, op: string) => spyFor(table, op),
    };
};

/** Resposta de sucesso com os dados informados. */
export const querySuccess = ok;
