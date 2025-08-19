import { useState, useEffect, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Search, Zap, Copy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import { useToast } from "@/hooks/use-toast";
import { Database } from "@/types/database.types";

type QuickResponse = Database["public"]["Tables"]["quick_responses"]["Row"];

interface QuickResponseModalProps {
    open: boolean;
    onClose: () => void;
    onSelectResponse: (content: string) => void;
}

export const QuickResponseModal = ({
    open,
    onClose,
    onSelectResponse,
}: QuickResponseModalProps) => {
    const { user } = useAuth();
    const { toast } = useToast();
    const [responses, setResponses] = useState<QuickResponse[]>([]);
    const [filteredResponses, setFilteredResponses] = useState<QuickResponse[]>([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [loading, setLoading] = useState(true);

    const loadResponses = useCallback(async () => {
        if (!user?.id) return;

        try {
            setLoading(true);
            const { data, error } = await supabase
                .from("quick_responses")
                .select("*")
                .eq("user_id", user.id)
                .order("usage_count", { ascending: false });

            if (error) throw error;
            setResponses(data || []);
        } catch (error) {
            console.error("Erro ao carregar respostas rápidas:", error);
            toast({
                title: "Erro",
                description: "Não foi possível carregar as respostas rápidas.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    }, [user?.id, toast]);

    useEffect(() => {
        if (open && user?.id) {
            loadResponses();
        }
    }, [open, user?.id, loadResponses]);

    useEffect(() => {
        const filtered = responses.filter(
            (response) =>
                response.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                response.shortcut.toLowerCase().includes(searchTerm.toLowerCase()) ||
                response.content.toLowerCase().includes(searchTerm.toLowerCase())
        );
        setFilteredResponses(filtered);
    }, [responses, searchTerm]);

    const handleSelectResponse = async (response: QuickResponse) => {
        // Incrementar contador de uso
        try {
            await supabase
                .from("quick_responses")
                .update({ usage_count: (response.usage_count || 0) + 1 })
                .eq("id", response.id);
        } catch (error) {
            console.error("Erro ao atualizar contador:", error);
        }

        onSelectResponse(response.content);
        onClose();
        setSearchTerm("");
    };

    const handleCopyResponse = async (response: QuickResponse, event: React.MouseEvent) => {
        event.stopPropagation();
        
        try {
            await navigator.clipboard.writeText(response.content);
            toast({
                title: "Copiado!",
                description: "Resposta copiada para a área de transferência.",
            });
        } catch (error) {
            console.error("Erro ao copiar:", error);
            toast({
                title: "Erro",
                description: "Não foi possível copiar o texto.",
                variant: "destructive",
            });
        }
    };

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-md max-h-[80vh]">
                <DialogHeader>
                    <DialogTitle className="flex items-center">
                        <Zap className="w-5 h-5 mr-2" />
                        Respostas Rápidas
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4">
                    {/* Campo de busca */}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                            placeholder="Buscar respostas..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10"
                        />
                    </div>

                    {/* Lista de respostas */}
                    <ScrollArea className="h-[400px]">
                        {loading ? (
                            <div className="flex items-center justify-center py-8">
                                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                            </div>
                        ) : (
                            <>
                                {filteredResponses.length === 0 ? (
                                    <div className="text-center py-8 text-muted-foreground">
                                        {searchTerm ? (
                                            <>
                                                <Search className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                                <p>Nenhuma resposta encontrada</p>
                                                <p className="text-sm">Tente buscar por outro termo</p>
                                            </>
                                        ) : (
                                            <>
                                                <Zap className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                                <p>Nenhuma resposta rápida cadastrada</p>
                                                <p className="text-sm">Vá para Respostas Rápidas para criar</p>
                                            </>
                                        )}
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {filteredResponses.map((response) => (
                                            <button
                                                key={response.id}
                                                type="button"
                                                className="w-full p-3 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors group text-left"
                                                onClick={() => handleSelectResponse(response)}
                                            >
                                                <div className="flex items-start justify-between mb-2">
                                                    <h4 className="font-medium text-sm">{response.name}</h4>
                                                    <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-6 w-6 p-0"
                                                            onClick={(e) => handleCopyResponse(response, e)}
                                                            title="Copiar"
                                                        >
                                                            <Copy className="w-3 h-3" />
                                                        </Button>
                                                        <Badge variant="outline" className="text-xs">
                                                            /{response.shortcut}
                                                        </Badge>
                                                    </div>
                                                </div>
                                                <p className="text-xs text-muted-foreground line-clamp-2">
                                                    {response.content}
                                                </p>
                                                {(response.usage_count || 0) > 0 && (
                                                    <p className="text-xs text-muted-foreground mt-2">
                                                        Usado {response.usage_count} vezes
                                                    </p>
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </>
                        )}
                    </ScrollArea>

                    <div className="text-xs text-muted-foreground text-center border-t pt-5">
                        💡 <b>Dica:</b> Digite /{`{atalho}`} no chat para usar uma resposta rápida
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};
