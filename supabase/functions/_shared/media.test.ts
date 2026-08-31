// Edge functions rodam fora do browser: sem DOM, mais rapido e sem
// conflito de realm entre Uint8Array do jsdom e do Node.
// @vitest-environment node

import { describe, it, expect } from "vitest";
import { getFileExtension, sniffContentType, appInfoFor } from "./media";

describe("getFileExtension", () => {
    it("prioriza a extensao do nome do arquivo sobre o MIME type", () => {
        expect(
            getFileExtension({
                fileName: "contrato.pdf",
                contentType: "image/jpeg",
            })
        ).toBe(".pdf");
    });

    it("usa a ultima extensao em nome com varios pontos", () => {
        expect(getFileExtension({ fileName: "backup.tar.gz" })).toBe(".gz");
        expect(getFileExtension({ fileName: "relatorio.v2.docx" })).toBe(
            ".docx"
        );
    });

    it("mapeia MIME de imagem", () => {
        expect(getFileExtension({ contentType: "image/jpeg" })).toBe(".jpg");
        expect(getFileExtension({ contentType: "image/png" })).toBe(".png");
        expect(getFileExtension({ contentType: "image/webp" })).toBe(".webp");
    });

    it("mapeia MIME de video e audio", () => {
        expect(getFileExtension({ contentType: "video/mp4" })).toBe(".mp4");
        expect(getFileExtension({ contentType: "audio/mpeg" })).toBe(".mp3");
        expect(getFileExtension({ contentType: "audio/ogg" })).toBe(".ogg");
    });

    it("mapeia MIME de documento", () => {
        expect(getFileExtension({ contentType: "application/pdf" })).toBe(
            ".pdf"
        );
        expect(
            getFileExtension({
                contentType:
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            })
        ).toBe(".docx");
    });

    it("cai no padrao da categoria quando o MIME e desconhecido", () => {
        expect(
            getFileExtension({
                contentType: "application/x-desconhecido",
                mediaType: "image",
            })
        ).toBe(".jpg");
        expect(getFileExtension({ mediaType: "video" })).toBe(".mp4");
        expect(getFileExtension({ mediaType: "audio" })).toBe(".mp3");
        expect(getFileExtension({ mediaType: "document" })).toBe(".pdf");
    });

    it("usa .webp para figurinha", () => {
        expect(getFileExtension({ mediaType: "sticker" })).toBe(".webp");
    });

    it("cai em .bin quando nada identifica o arquivo", () => {
        expect(getFileExtension({})).toBe(".bin");
        expect(getFileExtension({ contentType: "tipo/inexistente" })).toBe(
            ".bin"
        );
        expect(getFileExtension({ mediaType: "categoria_nova" })).toBe(".bin");
    });

    it("ignora nome de arquivo sem ponto e segue para o MIME", () => {
        expect(
            getFileExtension({ fileName: "semextensao", contentType: "image/png" })
        ).toBe(".png");
    });

    // Comportamento degenerado herdado da implementacao original: um nome
    // terminado em ponto produz apenas ".". Documentado, nao corrigido.
    it("produz apenas um ponto quando o nome termina em ponto", () => {
        expect(getFileExtension({ fileName: "arquivo." })).toBe(".");
    });

    it("aceita os dois MIME types de JPEG", () => {
        expect(getFileExtension({ contentType: "image/jpeg" })).toBe(".jpg");
        expect(getFileExtension({ contentType: "image/jpg" })).toBe(".jpg");
    });
});

describe("sniffContentType", () => {
    const bytes = (...values: number[]) => new Uint8Array(values);

    it("identifica JPEG", () => {
        expect(sniffContentType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe(
            "image/jpeg"
        );
    });

    it("identifica PNG", () => {
        expect(
            sniffContentType(
                bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00)
            )
        ).toBe("image/png");
    });

    it("identifica GIF", () => {
        expect(sniffContentType(bytes(0x47, 0x49, 0x46, 0x38, 0x39))).toBe(
            "image/gif"
        );
    });

    it("identifica PDF", () => {
        expect(sniffContentType(bytes(0x25, 0x50, 0x44, 0x46, 0x2d))).toBe(
            "application/pdf"
        );
    });

    it("identifica OGG", () => {
        expect(sniffContentType(bytes(0x4f, 0x67, 0x67, 0x53, 0x00))).toBe(
            "audio/ogg"
        );
    });

    it("identifica MP4", () => {
        expect(
            sniffContentType(
                bytes(0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70)
            )
        ).toBe("video/mp4");
    });

    // O header RIFF traz 4 bytes de tamanho entre "RIFF" e "WEBP" que variam
    // por arquivo; a assinatura usa -1 como coringa nessas posicoes.
    it("identifica WebP ignorando os bytes de tamanho do header RIFF", () => {
        const webp = (...size: number[]) =>
            bytes(
                0x52, 0x49, 0x46, 0x46, // "RIFF"
                ...size,
                0x57, 0x45, 0x42, 0x50 // "WEBP"
            );

        expect(sniffContentType(webp(0x1a, 0x2b, 0x3c, 0x4d))).toBe(
            "image/webp"
        );
        expect(sniffContentType(webp(0xff, 0xff, 0xff, 0xff))).toBe(
            "image/webp"
        );
    });

    it("nao identifica RIFF que nao seja WebP", () => {
        const wav = bytes(
            0x52, 0x49, 0x46, 0x46,
            0x00, 0x00, 0x00, 0x00,
            0x57, 0x41, 0x56, 0x45 // "WAVE"
        );

        expect(sniffContentType(wav)).toBeUndefined();
    });

    it("retorna undefined para conteudo desconhecido", () => {
        expect(sniffContentType(bytes(0x01, 0x02, 0x03, 0x04))).toBeUndefined();
    });

    it("retorna undefined quando ha bytes de menos para comparar", () => {
        expect(sniffContentType(bytes(0xff, 0xd8))).toBeUndefined();
        expect(sniffContentType(bytes())).toBeUndefined();
    });
});

describe("appInfoFor", () => {
    const decode = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

    it("retorna o rotulo especifico de cada tipo de midia", () => {
        expect(decode(appInfoFor("image"))).toBe("WhatsApp Image Keys");
        expect(decode(appInfoFor("video"))).toBe("WhatsApp Video Keys");
        expect(decode(appInfoFor("audio"))).toBe("WhatsApp Audio Keys");
        expect(decode(appInfoFor("document"))).toBe("WhatsApp Document Keys");
    });

    it("trata figurinha com as chaves de imagem", () => {
        expect(decode(appInfoFor("sticker"))).toBe("WhatsApp Image Keys");
    });

    it("cai nas chaves de imagem para tipo desconhecido", () => {
        expect(decode(appInfoFor("tipo_novo"))).toBe("WhatsApp Image Keys");
        expect(decode(appInfoFor(""))).toBe("WhatsApp Image Keys");
    });

    it("retorna bytes, nao string", () => {
        expect(appInfoFor("image")).toBeInstanceOf(Uint8Array);
    });
});
