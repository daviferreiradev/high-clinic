/**
 * Formata um número de telefone brasileiro para o padrão +55 (DD) NNNNN-NNNN
 * @param number - Número de telefone a ser formatado
 * @returns Número formatado no padrão brasileiro
 */
export const formatPhoneNumber = (number: string): string => {
    if (!number) return "";
    
    const cleaned = number.replace(/\D/g, "");
    
    // Para números com 13 dígitos (55 + DDD + 9 dígitos)
    if (cleaned.length === 13 && cleaned.startsWith("55")) {
        const ddd = cleaned.substring(2, 4);
        const firstPart = cleaned.substring(4, 9);
        const secondPart = cleaned.substring(9);
        return `+55 (${ddd}) ${firstPart}-${secondPart}`;
    }
    
    // Para números com 12 dígitos que começam com 55 (55 + DDD + 8 dígitos)
    if (cleaned.length === 12 && cleaned.startsWith("55")) {
        const ddd = cleaned.substring(2, 4);
        const firstPart = cleaned.substring(4, 8);
        const secondPart = cleaned.substring(8);
        return `+55 (${ddd}) 9${firstPart}-${secondPart}`;
    }
    
    // Para números com 11 dígitos (DDD + 9 dígitos)
    if (cleaned.length === 11) {
        const ddd = cleaned.substring(0, 2);
        const firstPart = cleaned.substring(2, 7);
        const secondPart = cleaned.substring(7);
        return `+55 (${ddd}) ${firstPart}-${secondPart}`;
    }
    
    // Para números com 10 dígitos (DDD + 8 dígitos)
    if (cleaned.length === 10) {
        const ddd = cleaned.substring(0, 2);
        const firstPart = cleaned.substring(2, 6);
        const secondPart = cleaned.substring(6);
        return `+55 (${ddd}) 9${firstPart}-${secondPart}`;
    }
    
    return number;
};

/**
 * Remove a formatação de um número de telefone, deixando apenas os dígitos
 * @param number - Número de telefone formatado
 * @returns Apenas os dígitos do número
 */
export const cleanPhoneNumber = (number: string): string => {
    return number.replace(/\D/g, "");
};

/**
 * Valida se um número de telefone brasileiro está em um formato válido
 * @param number - Número de telefone a ser validado
 * @returns true se o número for válido, false caso contrário
 */
export const isValidBrazilianPhone = (number: string): boolean => {
    const cleaned = cleanPhoneNumber(number);
    
    // Aceita números com 10, 11, 12 ou 13 dígitos
    if (cleaned.length < 10 || cleaned.length > 13) {
        return false;
    }
    
    // Se tem 12 ou 13 dígitos, deve começar com 55 (código do Brasil)
    if ((cleaned.length === 12 || cleaned.length === 13) && !cleaned.startsWith("55")) {
        return false;
    }
    
    return true;
};
