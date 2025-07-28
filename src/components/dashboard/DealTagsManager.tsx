import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Plus, X } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

interface Tag {
    id: string;
    name: string;
    color: string;
    user_id: string;
    created_at: string;
}

interface DealTag {
    id: string;
    deal_id: string;
    tag_id: string;
    tag: Tag;
}

interface DealTagsManagerProps {
    dealId: string;
    dealTags?: DealTag[];
    onTagsChange?: (tags: DealTag[]) => void;
    maxTags?: number;
}

export const DealTagsManager = ({
    dealId,
    dealTags = [],
    onTagsChange,
    maxTags = 3,
}: DealTagsManagerProps) => {
    const { user } = useAuth();
    const { toast } = useToast();
    const [availableTags, setAvailableTags] = useState<Tag[]>([]);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [loading, setLoading] = useState(false);

    const fetchAvailableTags = useCallback(async () => {
        if (!user?.id) return;

        try {
            const { data, error } = await supabase
                .from("tags")
                .select("*")
                .eq("user_id", user.id)
                .order("name");

            if (error) {
                console.error("Error fetching tags:", error);
                return;
            }

            setAvailableTags(data || []);
        } catch (error) {
            console.error("Error fetching tags:", error);
        }
    }, [user?.id]);

    useEffect(() => {
        if (user) {
            fetchAvailableTags();
        }
    }, [user, fetchAvailableTags]);

    const addTagToDeal = async (tagId: string) => {
        if (!user?.id) return;

        try {
            setLoading(true);
            const { data, error } = await supabase
                .from("deal_tags")
                .insert([
                    {
                        deal_id: dealId,
                        tag_id: tagId,
                    },
                ])
                .select()
                .single();

            if (error) throw error;

            // Fetch the tag details separately
            const { data: tagData, error: tagError } = await supabase
                .from("tags")
                .select("*")
                .eq("id", tagId)
                .single();

            if (tagError) throw tagError;

            const newDealTag: DealTag = {
                id: data.id,
                deal_id: data.deal_id,
                tag_id: data.tag_id,
                tag: tagData,
            };

            const newDealTags = [...dealTags, newDealTag];
            if (onTagsChange) {
                onTagsChange(newDealTags);
            }

            toast({
                title: "Tag adicionada!",
                description: "A tag foi adicionada ao card com sucesso.",
            });
        } catch (error) {
            console.error("Error adding tag to deal:", error);
            toast({
                title: "Erro ao adicionar tag",
                description:
                    "Não foi possível adicionar a tag. Tente novamente.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const removeTagFromDeal = async (dealTagId: string) => {
        if (!user?.id) return;

        try {
            const { error } = await supabase
                .from("deal_tags")
                .delete()
                .eq("id", dealTagId);

            if (error) throw error;

            const newDealTags = dealTags.filter((dt) => dt.id !== dealTagId);
            if (onTagsChange) {
                onTagsChange(newDealTags);
            }

            toast({
                title: "Tag removida!",
                description: "A tag foi removida do card com sucesso.",
            });
        } catch (error) {
            console.error("Error removing tag from deal:", error);
            toast({
                title: "Erro ao remover tag",
                description: "Não foi possível remover a tag. Tente novamente.",
                variant: "destructive",
            });
        }
    };

    const truncateTagName = (name: string, maxLength: number = 12) => {
        return name.length > maxLength
            ? `${name.substring(0, maxLength)}...`
            : name;
    };

    const getUnusedTags = () => {
        const usedTagIds = dealTags.map((dt) => dt.tag_id);
        return availableTags.filter((tag) => !usedTagIds.includes(tag.id));
    };

    const canAddMoreTags = dealTags.length < maxTags;
    const unusedTags = getUnusedTags();

    return (
        <div className="flex items-center gap-1 flex-wrap">
            {/* Display existing tags */}
            {dealTags.map((dealTag) => (
                <div key={dealTag.id} className="relative group">
                    <Badge
                        variant="secondary"
                        className="text-xs cursor-pointer hover:opacity-80 pr-6"
                        style={{
                            backgroundColor: `${dealTag.tag.color}20`,
                            color: dealTag.tag.color,
                            borderColor: `${dealTag.tag.color}40`,
                        }}
                        title={dealTag.tag.name}
                    >
                        {truncateTagName(dealTag.tag.name)}
                        <Button
                            variant="ghost"
                            size="sm"
                            className="absolute right-0 top-0 h-full w-4 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => removeTagFromDeal(dealTag.id)}
                        >
                            <X className="w-2 h-2" />
                        </Button>
                    </Badge>
                </div>
            ))}

            {/* Add tag button */}
            {canAddMoreTags && (
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0 rounded-full border border-dashed border-muted-foreground/50 hover:border-muted-foreground"
                        >
                            <Plus className="w-3 h-3" />
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                        <DialogHeader>
                            <DialogTitle>Adicionar Tags</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-3">
                            {availableTags.length === 0 ? (
                                <div className="text-center py-4 space-y-3">
                                    <p className="text-sm text-muted-foreground">
                                        Você ainda não criou nenhuma tag.
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Vá para "Gerenciar Tags" para criar suas
                                        primeiras tags.
                                    </p>
                                </div>
                            ) : unusedTags.length === 0 ? (
                                <p className="text-sm text-muted-foreground text-center py-4">
                                    Todas as tags disponíveis já foram
                                    adicionadas.
                                </p>
                            ) : (
                                <div className="grid grid-cols-2 gap-2">
                                    {unusedTags.map((tag) => (
                                        <Button
                                            key={tag.id}
                                            variant="outline"
                                            size="sm"
                                            className="justify-start"
                                            onClick={() => {
                                                addTagToDeal(tag.id);
                                                setIsDialogOpen(false);
                                            }}
                                            disabled={loading}
                                        >
                                            <div
                                                className="w-3 h-3 rounded-full mr-2"
                                                style={{
                                                    backgroundColor: tag.color,
                                                }}
                                            />
                                            {truncateTagName(tag.name, 15)}
                                        </Button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </DialogContent>
                </Dialog>
            )}
        </div>
    );
};
