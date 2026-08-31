/**
 * Helpers de formatacao compartilhados.
 *
 * Estas funcoes estavam duplicadas em varios componentes com pequenas
 * divergencias de comportamento. Foram consolidadas aqui para ter uma
 * unica definicao testavel.
 */

/**
 * Formata um valor monetario no padrao brasileiro (R$ 1.234,56).
 *
 * Valor nulo/indefinido vira R$ 0,00. Zero tambem, mas por caminhos
 * diferentes: as copias antigas usavam `if (!value)`, o que colapsava
 * 0 e null no mesmo retorno. Aqui o zero passa pelo Intl normalmente.
 *
 * @param value - Valor em reais
 * @returns Valor formatado como moeda brasileira
 */
export const formatCurrency = (value: number | null | undefined): string => {
    const amount = value ?? 0;

    return new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
    }).format(amount);
};

/**
 * Extrai ate duas iniciais de um nome, para exibir em avatares.
 *
 * @param name - Nome completo do contato ou usuario
 * @param fallbackNumber - Numero de WhatsApp usado quando nao ha nome;
 *                         nesse caso retorna os dois ultimos digitos
 * @returns Iniciais em maiuscula, os dois ultimos digitos do numero, ou "?"
 */
export const getInitials = (
    name: string | null | undefined,
    fallbackNumber?: string
): string => {
    if (!name || name.trim() === "") {
        return fallbackNumber ? fallbackNumber.slice(-2) : "?";
    }

    return name
        .trim()
        .split(/\s+/)
        .map((word) => word[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);
};

/**
 * Formata um tamanho em bytes para a unidade legivel mais proxima.
 *
 * @param bytes - Tamanho do arquivo em bytes
 * @returns Tamanho formatado, ex: "1.5 MB"
 */
export const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";

    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
};

/**
 * Formata uma duracao em segundos como m:ss, para players de audio.
 *
 * @param seconds - Duracao em segundos
 * @returns Duracao no formato m:ss; "0:00" para valores nao finitos
 */
export const formatDuration = (seconds: number): string => {
    if (!isFinite(seconds) || seconds < 0) return "0:00";

    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60)
        .toString()
        .padStart(2, "0");

    return `${mins}:${secs}`;
};

export type MediaType = "image" | "video" | "audio" | "document";

/**
 * Classifica um MIME type na categoria de midia usada pela Evolution API.
 *
 * @param mimeType - MIME type do arquivo
 * @returns Categoria da midia; "document" para qualquer tipo desconhecido
 */
export const getMediaType = (mimeType: string): MediaType => {
    if (!mimeType) return "document";
    if (mimeType.startsWith("image/")) return "image";
    if (mimeType.startsWith("video/")) return "video";
    if (mimeType.startsWith("audio/")) return "audio";
    return "document";
};
