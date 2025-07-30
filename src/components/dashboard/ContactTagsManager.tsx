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

interface ContactTag {
    id: string;
    contact_id: string;
    tag_id: string;
    tag: Tag;
}

interface ContactTagsManagerProps {
    contactId: string;
    maxTags?: number;
}

export const ContactTagsManager = ({
    contactId,
    maxTags = 3,
}: ContactTagsManagerProps) => {
    const { user } = useAuth();
    const { toast } = useToast();
    const [contactTags, setContactTags] = useState<ContactTag[]>([]);
    const [availableTags, setAvailableTags] = useState<Tag[]>([]);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [loading, setLoading] = useState(false);

    const fetchContactTags = useCallback(async () => {
        if (!user?.id || !contactId) return;

        try {
            const { data: contactTagsData, error } = await supabase
                .from("contact_tags")
                .select(
                    `
                    id,
                    contact_id,
                    tag_id
                `
                )
                .eq("contact_id", contactId);

            if (error) {
                console.error("Error fetching contact tags:", error);
                return;
            }

            if (!contactTagsData || contactTagsData.length === 0) {
                setContactTags([]);
                return;
            }

            // Fetch tags separately
            const tagIds = contactTagsData.map((ct) => ct.tag_id);
            const { data: tagsData, error: tagsError } = await supabase
                .from("tags")
                .select("*")
                .in("id", tagIds);

            if (tagsError) {
                console.error("Error fetching tags:", tagsError);
                return;
            }

            // Combine contact_tags with their tag data
            const contactTagsWithTags = contactTagsData
                .map((ct) => {
                    const tag = tagsData?.find((t) => t.id === ct.tag_id);
                    return {
                        ...ct,
                        tag: tag!,
                    };
                })
                .filter((ct) => ct.tag); // Only include if tag was found

            setContactTags(contactTagsWithTags);
        } catch (error) {
            console.error("Error fetching contact tags:", error);
        }
    }, [user?.id, contactId]);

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
            fetchContactTags();
            fetchAvailableTags();
        }
    }, [user, fetchContactTags, fetchAvailableTags]);

    const addTagToContact = async (tagId: string) => {
        if (!user?.id) return;

        try {
            setLoading(true);
            const { data, error } = await supabase
                .from("contact_tags")
                .insert([
                    {
                        contact_id: contactId,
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

            const newContactTag: ContactTag = {
                id: data.id,
                contact_id: data.contact_id,
                tag_id: data.tag_id,
                tag: tagData,
            };

            setContactTags((prev) => [...prev, newContactTag]);

            toast({
                title: "Tag adicionada!",
                description: "A tag foi adicionada ao contato com sucesso.",
            });
        } catch (error) {
            console.error("Error adding tag to contact:", error);
            toast({
                title: "Erro",
                description: "Não foi possível adicionar a tag.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const removeTagFromContact = async (contactTagId: string) => {
        try {
            setLoading(true);
            const { error } = await supabase
                .from("contact_tags")
                .delete()
                .eq("id", contactTagId);

            if (error) throw error;

            setContactTags((prev) =>
                prev.filter((ct) => ct.id !== contactTagId)
            );

            toast({
                title: "Tag removida!",
                description: "A tag foi removida do contato com sucesso.",
            });
        } catch (error) {
            console.error("Error removing tag from contact:", error);
            toast({
                title: "Erro",
                description: "Não foi possível remover a tag.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const canAddMoreTags = contactTags.length < maxTags;
    const assignedTagIds = contactTags.map((ct) => ct.tag_id);
    const unusedTags = availableTags.filter(
        (tag) => !assignedTagIds.includes(tag.id)
    );

    const truncateTagName = (name: string, maxLength: number = 10) => {
        return name.length > maxLength
            ? name.substring(0, maxLength) + "..."
            : name;
    };

    return (
        <div className="flex flex-wrap gap-1 items-center min-h-[20px]">
            {/* Show a subtle message when no tags are present */}
            {contactTags.length === 0 && !canAddMoreTags && (
                <span className="text-xs text-muted-foreground italic">
                    Sem tags
                </span>
            )}

            {/* Existing tags */}
            {contactTags.map((contactTag) => (
                <div key={contactTag.id} className="relative group">
                    <Badge
                        variant="secondary"
                        className="relative pr-6 text-xs border transition-all"
                        style={{
                            backgroundColor: `${contactTag.tag.color}20`,
                            color: contactTag.tag.color,
                            borderColor: `${contactTag.tag.color}40`,
                        }}
                        title={contactTag.tag.name}
                    >
                        {truncateTagName(contactTag.tag.name)}
                        <Button
                            variant="ghost"
                            size="sm"
                            className="absolute right-0 top-0 h-full w-4 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={(e) => {
                                e.stopPropagation();
                                removeTagFromContact(contactTag.id);
                            }}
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
                            className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
                            disabled={loading}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <Plus className="w-3 h-3" />
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                        <DialogHeader>
                            <DialogTitle>Adicionar Tag</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                            {unusedTags.length === 0 ? (
                                <p className="text-sm text-muted-foreground">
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
                                                addTagToContact(tag.id);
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
