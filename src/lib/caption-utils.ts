/**
 * Decide se a legenda de uma mensagem de midia deve aparecer na interface.
 *
 * A Evolution API preenche o campo de conteudo mesmo quando o usuario nao
 * escreveu legenda nenhuma: vem o nome do arquivo gerado ("audio_123.mp3")
 * ou um rotulo generico ("Imagem"). Exibir isso poluiria o chat.
 */

/** Nomes de arquivo gerados automaticamente, que nao sao legenda de verdade. */
const GENERATED_FILE_NAME_PATTERNS = [
    /^audio_\d+\.(mp3|wav|ogg|webm)$/i,
    /^image_\d+\.(jpg|jpeg|png|gif|webp)$/i,
    /^video_\d+\.(mp4|avi|mov|webm)$/i,
    /^document_\d+\.(pdf|doc|docx|txt|xlsx|pptx)$/i,
    /^\d{8}_\d{6}_.*\.(pdf|doc|docx|txt|xlsx|pptx)$/i,
    /^file_\d+\.(pdf|doc|docx|txt|xlsx|pptx)$/i,
    /^untitled\.(pdf|doc|docx|txt|xlsx|pptx)$/i,
];

/** Rotulos genericos gravados quando a mensagem foi enviada sem legenda. */
const PLACEHOLDER_LABELS = [
    "Imagem",
    "Vídeo",
    "Áudio",
    "Documento",
    "Figurinha",
];

/**
 * Indica se o texto e apenas um nome de arquivo gerado automaticamente.
 *
 * @param text - Conteudo da mensagem, ja sem espacos nas pontas
 */
export const isGeneratedFileName = (text: string): boolean => {
    return GENERATED_FILE_NAME_PATTERNS.some((pattern) => pattern.test(text));
};

/**
 * Indica se o texto e um rotulo generico de tipo de midia.
 *
 * @param text - Conteudo da mensagem, ja sem espacos nas pontas
 */
export const isPlaceholderLabel = (text: string): boolean => {
    return PLACEHOLDER_LABELS.includes(text);
};

/**
 * Decide se o conteudo deve ser exibido como legenda abaixo da midia.
 *
 * @param content - Campo de conteudo da mensagem
 * @returns true apenas quando e uma legenda escrita por uma pessoa
 */
export const shouldShowCaption = (
    content: string | null | undefined
): boolean => {
    const trimmed = (content || "").trim();

    if (!trimmed) return false;

    return !isPlaceholderLabel(trimmed) && !isGeneratedFileName(trimmed);
};
