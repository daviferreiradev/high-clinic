import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeAll, vi } from "vitest";

// O client Supabase lanca erro no import se estas faltarem.
// Valores fake: nenhum teste faz requisicao de rede de verdade.
vi.stubEnv("VITE_SUPABASE_URL", "http://localhost:54321");
vi.stubEnv("VITE_SUPABASE_ANON_KEY", "test-anon-key");

beforeAll(() => {
    // Os testes das edge functions rodam em ambiente node (sem DOM).
    // Todo o resto deste bloco so faz sentido no jsdom.
    if (typeof window === "undefined") return;

    // useIsMobile depende de matchMedia, que o jsdom nao implementa.
    Object.defineProperty(window, "matchMedia", {
        writable: true,
        value: (query: string) => ({
            matches: false,
            media: query,
            onchange: null,
            addListener: vi.fn(),
            removeListener: vi.fn(),
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
            dispatchEvent: vi.fn(),
        }),
    });

    // Radix UI (dialogs, dropdowns) usa estas APIs, ausentes no jsdom.
    Object.defineProperty(window, "ResizeObserver", {
        writable: true,
        value: class {
            observe() {}
            unobserve() {}
            disconnect() {}
        },
    });

    // O jsdom nao implementa PointerEvent, e os menus/dialogs do Radix
    // abrem no pointerdown. Sem isto o menu simplesmente nunca abre.
    if (!window.PointerEvent) {
        class PointerEventPolyfill extends MouseEvent {
            pointerId: number;
            pointerType: string;
            isPrimary: boolean;

            constructor(type: string, params: PointerEventInit = {}) {
                super(type, params);
                this.pointerId = params.pointerId ?? 1;
                this.pointerType = params.pointerType ?? "mouse";
                this.isPrimary = params.isPrimary ?? true;
            }
        }
        window.PointerEvent =
            PointerEventPolyfill as unknown as typeof PointerEvent;
    }

    Element.prototype.scrollIntoView =
        Element.prototype.scrollIntoView ?? vi.fn();
    Element.prototype.hasPointerCapture =
        Element.prototype.hasPointerCapture ?? (() => false);
    Element.prototype.setPointerCapture =
        Element.prototype.setPointerCapture ?? vi.fn();
    Element.prototype.releasePointerCapture =
        Element.prototype.releasePointerCapture ?? vi.fn();
});

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});
