/**
 * Geracao do nome da instancia da Evolution API a partir do nome da clinica.
 */

/** Faixa Unicode dos sinais diacriticos combinantes (acentos). */
const COMBINING_MARKS = /[̀-ͯ]/g;

/**
 * Transforma o nome da clinica num slug seguro para usar como identificador
 * de instancia: minusculas, sem acento, sem caractere especial.
 *
 * @param clinicName - Nome da clinica como o usuario digitou
 * @returns Slug com no maximo 30 caracteres; string vazia se nada sobrar
 */
export function slugifyClinicName(clinicName: string): string {
    if (!clinicName) return "";

    return clinicName
        .toLowerCase()
        .normalize("NFD") // separa a letra do acento
        .replace(COMBINING_MARKS, "") // descarta os acentos
        .replace(/[^a-z0-9]/g, "_") // caractere especial vira _
        .replace(/_+/g, "_") // colapsa _ consecutivos
        .replace(/^_|_$/g, "") // remove _ das pontas
        .substring(0, 30);
}

/**
 * Monta o nome unico da instancia: slug da clinica + inicio do id do usuario.
 *
 * O sufixo garante unicidade quando duas clinicas tem o mesmo nome.
 *
 * @param clinicName - Nome da clinica
 * @param userId - UUID do usuario dono da instancia
 * @returns Nome da instancia, ex: "clinica_sao_jose_a1b2c3d4"
 */
export function buildInstanceName(clinicName: string, userId: string): string {
    return `${slugifyClinicName(clinicName)}_${userId.substring(0, 8)}`;
}
