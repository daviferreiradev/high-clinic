// Edge functions rodam fora do browser: sem DOM, mais rapido e sem
// conflito de realm entre Uint8Array do jsdom e do Node.
// @vitest-environment node

import { describe, it, expect } from "vitest";
import { mapToDbMessageType, buildContentToSave } from "./message-mapping";

describe("mapToDbMessageType", () => {
    it("mapeia mensagem de texto", () => {
        expect(mapToDbMessageType({ message_type: "text" })).toBe("text");
    });

    // O frontend manda "voice" para a Evolution API tratar como audio de
    // microfone, mas a coluna message_type so aceita "audio".
    it("grava mensagem de voz como audio", () => {
        expect(mapToDbMessageType({ message_type: "voice" })).toBe("audio");
    });

    it("mapeia cada categoria de midia", () => {
        expect(
            mapToDbMessageType({ message_type: "media", mediatype: "image" })
        ).toBe("image");
        expect(
            mapToDbMessageType({ message_type: "media", mediatype: "video" })
        ).toBe("video");
        expect(
            mapToDbMessageType({ message_type: "media", mediatype: "audio" })
        ).toBe("audio");
        expect(
            mapToDbMessageType({ message_type: "media", mediatype: "document" })
        ).toBe("document");
    });

    it("usa document como padrao para categoria desconhecida ou ausente", () => {
        expect(
            mapToDbMessageType({ message_type: "media", mediatype: "sticker" })
        ).toBe("document");
        expect(mapToDbMessageType({ message_type: "media" })).toBe("document");
        expect(mapToDbMessageType({})).toBe("document");
    });

    it("da precedencia ao tipo de voz sobre a categoria de midia", () => {
        expect(
            mapToDbMessageType({ message_type: "voice", mediatype: "document" })
        ).toBe("audio");
    });
});

describe("buildContentToSave", () => {
    it("usa o texto da mensagem quando o tipo e texto", () => {
        expect(
            buildContentToSave({ message_type: "text", message: "Olá!" })
        ).toBe("Olá!");
    });

    it("grava um rotulo fixo para mensagem de voz", () => {
        expect(buildContentToSave({ message_type: "voice" })).toBe(
            "Mensagem de voz"
        );
    });

    it("ignora a legenda em mensagem de voz", () => {
        expect(
            buildContentToSave({
                message_type: "voice",
                caption: "nao deve aparecer",
            })
        ).toBe("Mensagem de voz");
    });

    it("usa a legenda quando o usuario escreveu uma", () => {
        expect(
            buildContentToSave({
                message_type: "media",
                mediatype: "image",
                caption: "Resultado do procedimento",
            })
        ).toBe("Resultado do procedimento");
    });

    it("remove espacos das pontas da legenda", () => {
        expect(
            buildContentToSave({
                message_type: "media",
                mediatype: "image",
                caption: "   Antes e depois   ",
            })
        ).toBe("Antes e depois");
    });

    it("cai no rotulo generico quando a legenda esta vazia ou so tem espacos", () => {
        expect(
            buildContentToSave({ message_type: "media", mediatype: "image" })
        ).toBe("Imagem");
        expect(
            buildContentToSave({
                message_type: "media",
                mediatype: "image",
                caption: "   ",
            })
        ).toBe("Imagem");
    });

    it("usa o rotulo generico de cada tipo de midia", () => {
        expect(
            buildContentToSave({ message_type: "media", mediatype: "video" })
        ).toBe("Vídeo");
        expect(
            buildContentToSave({ message_type: "media", mediatype: "audio" })
        ).toBe("Áudio");
        expect(
            buildContentToSave({
                message_type: "media",
                mediatype: "document",
            })
        ).toBe("Arquivo");
    });

    it("retorna string vazia para texto sem conteudo", () => {
        expect(buildContentToSave({ message_type: "text" })).toBe("");
    });
});
