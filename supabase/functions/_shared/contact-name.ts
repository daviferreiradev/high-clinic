/**
 * Escolha do nome de exibicao de um contato recebido pelo webhook.
 *
 * O WhatsApp manda varios campos de nome e nenhum e garantido. Quando nao
 * ha nome de verdade, o proprio numero costuma vir preenchido no lugar --
 * e nesse caso ele nao serve como nome.
 */

export type MinimalContactData = {
    pushName?: string;
    name?: string;
    verifiedBizName?: string;
    isFromMe?: boolean;
    profilePictureUrl?: string;
};

/** Um candidato so vale se nao for vazio nem igual ao proprio numero. */
function isUsable(
    candidate: string | undefined,
    whatsappNumber: string
): boolean {
    return (
        !!candidate &&
        candidate.trim() !== "" &&
        candidate !== whatsappNumber
    );
}

/**
 * Escolhe o melhor nome disponivel, na ordem de preferencia
 * pushName > name > verifiedBizName.
 *
 * @param data - Campos de nome vindos do webhook
 * @param whatsappNumber - Numero do contato, usado para descartar candidatos
 * @returns O nome escolhido, ou null se nenhum servir
 */
export function pickPreferredName(
    data: MinimalContactData,
    whatsappNumber: string
): string | null {
    if (isUsable(data.pushName, whatsappNumber)) return data.pushName!;
    if (isUsable(data.name, whatsappNumber)) return data.name!;
    if (isUsable(data.verifiedBizName, whatsappNumber)) {
        return data.verifiedBizName!;
    }
    return null;
}

/**
 * Decide se vale sobrescrever o nome ja gravado de um contato.
 *
 * Nunca sobrescreve um nome real; so preenche quando o que esta no banco
 * esta vazio ou e apenas o numero de telefone.
 *
 * @param existingName - Nome atualmente salvo
 * @param candidate - Nome novo vindo do webhook
 * @param whatsappNumber - Numero do contato
 * @returns true se o nome deve ser atualizado
 */
export function shouldUpdateExistingName(
    existingName: string | null,
    candidate: string | null,
    whatsappNumber: string
): boolean {
    if (!candidate) return false;
    if (!existingName) return true;

    const trimmed = existingName.trim();
    return trimmed === "" || trimmed === whatsappNumber;
}

/**
 * Nome usado ao criar um contato novo: o melhor candidato, ou o proprio
 * numero como ultimo recurso.
 *
 * @param contactData - Campos de nome vindos do webhook
 * @param whatsappNumber - Numero do contato
 * @returns Nome a gravar; nunca vazio
 */
export function getCreateContactName(
    contactData: MinimalContactData,
    whatsappNumber: string
): string {
    return pickPreferredName(contactData, whatsappNumber) || whatsappNumber;
}
