/**
 * Traducao entre o vocabulario da Evolution API e as colunas da tabela
 * messages.
 */

/** Valores aceitos pela coluna message_type. */
export type DbMessageType =
    | "text"
    | "image"
    | "video"
    | "audio"
    | "document";

export interface MessageMappingInput {
    /** Tipo enviado pelo frontend: "text" | "media" | "voice". */
    message_type?: string;
    /** Categoria da midia: "image" | "video" | "audio" | "document". */
    mediatype?: string;
}

/**
 * Determina o valor de message_type a gravar no banco.
 *
 * Mensagem de voz e um caso especial: o frontend manda "voice" para que a
 * Evolution API trate como audio de microfone, mas no banco ela e "audio".
 *
 * @param input - Tipo de mensagem e categoria de midia
 * @returns Tipo valido para a coluna message_type; "document" como padrao
 */
export function mapToDbMessageType(input: MessageMappingInput): DbMessageType {
    if (input.message_type === "text") return "text";
    if (input.message_type === "voice") return "audio";

    switch (input.mediatype) {
        case "image":
            return "image";
        case "video":
            return "video";
        case "audio":
            return "audio";
        default:
            return "document";
    }
}

export interface ContentToSaveInput {
    message_type?: string;
    message?: string;
    caption?: string;
    mediatype?: string;
}

/**
 * Determina o texto gravado na coluna content.
 *
 * Para midia, so usa a legenda quando o usuario escreveu uma de verdade;
 * caso contrario grava um rotulo generico do tipo de midia.
 *
 * @param input - Dados da mensagem enviada
 * @returns Texto a gravar em content
 */
export function buildContentToSave(input: ContentToSaveInput): string {
    if (input.message_type === "text") {
        return input.message || "";
    }

    if (input.message_type === "voice") {
        return "Mensagem de voz";
    }

    const caption = input.caption?.trim();
    if (caption) return caption;

    switch (input.mediatype) {
        case "image":
            return "Imagem";
        case "video":
            return "Vídeo";
        case "audio":
            return "Áudio";
        default:
            return "Arquivo";
    }
}
