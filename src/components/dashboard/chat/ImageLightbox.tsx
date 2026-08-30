import { useState, useEffect } from "react";
import { X, Download, ZoomIn, ZoomOut, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";

interface ImageLightboxProps {
    isOpen: boolean;
    onClose: () => void;
    imageUrl: string;
    altText?: string;
}

export const ImageLightbox = ({
    isOpen,
    onClose,
    imageUrl,
    altText = "Imagem",
}: ImageLightboxProps) => {
    const [scale, setScale] = useState(1);
    const [rotation, setRotation] = useState(0);

    const handleZoomIn = () => {
        setScale((prev) => Math.min(prev + 0.25, 3));
    };

    const handleZoomOut = () => {
        setScale((prev) => Math.max(prev - 0.25, 0.5));
    };

    const handleRotate = () => {
        setRotation((prev) => (prev + 90) % 360);
    };

    const handleDownload = () => {
        const link = document.createElement("a");
        link.href = imageUrl;
        link.download = altText || "imagem";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const resetView = () => {
        setScale(1);
        setRotation(0);
    };

    // Reset when dialog opens
    const handleOpenChange = (open: boolean) => {
        if (!open) {
            onClose();
            setScale(1);
            setRotation(0);
        }
    };

    // Handle keyboard shortcuts
    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            switch (e.key) {
                case "Escape":
                    onClose();
                    break;
                case "+":
                case "=":
                    e.preventDefault();
                    handleZoomIn();
                    break;
                case "-":
                    e.preventDefault();
                    handleZoomOut();
                    break;
                case "r":
                case "R":
                    e.preventDefault();
                    handleRotate();
                    break;
                case "0":
                    e.preventDefault();
                    resetView();
                    break;
            }
        };

        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, onClose]);

    return (
        <Dialog open={isOpen} onOpenChange={handleOpenChange}>
            <DialogContent className="max-w-[40vw] max-h-[95vh] p-0 bg-black/95 border-none">
                {/* Header com controles */}
                <div className="absolute top-4 right-4 z-50 flex gap-2">
                    <Button
                        variant="secondary"
                        size="icon"
                        onClick={handleZoomOut}
                        disabled={scale <= 0.5}
                        className="bg-black/50 hover:bg-black/70 text-white border-none"
                        title="Diminuir zoom (-)"
                    >
                        <ZoomOut className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="secondary"
                        size="icon"
                        onClick={handleZoomIn}
                        disabled={scale >= 3}
                        className="bg-black/50 hover:bg-black/70 text-white border-none"
                        title="Aumentar zoom (+)"
                    >
                        <ZoomIn className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="secondary"
                        size="icon"
                        onClick={handleRotate}
                        className="bg-black/50 hover:bg-black/70 text-white border-none"
                        title="Girar imagem (R)"
                    >
                        <RotateCw className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="secondary"
                        size="icon"
                        onClick={handleDownload}
                        className="bg-black/50 hover:bg-black/70 text-white border-none"
                        title="Baixar imagem"
                    >
                        <Download className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="secondary"
                        size="icon"
                        onClick={onClose}
                        className="bg-black/50 hover:bg-black/70 text-white border-none"
                        title="Fechar (Esc)"
                    >
                        <X className="h-4 w-4" />
                    </Button>
                </div>

                {/* Indicadores na esquerda */}
                <div className="absolute top-4 left-4 z-50 space-y-2">
                    <div className="bg-black/50 text-white px-3 py-1 rounded-md text-sm">
                        {Math.round(scale * 100)}%
                    </div>
                    {rotation > 0 && (
                        <div className="bg-black/50 text-white px-3 py-1 rounded-md text-sm">
                            {rotation}°
                        </div>
                    )}
                </div>

                {/* Container da imagem */}
                <div
                    className="w-full h-full flex items-center justify-center overflow-auto p-4 cursor-pointer"
                    onClick={resetView}
                >
                    <img
                        src={imageUrl}
                        alt={altText}
                        className="max-w-none transition-transform duration-200 ease-in-out select-none"
                        style={{
                            transform: `scale(${scale}) rotate(${rotation}deg)`,
                            maxHeight:
                                scale === 1 && rotation === 0 ? "85vh" : "none",
                            maxWidth:
                                scale === 1 && rotation === 0 ? "85vw" : "none",
                        }}
                        onClick={(e) => e.stopPropagation()}
                        draggable={false}
                    />
                </div>
            </DialogContent>
        </Dialog>
    );
};
