/**
 * Utilitário para formatar datas para campo TIMESTAMP WITHOUT TIME ZONE
 * Preserva o horário local exato sem conversão de timezone
 */

/**
 * Formata uma data para salvar no banco como TIMESTAMP WITHOUT TIME ZONE
 * @param date - Data local selecionada pelo usuário
 * @returns String no formato 'YYYY-MM-DD HH:mm:ss' (sem timezone)
 */
export const formatLocalDateTime = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
};

/**
 * Converte string do banco para Date object
 * @param dateTimeString - String do campo TIMESTAMP WITHOUT TIME ZONE
 * @returns Date object representando o horário local
 */
export const parseLocalDateTime = (dateTimeString: string): Date => {
    return new Date(dateTimeString);
};
