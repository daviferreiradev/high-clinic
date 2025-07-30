import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MessageSquare, MoreHorizontal, Mail } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Separator } from "@/components/ui/separator";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { LeadModal } from "./LeadModal";
import { ContactModal } from "./ContactModal";
import { DealTagsManager } from "./DealTagsManager";
import { ContactTagsManager } from "./ContactTagsManager";
import { ColumnMenuActions } from "./ColumnMenuActions";
import { AddColumnButton } from "./AddColumnButton";
import { arrayMove } from "@/lib/array-utils";
import {
    DndContext,
    DragEndEvent,
    DragOverlay,
    DragStartEvent,
    PointerSensor,
    useSensor,
    useSensors,
    useDroppable,
    DragOverEvent,
    closestCenter,
} from "@dnd-kit/core";
import { Contact, Deal, DealTag, PipelineColumn, Tag } from "@/types/dashboard";
import {
    SortableContext,
    verticalListSortingStrategy,
    horizontalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

export const KanbanBoard = () => {
    const { user } = useAuth();
    const { toast } = useToast();
    const [columns, setColumns] = useState<PipelineColumn[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedContact, setSelectedContact] = useState<Contact | null>(
        null
    );
    const [selectedContactForModal, setSelectedContactForModal] =
        useState<Contact | null>(null);
    const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);
    const [activeId, setActiveId] = useState<string | null>(null);
    const [activeType, setActiveType] = useState<"card" | "column" | null>(
        null
    );
    const [originalColumnOrder, setOriginalColumnOrder] = useState<
        PipelineColumn[]
    >([]);

    // Function to handle tag changes for a specific deal
    const handleTagsChange = useCallback(
        (dealId: string, newTags: DealTag[]) => {
            setColumns((prevColumns) =>
                prevColumns.map((column) => ({
                    ...column,
                    deals: column.deals.map((deal) =>
                        deal.id === dealId
                            ? { ...deal, deal_tags: newTags }
                            : deal
                    ),
                }))
            );
        },
        []
    );

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8,
            },
        })
    );

    const fetchPipelineData = useCallback(async () => {
        try {
            setLoading(true);

            // Fetch pipeline columns
            const { data: columnsData, error: columnsError } = await supabase
                .from("pipeline_columns")
                .select("*")
                .eq("user_id", user?.id)
                .order("position");

            if (columnsError) {
                console.error("Error fetching columns:", columnsError);
                return;
            }

            // Fetch deals with contacts
            const { data: dealsData, error: dealsError } = await supabase
                .from("deals")
                .select(
                    `
          id,
          title,
          value,
          status,
          created_at,
          expected_close_date,
          notes,
          currency,
          pipeline_column_id,
          contact:contacts(
            id,
            name,
            whatsapp_number,
            profile_picture_url,
            email,
            notes,
            created_at
          )
        `
                )
                .eq("user_id", user?.id)
                .order("created_at", { ascending: false });

            if (dealsError) {
                console.error("Error fetching deals:", dealsError);
                return;
            }

            // Fetch deal tags separately (simplified approach)
            const dealIds = (dealsData || []).map((deal) => deal.id);
            let dealTagsWithTags: DealTag[] = [];

            if (dealIds.length > 0) {
                // First get deal_tags
                const { data: dealTagsSimple, error: dealTagsSimpleError } =
                    await supabase
                        .from("deal_tags")
                        .select("id, deal_id, tag_id")
                        .in("deal_id", dealIds);

                if (!dealTagsSimpleError && dealTagsSimple) {
                    // Then get tags for those tag_ids
                    const tagIds = dealTagsSimple.map((dt) => dt.tag_id);
                    if (tagIds.length > 0) {
                        const { data: tagsData, error: tagsError } =
                            await supabase
                                .from("tags")
                                .select("id, name, color, user_id, created_at")
                                .in("id", tagIds);

                        if (!tagsError && tagsData) {
                            // Combine deal_tags with their tags
                            dealTagsWithTags = dealTagsSimple
                                .map((dt) => {
                                    const tag = tagsData.find(
                                        (tag) => tag.id === dt.tag_id
                                    );
                                    return tag
                                        ? {
                                              ...dt,
                                              tag,
                                          }
                                        : null;
                                })
                                .filter((dt): dt is DealTag => dt !== null);
                        }
                    }
                }
            }

            // Merge deals with their tags
            const dealsWithTags = (dealsData || []).map((deal) => ({
                ...deal,
                deal_tags: dealTagsWithTags.filter(
                    (dt) => dt.deal_id === deal.id
                ),
            }));

            // Group deals by pipeline column
            const columnsWithDeals: PipelineColumn[] = (columnsData || []).map(
                (column) => ({
                    ...column,
                    deals: dealsWithTags.filter(
                        (deal) => deal.pipeline_column_id === column.id
                    ),
                })
            );

            // For the first column ("Novo Lead"), add contact cards (always show all contacts)
            if (columnsWithDeals.length > 0) {
                const firstColumn = columnsWithDeals[0];

                // Fetch all contacts for this user (don't filter by deals)
                const { data: allContacts, error: contactsError } =
                    await supabase
                        .from("contacts")
                        .select(
                            "id, name, whatsapp_number, profile_picture_url, email, notes, created_at"
                        )
                        .eq("user_id", user?.id)
                        .order("created_at", { ascending: false });

                if (contactsError) {
                    console.error("Error fetching contacts:", contactsError);
                } else {
                    console.log("All contacts for user:", user?.id);
                }

                if (!contactsError && allContacts) {
                    console.log("Found total contacts:", allContacts.length);

                    // Create contact cards for all contacts (they will always appear in first column)
                    const contactCards = allContacts.map((contact) => ({
                        id: `contact-${contact.id}`, // Prefix to distinguish from real deals
                        title: contact.name || "Contato sem nome",
                        value: 0,
                        status: "open" as const,
                        contact: contact,
                        created_at: contact.created_at,
                        expected_close_date: null,
                        notes: "sakndklas",
                        currency: "BRL",
                        pipeline_column_id: firstColumn.id,
                        deal_tags: [],
                        isContact: true, // Flag to identify this is a contact card, not a deal
                    }));

                    console.log("Created contact cards:", contactCards.length);

                    // Add contact cards to the first column (they coexist with deals)
                    firstColumn.deals = [...firstColumn.deals, ...contactCards];
                    console.log(
                        "First column now has cards:",
                        firstColumn.deals.length
                    );
                }
            }

            setColumns(columnsWithDeals);
        } catch (error) {
            console.error("Error fetching pipeline data:", error);
            toast({
                title: "Erro ao carregar pipeline",
                description: "Não foi possível carregar os dados do pipeline.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    }, [user?.id, toast]);

    useEffect(() => {
        if (user) {
            fetchPipelineData();
        }
    }, [user, fetchPipelineData]);

    // Realtime subscription for deals and contacts
    useEffect(() => {
        if (!user?.id) return;

        console.log("Setting up realtime subscriptions for deals and contacts");

        // Subscribe to deals changes
        const dealsChannel = supabase
            .channel(`deals-changes-${user.id}`)
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "deals",
                    filter: `user_id=eq.${user.id}`,
                },
                async (payload) => {
                    console.log("Deal change detected:", payload);

                    if (payload.eventType === "INSERT") {
                        // Para INSERT, buscar os dados completos do novo deal incluindo o contato
                        const { data: newDeal, error } = await supabase
                            .from("deals")
                            .select(
                                `
                                id,
                                title,
                                value,
                                status,
                                created_at,
                                expected_close_date,
                                notes,
                                currency,
                                pipeline_column_id,
                                contact:contacts(
                                    id,
                                    name,
                                    whatsapp_number,
                                    profile_picture_url,
                                    email,
                                    notes,
                                    created_at
                                )
                            `
                            )
                            .eq("id", payload.new.id)
                            .single();

                        if (!error && newDeal) {
                            // Atualizar o estado local imediatamente
                            setColumns((prevColumns) => {
                                const newColumns = [...prevColumns];
                                const columnIndex = newColumns.findIndex(
                                    (col) =>
                                        col.id === newDeal.pipeline_column_id
                                );

                                if (columnIndex !== -1) {
                                    // Adicionar o novo deal à coluna correta
                                    newColumns[columnIndex] = {
                                        ...newColumns[columnIndex],
                                        deals: [
                                            newDeal,
                                            ...newColumns[columnIndex].deals,
                                        ],
                                    };
                                }

                                return newColumns;
                            });

                            toast({
                                title: "Novo contato criado!",
                                description: `${
                                    newDeal.contact?.name || "Novo contato"
                                } foi adicionado ao pipeline.`,
                            });
                        }
                    } else if (payload.eventType === "UPDATE") {
                        // Para UPDATE, atualizar diretamente no estado
                        setColumns((prevColumns) => {
                            const newColumns = [...prevColumns];

                            // Encontrar e atualizar o deal em todas as colunas
                            for (let i = 0; i < newColumns.length; i++) {
                                const dealIndex = newColumns[i].deals.findIndex(
                                    (deal) => deal.id === payload.new.id
                                );

                                if (dealIndex !== -1) {
                                    // Se mudou de coluna
                                    if (
                                        newColumns[i].id !==
                                        payload.new.pipeline_column_id
                                    ) {
                                        // Remover da coluna atual
                                        const [movedDeal] = newColumns[
                                            i
                                        ].deals.splice(dealIndex, 1);

                                        // Adicionar na nova coluna
                                        const newColumnIndex =
                                            newColumns.findIndex(
                                                (col) =>
                                                    col.id ===
                                                    payload.new
                                                        .pipeline_column_id
                                            );

                                        if (newColumnIndex !== -1) {
                                            newColumns[
                                                newColumnIndex
                                            ].deals.unshift({
                                                ...movedDeal,
                                                ...payload.new,
                                            });
                                        }
                                    } else {
                                        // Apenas atualizar os dados
                                        newColumns[i].deals[dealIndex] = {
                                            ...newColumns[i].deals[dealIndex],
                                            ...payload.new,
                                        };
                                    }
                                    break;
                                }
                            }

                            return newColumns;
                        });
                    } else if (payload.eventType === "DELETE") {
                        // Para DELETE, remover do estado
                        setColumns((prevColumns) => {
                            const newColumns = [...prevColumns];

                            for (let i = 0; i < newColumns.length; i++) {
                                const dealIndex = newColumns[i].deals.findIndex(
                                    (deal) => deal.id === payload.old.id
                                );

                                if (dealIndex !== -1) {
                                    newColumns[i].deals.splice(dealIndex, 1);
                                    break;
                                }
                            }

                            return newColumns;
                        });
                    }
                }
            )
            .subscribe((status) => {
                console.log("Deals subscription status:", status);
            });

        // Subscribe to contacts changes (for when new contacts are created)
        const contactsChannel = supabase
            .channel(`contacts-changes-${user.id}`)
            .on(
                "postgres_changes",
                {
                    event: "INSERT",
                    schema: "public",
                    table: "contacts",
                    filter: `user_id=eq.${user.id}`,
                },
                (payload) => {
                    console.log("New contact created:", payload);
                    // Reload pipeline data to include the new contact in the first column
                    fetchPipelineData();
                }
            )
            .subscribe((status) => {
                console.log("Contacts subscription status:", status);
            });

        // Subscribe to messages for real-time updates when messages arrive
        const messagesChannel = supabase
            .channel(`messages-changes-${user.id}`)
            .on(
                "postgres_changes",
                {
                    event: "INSERT",
                    schema: "public",
                    table: "messages",
                    filter: `user_id=eq.${user.id}`,
                },
                (payload) => {
                    console.log("New message detected:", payload);
                    // O webhook já cria o deal, apenas log para debug
                }
            )
            .subscribe((status) => {
                console.log("Messages subscription status:", status);
            });

        // Cleanup subscriptions
        return () => {
            console.log("Cleaning up realtime subscriptions");
            supabase.removeChannel(dealsChannel);
            supabase.removeChannel(contactsChannel);
            supabase.removeChannel(messagesChannel);
        };
    }, [user?.id, toast, fetchPipelineData]);

    const handleDragStart = (event: DragStartEvent) => {
        setActiveId(event.active.id as string);

        // Determine if we're dragging a card or column
        const isDraggingColumn = columns.some(
            (col) => col.id === event.active.id
        );
        setActiveType(isDraggingColumn ? "column" : "card");

        // Store original column order for potential rollback
        setOriginalColumnOrder([...columns]);
    };

    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event;
        setActiveId(null);
        setActiveType(null);

        if (!over) return;

        const activeId = active.id as string;
        const overId = over.id as string;

        if (activeType === "column") {
            // Handle column reordering
            const oldIndex = columns.findIndex((col) => col.id === activeId);
            const newIndex = columns.findIndex((col) => col.id === overId);

            if (oldIndex !== newIndex) {
                const newColumns = arrayMove(columns, oldIndex, newIndex);

                // Update positions in database
                try {
                    const updates = newColumns.map((col, index) => ({
                        id: col.id,
                        position: index,
                    }));

                    for (const update of updates) {
                        const { error } = await supabase
                            .from("pipeline_columns")
                            .update({ position: update.position })
                            .eq("id", update.id)
                            .eq("user_id", user?.id);

                        if (error) {
                            console.error(
                                "Error updating column position:",
                                error
                            );
                            // Rollback on error
                            setColumns(originalColumnOrder);
                            toast({
                                title: "Erro ao reordenar colunas",
                                description:
                                    "Não foi possível reordenar as colunas. Tente novamente.",
                                variant: "destructive",
                            });
                            return;
                        }
                    }

                    // Update local state with new positions
                    setColumns(
                        newColumns.map((col, index) => ({
                            ...col,
                            position: index,
                        }))
                    );

                    toast({
                        title: "Colunas reordenadas",
                        description:
                            "As colunas foram reordenadas com sucesso!",
                    });
                } catch (error) {
                    console.error("Error reordering columns:", error);
                    setColumns(originalColumnOrder);
                    toast({
                        title: "Erro inesperado",
                        description:
                            "Ocorreu um erro inesperado. Tente novamente.",
                        variant: "destructive",
                    });
                }
            }
        } else {
            // Handle card movement (existing logic with fallback)
            const dealId = activeId;
            const newColumnId = overId;

            // Find the deal and its current column
            const currentColumn = columns.find((col) =>
                col.deals.some((deal) => deal.id === dealId)
            );

            if (!currentColumn || currentColumn.id === newColumnId) return;

            // Check if target column exists
            const targetColumn = columns.find((col) => col.id === newColumnId);
            if (!targetColumn) {
                // Fallback: return card to original position without showing error
                console.log(
                    "Target column not found, keeping card in original position"
                );
                return;
            }

            // Update the deal in the database
            try {
                const { error } = await supabase
                    .from("deals")
                    .update({ pipeline_column_id: newColumnId })
                    .eq("id", dealId);

                if (error) {
                    console.error("Error updating deal:", error);
                    // Fallback: don't show error toast, just keep in original position
                    console.log(
                        "Failed to update deal, keeping in original position"
                    );
                    return;
                }

                // Update local state
                setColumns((prevColumns) => {
                    const newColumns = prevColumns.map((column) => {
                        if (column.id === currentColumn.id) {
                            // Remove deal from current column
                            return {
                                ...column,
                                deals: column.deals.filter(
                                    (deal) => deal.id !== dealId
                                ),
                            };
                        } else if (column.id === newColumnId) {
                            // Add deal to new column
                            const dealToMove = currentColumn.deals.find(
                                (deal) => deal.id === dealId
                            );
                            if (dealToMove) {
                                return {
                                    ...column,
                                    deals: [
                                        ...column.deals,
                                        {
                                            ...dealToMove,
                                            pipeline_column_id: newColumnId,
                                        },
                                    ],
                                };
                            }
                        }
                        return column;
                    });
                    return newColumns;
                });

                toast({
                    title: "Card movido",
                    description: "O card foi movido com sucesso!",
                });
            } catch (error) {
                console.error("Error moving deal:", error);
                // Fallback: don't show error toast, just keep in original position
                console.log(
                    "Exception moving deal, keeping in original position"
                );
            }
        }
    };

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL",
        }).format(value);
    };

    const formatWhatsAppNumber = (number: string) => {
        // Remove country code and format as WhatsApp number
        const cleaned = number.replace(/\D/g, "");
        if (cleaned.length === 13 && cleaned.startsWith("55")) {
            const formatted = cleaned.slice(2);
            return `(${formatted.slice(0, 2)}) ${formatted.slice(
                2,
                7
            )}-${formatted.slice(7)}`;
        }
        return number;
    };

    const getContactInitials = (name: string) => {
        if (!name || name.trim() === "") return "?";
        return name
            .split(" ")
            .map((word) => word[0])
            .join("")
            .toUpperCase()
            .slice(0, 2);
    };

    // Draggable Card Component
    const DraggableCard = ({ deal }: { deal: Deal }) => {
        const {
            attributes,
            listeners,
            setNodeRef,
            transform,
            transition,
            isDragging,
        } = useSortable({ id: deal.id });

        const style = {
            transform: CSS.Transform.toString(transform),
            transition,
            opacity: isDragging ? 0.5 : 1,
        };

        return (
            <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
                <Card className="hover:shadow-md transition-shadow cursor-grab active:cursor-grabbing">
                    <CardContent className="p-4">
                        <div className="space-y-3">
                            {/* Header - Contact or Deal */}
                            <div className="flex items-start justify-between">
                                <div className="flex items-center space-x-3">
                                    <Avatar className="w-10 h-10">
                                        <AvatarImage
                                            src={
                                                deal.contact
                                                    .profile_picture_url ||
                                                undefined
                                            }
                                        />
                                        <AvatarFallback className="bg-secondary text-secondary-foreground text-sm">
                                            {getContactInitials(
                                                deal.contact.name
                                            )}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1">
                                        <h4 className="font-medium text-sm">
                                            {deal.contact.name || "Sem nome"}
                                        </h4>
                                        <p className="text-xs text-muted-foreground">
                                            {formatWhatsAppNumber(
                                                deal.contact.whatsapp_number
                                            )}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center space-x-1">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() =>
                                            deal.isContact
                                                ? setSelectedContactForModal(
                                                      deal.contact
                                                  )
                                                : setSelectedDeal(deal)
                                        }
                                    >
                                        <MoreHorizontal className="w-4 h-4" />
                                    </Button>
                                </div>
                            </div>

                            {/* Content - Contact info */}
                            <div>
                                {!deal.isContact && (
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-lg font-bold text-success">
                                            {formatCurrency(deal.value)}
                                        </span>
                                    </div>
                                )}

                                {/* Tags or Contact Info */}
                                <div className="min-h-[24px]">
                                    {deal.isContact ? (
                                        <ContactTagsManager
                                            contactId={deal.contact.id}
                                            maxTags={3}
                                        />
                                    ) : (
                                        <DealTagsManager
                                            dealId={deal.id}
                                            dealTags={deal.deal_tags || []}
                                            onTagsChange={(newTags) =>
                                                handleTagsChange(
                                                    deal.id,
                                                    newTags
                                                )
                                            }
                                            maxTags={3}
                                        />
                                    )}
                                </div>
                            </div>

                            <Separator />

                            {/* Footer - Actions */}
                            <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-2">
                                    {/* Actions space - can be used for other buttons if needed */}
                                </div>
                                <span className="text-xs text-muted-foreground">
                                    {formatDistanceToNow(
                                        new Date(deal.created_at),
                                        {
                                            addSuffix: true,
                                            locale: ptBR,
                                        }
                                    )}
                                </span>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        );
    };

    // Droppable Column Component (now sortable)
    const SortableColumn = ({ column }: { column: PipelineColumn }) => {
        const {
            attributes,
            listeners,
            setNodeRef,
            transform,
            transition,
            isDragging,
        } = useSortable({ id: column.id });

        const { setNodeRef: setDroppableRef, isOver } = useDroppable({
            id: column.id,
        });

        const style = {
            transform: CSS.Transform.toString(transform),
            transition,
            opacity: isDragging ? 0.5 : 1,
        };

        return (
            <div
                ref={(node) => {
                    setNodeRef(node);
                    setDroppableRef(node);
                }}
                style={style}
                className={`flex-shrink-0 w-80 transition-colors ${
                    isOver ? "bg-primary/5" : ""
                }`}
            >
                <div className="space-y-4">
                    {/* Column Header */}
                    <div
                        className="flex items-center justify-between cursor-grab active:cursor-grabbing"
                        {...attributes}
                        {...listeners}
                    >
                        <div className="flex items-center space-x-2">
                            <div
                                className="w-3 h-3 rounded-full"
                                style={{
                                    backgroundColor: column.color,
                                }}
                            />
                            <h3 className="font-semibold text-lg">
                                {column.name}
                            </h3>
                            <Badge variant="secondary" className="text-xs">
                                {column.deals.length}
                            </Badge>
                        </div>
                        <div onClick={(e) => e.stopPropagation()}>
                            <ColumnMenuActions
                                column={column}
                                onColumnUpdated={fetchPipelineData}
                            />
                        </div>
                    </div>

                    {/* Column Content */}
                    <div
                        className={`space-y-3 min-h-[400px] p-3 rounded-lg border-2 border-dashed transition-all ${
                            isOver
                                ? "border-primary bg-primary/10"
                                : "border-transparent hover:border-muted-foreground/20"
                        }`}
                    >
                        <SortableContext
                            items={column.deals.map((deal) => deal.id)}
                            strategy={verticalListSortingStrategy}
                        >
                            {column.deals.map((deal) => (
                                <DraggableCard key={deal.id} deal={deal} />
                            ))}
                        </SortableContext>

                        {/* Placeholder when column is empty */}
                        {column.deals.length === 0 && (
                            <Card
                                className={`border-dashed border-2 transition-colors ${
                                    isOver
                                        ? "border-primary bg-primary/5"
                                        : "border-muted-foreground/20"
                                }`}
                            >
                                <CardContent className="p-4">
                                    <div className="text-center text-muted-foreground py-8">
                                        <MessageSquare className="w-6 h-6 mx-auto mb-2 opacity-50" />
                                        <p className="text-sm">
                                            {isOver
                                                ? "Solte o card aqui"
                                                : column.name === "Novo Lead" ||
                                                  column.position === 0
                                                ? "Nenhum contato/lead"
                                                : "Nenhum deal nesta etapa"}
                                        </p>
                                        <p className="text-xs mt-1">
                                            {column.name === "Novo Lead" ||
                                            column.position === 0
                                                ? "Contatos aparecerão aqui"
                                                : "Arraste cards aqui"}
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </div>
            </div>
        );
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-12">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                    <p className="text-muted-foreground">
                        Carregando pipeline...
                    </p>
                </div>
            </div>
        );
    }

    if (columns.length === 0) {
        return (
            <div className="text-center py-12">
                <MessageSquare className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-2xl font-bold mb-2">
                    Seu pipeline está vazio
                </h3>
                <p className="text-muted-foreground mb-6">
                    Conecte seu WhatsApp para começar a receber leads
                    automaticamente.
                </p>
            </div>
        );
    }

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
        >
            <div className="space-y-6">
                <SortableContext
                    items={columns.map((col) => col.id)}
                    strategy={horizontalListSortingStrategy}
                >
                    <div className="flex overflow-x-auto pb-4 gap-6 min-h-[600px]">
                        {columns.map((column) => (
                            <SortableColumn key={column.id} column={column} />
                        ))}
                        <AddColumnButton
                            onColumnAdded={fetchPipelineData}
                            columnsCount={columns.length}
                        />
                    </div>
                </SortableContext>

                {/* Drag Overlay */}
                <DragOverlay>
                    {activeId ? (
                        <div className="rotate-3 opacity-95">
                            {(() => {
                                if (activeType === "column") {
                                    const column = columns.find(
                                        (col) => col.id === activeId
                                    );
                                    if (column) {
                                        return (
                                            <div className="flex-shrink-0 w-80 bg-background border rounded-lg shadow-lg">
                                                <div className="p-4">
                                                    <div className="flex items-center space-x-2">
                                                        <div
                                                            className="w-3 h-3 rounded-full"
                                                            style={{
                                                                backgroundColor:
                                                                    column.color,
                                                            }}
                                                        />
                                                        <h3 className="font-semibold text-lg">
                                                            {column.name}
                                                        </h3>
                                                        <Badge
                                                            variant="secondary"
                                                            className="text-xs"
                                                        >
                                                            {
                                                                column.deals
                                                                    .length
                                                            }
                                                        </Badge>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    }
                                } else {
                                    // Find the deal being dragged
                                    for (const column of columns) {
                                        const deal = column.deals.find(
                                            (d) => d.id === activeId
                                        );
                                        if (deal) {
                                            return (
                                                <DraggableCard deal={deal} />
                                            );
                                        }
                                    }
                                }
                                return null;
                            })()}
                        </div>
                    ) : null}
                </DragOverlay>

                {/* Chat Window */}
                {selectedContact && (
                    <ChatWindow
                        contact={selectedContact}
                        onClose={() => setSelectedContact(null)}
                    />
                )}

                {/* Contact Modal */}
                {selectedContactForModal && (
                    <ContactModal
                        contact={selectedContactForModal}
                        onClose={() => setSelectedContactForModal(null)}
                        onOpenChat={(contact) => {
                            setSelectedContact(contact);
                            setSelectedContactForModal(null);
                        }}
                        onContactUpdate={(updatedContact) => {
                            // Update the contact in columns
                            setColumns((prevColumns) =>
                                prevColumns.map((column) => ({
                                    ...column,
                                    deals: column.deals.map((deal) =>
                                        deal.isContact &&
                                        deal.contact.id === updatedContact.id
                                            ? {
                                                  ...deal,
                                                  contact: updatedContact,
                                                  title:
                                                      updatedContact.name ||
                                                      "Contato sem nome",
                                              }
                                            : deal
                                    ),
                                }))
                            );
                            // Update the selected contact modal
                            setSelectedContactForModal(updatedContact);
                        }}
                    />
                )}

                {selectedDeal && (
                    <LeadModal
                        deal={selectedDeal}
                        onClose={() => setSelectedDeal(null)}
                    />
                )}
            </div>
        </DndContext>
    );
};
