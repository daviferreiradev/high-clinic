/**
 * Validacao de formularios.
 *
 * As regras estavam reimplementadas dentro de cada modal, com divergencias
 * entre si. Consolidadas aqui como funcoes puras: recebem os campos e
 * devolvem um mapa de erros (vazio = valido).
 */

import { cleanPhoneNumber, isValidBrazilianPhone } from "./phone-utils";

export interface ContactFormFields {
    name: string;
    whatsapp_number: string;
    email?: string;
}

export interface ContactFormErrors {
    name: string;
    whatsapp_number: string;
    email: string;
}

export interface DealFormFields {
    title: string;
    contact_id: string;
    value?: string;
}

export type DealFormErrors = Record<string, string>;

/**
 * Valida um email de forma simples: algo, arroba, algo, ponto, algo.
 *
 * @param email - Email a validar
 * @returns true se o formato for aceitavel
 */
export const isValidEmail = (email: string): boolean => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};

/**
 * Valida o formulario de contato.
 *
 * Nome e WhatsApp sao obrigatorios; email e opcional mas, se preenchido,
 * precisa ter formato valido.
 *
 * @param fields - Campos do formulario
 * @returns Mapa de erros; string vazia em cada campo significa valido
 */
export const validateContactForm = (
    fields: ContactFormFields
): ContactFormErrors => {
    const errors: ContactFormErrors = {
        name: "",
        whatsapp_number: "",
        email: "",
    };

    if (!fields.name.trim()) {
        errors.name = "Nome é obrigatório";
    }

    if (!fields.whatsapp_number.trim()) {
        errors.whatsapp_number = "WhatsApp é obrigatório";
    } else {
        const cleaned = cleanPhoneNumber(fields.whatsapp_number);

        if (!isValidBrazilianPhone(cleaned)) {
            errors.whatsapp_number =
                "Número de WhatsApp inválido. Use o formato: (11) 99999-9999";
        } else if (cleaned.length < 10) {
            errors.whatsapp_number = "Número deve ter pelo menos 10 dígitos";
        }
    }

    if (fields.email?.trim() && !isValidEmail(fields.email)) {
        errors.email = "Email inválido";
    }

    return errors;
};

/**
 * Valida o formulario de negociacao.
 *
 * Unifica as regras de CreateDealModal e EditDealModal, que divergiam: o
 * Edit checava `Number(value) < 0` fora do guard de campo preenchido, o que
 * fazia `Number("")` virar 0 e passar. Aqui o valor so e checado quando
 * preenchido de fato.
 *
 * @param fields - Campos do formulario
 * @returns Mapa de erros; objeto vazio significa valido
 */
export const validateDealForm = (fields: DealFormFields): DealFormErrors => {
    const errors: DealFormErrors = {};

    if (!fields.title.trim()) {
        errors.title = "Título é obrigatório";
    }

    if (!fields.contact_id) {
        errors.contact_id = "Contato é obrigatório";
    }

    const rawValue = fields.value?.trim();
    if (rawValue) {
        const parsed = Number(rawValue);

        if (isNaN(parsed)) {
            errors.value = "Valor deve ser um número válido";
        } else if (parsed < 0) {
            errors.value = "Valor não pode ser negativo";
        }
    }

    return errors;
};

/**
 * Conveniencia: um mapa de erros e valido quando nenhum campo tem mensagem.
 *
 * @param errors - Mapa de erros retornado por um validador
 * @returns true se nao ha nenhum erro
 */
export const isFormValid = (errors: object): boolean => {
    return Object.values(errors).every((message) => !message);
};

/**
 * Normaliza um numero de WhatsApp para o formato salvo no banco:
 * apenas digitos, sempre com o codigo do pais 55 na frente.
 *
 * @param number - Numero digitado pelo usuario, com ou sem mascara
 * @returns Numero com prefixo 55 e somente digitos
 */
export const normalizeWhatsAppNumber = (number: string): string => {
    const cleaned = cleanPhoneNumber(number);

    if (!cleaned) return "";

    return cleaned.startsWith("55") ? cleaned : `55${cleaned}`;
};
