import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MessageSquare, MoreHorizontal } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Separator } from "@/components/ui/separator";
import { ChatModal } from "@/components/dashboard/chat/ChatModal";
import { ContactModal } from "./ContactModal";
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
    closestCenter,
} from "@dnd-kit/core";
import { Contact, Deal, PipelineColumn } from "@/types/dashboard";
import {
    SortableContext,
    verticalListSortingStrategy,
    horizontalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

interface KanbanBoardProps {
    onOpenChat?: (contact: Contact) => void;
}

export const KanbanBoard = ({ onOpenChat }: KanbanBoardProps) => {
    const { user } = useAuth();
    const { toast } = useToast();
    const [columns, setColumns] = useState<PipelineColumn[]>([]);
    const [loading, setLoading] = useState(true);
    const [contactPositions, setContactPositions] = useState<{
        [contactId: string]: string;
    }>({});
    const [selectedContact, setSelectedContact] = useState<Contact | null>(
        null
    );
    const [selectedContactForModal, setSelectedContactForModal] =
        useState<Contact | null>(null);
    const [activeId, setActiveId] = useState<string | null>(null);
    const [activeType, setActiveType] = useState<"card" | "column" | null>(
        null
    );
    const [originalColumnOrder, setOriginalColumnOrder] = useState<
        PipelineColumn[]
    >([]);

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

            // Load contact positions from localStorage
            const savedPositions = localStorage.getItem(
                `contactPositions_${user?.id}`
            );
            const loadedContactPositions = savedPositions
                ? JSON.parse(savedPositions)
                : {};
            setContactPositions(loadedContactPositions);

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

            // Remove deals fetching since we only want contacts
            // Group deals by pipeline column - start with empty deals
            const columnsWithDeals: PipelineColumn[] = (columnsData || []).map(
                (column) => ({
                    ...column,
                    deals: [], // Start with empty deals, we'll add contacts
                })
            );

            // Fetch all contacts for this user and distribute them based on saved positions
            if (columnsWithDeals.length > 0) {
                const firstColumn = columnsWithDeals[0];

                // Fetch all contacts for this user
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

                // Fetch all deals for this user to calculate totals
                const { data: allDeals, error: dealsError } = await supabase
                    .from("deals")
                    .select("id, contact_id, value, status")
                    .eq("user_id", user?.id)
                    .in("status", ["open", "won"]); // Only count open and won deals

                if (dealsError) {
                    console.error("Error fetching deals:", dealsError);
                }

                // Calculate total deals value per contact
                const contactDealsTotal: { [contactId: string]: number } = {};
                if (allDeals) {
                    allDeals.forEach((deal) => {
                        if (!contactDealsTotal[deal.contact_id]) {
                            contactDealsTotal[deal.contact_id] = 0;
                        }
                        contactDealsTotal[deal.contact_id] += deal.value || 0;
                    });
                }

                if (!contactsError && allContacts) {
                    console.log("Found total contacts:", allContacts.length);

                    // Create contact cards with deals total and distribute them based on saved positions
                    allContacts.forEach((contact) => {
                        const savedColumnId =
                            loadedContactPositions[contact.id];
                        const targetColumnId = savedColumnId || firstColumn.id; // Default to first column if no saved position

                        const targetColumnIndex = columnsWithDeals.findIndex(
                            (col) => col.id === targetColumnId
                        );
                        const actualColumnIndex =
                            targetColumnIndex !== -1 ? targetColumnIndex : 0; // Fallback to first column

                        // Add total deals value to contact
                        const contactWithTotal = {
                            ...contact,
                            totalDealsValue: contactDealsTotal[contact.id] || 0,
                        };

                        const contactCard = {
                            id: `contact-${contact.id}`, // Prefix to distinguish from real deals
                            title: contact.name || "Contato sem nome",
                            value: contactDealsTotal[contact.id] || 0, // Set the deal total as the card value
                            status: "open" as const,
                            contact: contactWithTotal,
                            created_at: contact.created_at,
                            expected_close_date: null,
                            notes: "",
                            currency: "BRL",
                            pipeline_column_id:
                                columnsWithDeals[actualColumnIndex].id,
                            deal_tags: [],
                            isContact: true, // Flag to identify this is a contact card, not a deal
                        };

                        columnsWithDeals[actualColumnIndex].deals.push(
                            contactCard
                        );
                    });

                    // Calculate total value per column
                    columnsWithDeals.forEach((column) => {
                        column.totalValue = column.deals.reduce(
                            (total, deal) => total + (deal.value || 0),
                            0
                        );
                    });

                    console.log(
                        "Distributed contact cards across columns with financial data"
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

    // Realtime subscription for contacts
    useEffect(() => {
        if (!user?.id) return;

        console.log("Setting up realtime subscriptions for contacts");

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
                    // When a new message arrives, a new contact might be created
                    fetchPipelineData();
                }
            )
            .subscribe((status) => {
                console.log("Messages subscription status:", status);
            });

        // Cleanup subscriptions
        return () => {
            console.log("Cleaning up realtime subscriptions");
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

            // Check if this is a contact card (not a real deal)
            if (dealId.startsWith("contact-")) {
                // For contact cards, just move them to the new column without creating deals
                const contactId = dealId.replace("contact-", "");

                // Find the contact
                const currentColumn = columns.find((col) =>
                    col.deals.some((deal) => deal.id === dealId)
                );

                if (!currentColumn) return;

                const contactCard = currentColumn.deals.find(
                    (deal) => deal.id === dealId
                );
                if (!contactCard) return;

                // Check if target column exists
                const targetColumn = columns.find(
                    (col) => col.id === newColumnId
                );
                if (!targetColumn) {
                    console.log(
                        "Target column not found, keeping card in original position"
                    );
                    return;
                }

                // Update contact position in localStorage
                const newContactPositions = {
                    ...contactPositions,
                    [contactId]: newColumnId,
                };
                setContactPositions(newContactPositions);
                localStorage.setItem(
                    `contactPositions_${user?.id}`,
                    JSON.stringify(newContactPositions)
                );

                // Update local state - just move the contact card to the new column
                setColumns((prevColumns) => {
                    const updatedColumns = prevColumns.map((column) => {
                        if (column.id === currentColumn.id) {
                            // Remove contact card from current column
                            const newDeals = column.deals.filter(
                                (deal) => deal.id !== dealId
                            );
                            return {
                                ...column,
                                deals: newDeals,
                                totalValue: newDeals.reduce(
                                    (total, deal) => total + (deal.value || 0),
                                    0
                                ),
                            };
                        } else if (column.id === newColumnId) {
                            // Add contact card to new column
                            const updatedContactCard = {
                                ...contactCard,
                                pipeline_column_id: newColumnId,
                            };
                            const newDeals = [
                                ...column.deals,
                                updatedContactCard,
                            ];
                            return {
                                ...column,
                                deals: newDeals,
                                totalValue: newDeals.reduce(
                                    (total, deal) => total + (deal.value || 0),
                                    0
                                ),
                            };
                        }
                        return column;
                    });
                    return updatedColumns;
                });

                toast({
                    title: "Contato movido",
                    description: "O contato foi movido para a nova coluna!",
                });
                return;
            }

            // This should not happen anymore since we only have contact cards
            console.log(
                "Trying to move a non-contact card, this should not happen"
            );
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
                                        {/* Show total deals value for contact */}
                                        {deal.contact.totalDealsValue !==
                                            undefined &&
                                            deal.contact.totalDealsValue >
                                                0 && (
                                                <p className="text-xs font-semibold text-green-600 mt-1">
                                                    {formatCurrency(
                                                        deal.contact
                                                            .totalDealsValue
                                                    )}
                                                </p>
                                            )}
                                    </div>
                                </div>
                                <div className="flex items-center space-x-1">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() =>
                                            setSelectedContactForModal(
                                                deal.contact
                                            )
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

                                {/* Tags - Always use ContactTagsManager since we only have contacts */}
                                <div className="min-h-[24px]">
                                    <ContactTagsManager
                                        contactId={deal.contact.id}
                                        maxTags={3}
                                    />
                                </div>
                            </div>

                            <Separator />

                            {/* Footer - Actions */}
                            <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-2">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onOpenChat?.(deal.contact);
                                        }}
                                        className="h-6 px-2 flex items-center"
                                    >
                                        <FaWhatsapp className="w-3 h-3" />
                                        <span className="text-xs">Chat</span>
                                    </Button>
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
                className={`flex-shrink-0 w-80 h-full flex flex-col transition-colors ${
                    isOver ? "bg-primary/5" : ""
                }`}
            >
                <div className="flex flex-col h-full space-y-4">
                    {/* Column Header */}
                    <div
                        className="cursor-grab active:cursor-grabbing"
                        {...attributes}
                        {...listeners}
                    >
                        <div className="flex items-center justify-between mb-1">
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
                        {/* Show column total value below the title */}
                        <div
                            className={`text-sm font-medium ml-5 ${
                                column.totalValue && column.totalValue > 0
                                    ? "text-green-600"
                                    : "text-gray-400"
                            }`}
                        >
                            {formatCurrency(column.totalValue || 0)}
                        </div>
                    </div>

                    {/* Column Content */}
                    <div
                        className={`space-y-3 flex-1 p-3 rounded-lg border-2 border-dashed transition-all overflow-y-auto ${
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
            <div className="flex flex-col h-full">
                <SortableContext
                    items={columns.map((col) => col.id)}
                    strategy={horizontalListSortingStrategy}
                >
                    <div className="flex overflow-x-auto gap-6 h-full pb-4 custom-horizontal-scroll">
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

                {/* Chat Modal */}
                {selectedContact && (
                    <ChatModal
                        contact={selectedContact}
                        onClose={() => setSelectedContact(null)}
                    />
                )}

                {/* Contact Modal */}
                {selectedContactForModal && (
                    <ContactModal
                        contact={selectedContactForModal}
                        onClose={() => setSelectedContactForModal(null)}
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
            </div>
        </DndContext>
    );
};
