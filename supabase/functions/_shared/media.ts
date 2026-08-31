/**
 * Helpers de midia usados pelas edge functions.
 *
 * getFileExtension existia em duas versoes divergentes (evolution-webhook e
 * evolution-send), com assinaturas e mapas de MIME diferentes. Consolidadas
 * aqui numa unica funcao que aceita os dois modos de uso.
 */

/** Mapa unificado de MIME type para extensao, uniao das duas versoes. */
const MIME_TO_EXTENSION: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/png": ".png",
    "image/gif": ".gif",
    "image/webp": ".webp",
    "image/svg+xml": ".svg",
    "video/mp4": ".mp4",
    "video/mpeg": ".mpeg",
    "video/avi": ".avi",
    "video/mov": ".mov",
    "video/webm": ".webm",
    "audio/mp3": ".mp3",
    "audio/mpeg": ".mp3",
    "audio/wav": ".wav",
    "audio/ogg": ".ogg",
    "audio/aac": ".aac",
    "audio/mp4": ".m4a",
    "application/pdf": ".pdf",
    "application/msword": ".doc",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
        ".docx",
    "application/vnd.ms-excel": ".xls",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
        ".xlsx",
    "text/plain": ".txt",
};

/** Extensao padrao por categoria de midia, quando o MIME nao ajuda. */
const MEDIA_TYPE_TO_EXTENSION: Record<string, string> = {
    image: ".jpg",
    video: ".mp4",
    audio: ".mp3",
    document: ".pdf",
    sticker: ".webp",
};

/**
 * Determina a extensao de um arquivo, em tres niveis de fallback:
 * nome do arquivo, depois MIME type, depois categoria de midia.
 *
 * @param options.fileName - Nome original do arquivo, se houver
 * @param options.contentType - MIME type do arquivo
 * @param options.mediaType - Categoria (image, video, audio, document, sticker)
 * @returns Extensao com ponto, ex: ".jpg"; ".bin" quando nada identifica
 */
export function getFileExtension(options: {
    fileName?: string;
    contentType?: string;
    mediaType?: string;
}): string {
    const { fileName, contentType, mediaType } = options;

    // 1. A extensao do proprio nome do arquivo tem prioridade.
    if (fileName && fileName.includes(".")) {
        const parts = fileName.split(".");
        return "." + parts[parts.length - 1];
    }

    // 2. Mapeamento por MIME type.
    if (contentType && MIME_TO_EXTENSION[contentType]) {
        return MIME_TO_EXTENSION[contentType];
    }

    // 3. Fallback pela categoria de midia.
    if (mediaType && MEDIA_TYPE_TO_EXTENSION[mediaType]) {
        return MEDIA_TYPE_TO_EXTENSION[mediaType];
    }

    return ".bin";
}

/** Assinaturas de bytes iniciais; -1 e coringa (qualquer byte serve). */
const MAGIC_SIGNATURES: Record<string, number[]> = {
    "image/jpeg": [0xff, 0xd8, 0xff],
    "image/png": [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    "image/gif": [0x47, 0x49, 0x46, 0x38],
    // RIFF....WEBP: os 4 bytes de tamanho no meio sao ignorados.
    "image/webp": [
        0x52, 0x49, 0x46, 0x46, -1, -1, -1, -1, 0x57, 0x45, 0x42, 0x50,
    ],
    "video/mp4": [0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70],
    "audio/ogg": [0x4f, 0x67, 0x67, 0x53],
    "application/pdf": [0x25, 0x50, 0x44, 0x46],
};

/**
 * Identifica o tipo de um arquivo pelos bytes iniciais (magic numbers).
 *
 * Usado quando o WhatsApp nao informa o Content-Type da midia baixada.
 *
 * @param bytes - Inicio do conteudo do arquivo
 * @returns MIME type identificado, ou undefined se nenhuma assinatura bater
 */
export function sniffContentType(bytes: Uint8Array): string | undefined {
    for (const mime in MAGIC_SIGNATURES) {
        const signature = MAGIC_SIGNATURES[mime];
        if (bytes.length < signature.length) continue;

        let match = true;
        for (let i = 0; i < signature.length; i++) {
            if (signature[i] !== -1 && signature[i] !== bytes[i]) {
                match = false;
                break;
            }
        }

        if (match) return mime;
    }

    return undefined;
}

/**
 * Rotulo de aplicacao usado como info na derivacao de chave HKDF que
 * decripta a midia do WhatsApp. Cada tipo tem seu proprio rotulo.
 *
 * @param mediaType - Categoria da midia
 * @returns Bytes do rotulo; tipo desconhecido cai no de imagem
 */
export function appInfoFor(mediaType: string): Uint8Array {
    const map: Record<string, string> = {
        image: "WhatsApp Image Keys",
        video: "WhatsApp Video Keys",
        audio: "WhatsApp Audio Keys",
        document: "WhatsApp Document Keys",
        // Figurinhas sao decriptadas com as chaves de imagem.
        sticker: "WhatsApp Image Keys",
    };

    return new TextEncoder().encode(map[mediaType] || "WhatsApp Image Keys");
}
