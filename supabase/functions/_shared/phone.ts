/**
 * Helpers de numero de telefone usados pelas edge functions.
 *
 * Sem import por URL e sem o global Deno, para poder rodar tanto no Deno
 * quanto no Vitest.
 */

/**
 * Extrai o numero de telefone de um JID do WhatsApp.
 *
 * Um JID tem o formato "5511999998888@s.whatsapp.net". Grupos usam
 * "@g.us" e trazem um hifen no identificador; status usa "status@broadcast".
 * Nenhum dos dois e um contato real.
 *
 * @param jid - Identificador do WhatsApp
 * @returns Somente o numero, ou null se nao for um contato individual valido
 */
export function extractPhoneNumber(jid: string): string | null {
    if (!jid) return null;

    const number = jid.split("@")[0];

    // Hifen indica grupo; menos de 10 caracteres nao e telefone.
    if (number.includes("-") || number.length < 10) {
        return null;
    }

    return number;
}
