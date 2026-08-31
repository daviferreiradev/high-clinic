import type { ReactElement, ReactNode } from "react";
import { render, fireEvent, type RenderOptions } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";

/** Usuario autenticado padrao usado nos testes de integracao. */
export const TEST_USER = {
    id: "user-test-id",
    email: "teste@high.clinic",
};

/**
 * userEvent configurado para os componentes Radix.
 *
 * Ao abrir um dialog ou dropdown, o Radix marca o body com
 * `pointer-events: none`. O userEvent, por padrao, se recusa a clicar em
 * elementos nessa condicao e o teste estoura o timeout. Desligar essa
 * checagem e o ajuste padrao para testar componentes Radix.
 */
export const setupUser = () => userEvent.setup({ pointerEventsCheck: 0 });

/**
 * Abre um DropdownMenu do Radix.
 *
 * O Radix abre o menu no `pointerdown`. Fazer isso via `userEvent.click`
 * leva mais de 30 segundos em jsdom (a simulacao completa de ponteiro sobre
 * a arvore do menu e patologicamente lenta); com fireEvent leva ~40ms.
 *
 * @param trigger - O botao que abre o menu
 */
export const openDropdown = (trigger: Element) => {
    fireEvent.pointerDown(trigger, {
        button: 0,
        ctrlKey: false,
        pointerType: "mouse",
    });
};

/**
 * Aciona um item de menu do Radix. Pelo mesmo motivo de `openDropdown`,
 * usa fireEvent em vez de userEvent.
 *
 * @param item - O elemento do item de menu
 */
export const clickMenuItem = (item: Element) => {
    fireEvent.pointerDown(item, { button: 0, pointerType: "mouse" });
    fireEvent.pointerUp(item, { button: 0, pointerType: "mouse" });
    fireEvent.click(item, { button: 0 });
};

/**
 * Renderiza um componente com os providers que a aplicacao fornece em
 * producao: rota, e o Toaster para que os toasts possam ser assertados.
 *
 * O AuthProvider real nao e usado: os testes mockam `useAuth` diretamente,
 * evitando ter que simular o ciclo de sessao do Supabase em todo teste.
 */
export const renderWithProviders = (
    ui: ReactElement,
    options?: Omit<RenderOptions, "wrapper">
) => {
    const Wrapper = ({ children }: { children: ReactNode }) => (
        <MemoryRouter>
            {children}
            <Toaster />
        </MemoryRouter>
    );

    return render(ui, { wrapper: Wrapper, ...options });
};

export * from "@testing-library/react";
