import { describe, it, expect } from "vitest";
import {
    shouldShowCaption,
    isGeneratedFileName,
    isPlaceholderLabel,
} from "./caption-utils";

describe("isPlaceholderLabel", () => {
    it("reconhece os rotulos genericos de midia", () => {
        expect(isPlaceholderLabel("Imagem")).toBe(true);
        expect(isPlaceholderLabel("Vídeo")).toBe(true);
        expect(isPlaceholderLabel("Áudio")).toBe(true);
        expect(isPlaceholderLabel("Documento")).toBe(true);
        expect(isPlaceholderLabel("Figurinha")).toBe(true);
    });

    it("distingue maiuscula e acento", () => {
        expect(isPlaceholderLabel("imagem")).toBe(false);
        expect(isPlaceholderLabel("Video")).toBe(false);
    });

    it("nao confunde legenda que apenas contem o rotulo", () => {
        expect(isPlaceholderLabel("Imagem do antes e depois")).toBe(false);
    });
});

describe("isGeneratedFileName", () => {
    it("reconhece audio gerado com timestamp", () => {
        expect(isGeneratedFileName("audio_1725312000.mp3")).toBe(true);
        expect(isGeneratedFileName("audio_123.ogg")).toBe(true);
    });

    it("reconhece imagem, video e documento gerados", () => {
        expect(isGeneratedFileName("image_456.jpg")).toBe(true);
        expect(isGeneratedFileName("video_789.mp4")).toBe(true);
        expect(isGeneratedFileName("document_101.pdf")).toBe(true);
    });

    it("reconhece documento com prefixo de data e hora", () => {
        expect(isGeneratedFileName("20250903_141530_contrato.pdf")).toBe(true);
    });

    it("reconhece arquivo generico e sem titulo", () => {
        expect(isGeneratedFileName("file_999.docx")).toBe(true);
        expect(isGeneratedFileName("untitled.pdf")).toBe(true);
    });

    it("ignora diferenca de maiuscula na extensao", () => {
        expect(isGeneratedFileName("audio_123.MP3")).toBe(true);
        expect(isGeneratedFileName("IMAGE_456.JPG")).toBe(true);
    });

    it("nao marca nome de arquivo escolhido por uma pessoa", () => {
        expect(isGeneratedFileName("orcamento-junho.pdf")).toBe(false);
        expect(isGeneratedFileName("audio.mp3")).toBe(false);
        expect(isGeneratedFileName("audio_abc.mp3")).toBe(false);
    });

    it("nao marca quando a extensao nao esta na lista do padrao", () => {
        expect(isGeneratedFileName("audio_123.flac")).toBe(false);
        expect(isGeneratedFileName("image_456.bmp")).toBe(false);
    });
});

describe("shouldShowCaption", () => {
    it("exibe legenda escrita por uma pessoa", () => {
        expect(shouldShowCaption("Olha o resultado do procedimento!")).toBe(
            true
        );
        expect(shouldShowCaption("Segue o orçamento")).toBe(true);
    });

    it("esconde conteudo vazio, so espacos, nulo ou indefinido", () => {
        expect(shouldShowCaption("")).toBe(false);
        expect(shouldShowCaption("   ")).toBe(false);
        expect(shouldShowCaption(null)).toBe(false);
        expect(shouldShowCaption(undefined)).toBe(false);
    });

    it("esconde rotulo generico de tipo de midia", () => {
        expect(shouldShowCaption("Imagem")).toBe(false);
        expect(shouldShowCaption("Documento")).toBe(false);
    });

    it("esconde nome de arquivo gerado automaticamente", () => {
        expect(shouldShowCaption("audio_1725312000.mp3")).toBe(false);
        expect(shouldShowCaption("20250903_141530_contrato.pdf")).toBe(false);
    });

    it("ignora espacos nas pontas ao decidir", () => {
        expect(shouldShowCaption("  Imagem  ")).toBe(false);
        expect(shouldShowCaption("  Olha isso  ")).toBe(true);
    });

    it("exibe legenda que menciona um tipo de midia dentro da frase", () => {
        expect(shouldShowCaption("Imagem do antes e depois")).toBe(true);
    });
});
