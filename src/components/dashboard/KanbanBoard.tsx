import { useEffect, useState, useCallback, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import { Badge } from "@/components/ui/badge";
import { MessageSquare } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ChatModal } from "@/components/dashboard/chat/ChatModal";
import { ContactModal } from "./ContactModal";
import { AddColumnButton } from "./AddColumnButton";
import { DraggableCard } from "./DraggableCard";
import { SortableColumn } from "./SortableColumn";
import { arrayMove } from "@/lib/array-utils";
import {
    DndContext,
    DragEndEvent,
    DragOverlay,
    DragStartEvent,
    PointerSensor,
    useSensor,
    useSensors,
    closestCenter,
} from "@dnd-kit/core";
import { Contact, PipelineColumn } from "@/types/dashboard";
import {
    SortableContext,
    horizontalListSortingStrategy,
} from "@dnd-kit/sortable";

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
        if (!user?.id) return;

        try {
            setLoading(true);

            // Load contact positions from localStorage
            const savedPositions = localStorage.getItem(
                `contactPositions_${user.id}`
            );
            const loadedContactPositions = savedPositions
                ? JSON.parse(savedPositions)
                : {};
            setContactPositions(loadedContactPositions);

            // Fetch pipeline columns and contacts in parallel
            const [columnsResult, contactsResult, dealsResult] =
                await Promise.all([
                    supabase
                        .from("pipeline_columns")
                        .select("*")
                        .eq("user_id", user.id)
                        .order("position"),
                    supabase
                        .from("contacts")
                        .select(
                            "id, name, whatsapp_number, profile_picture_url, email, notes, created_at"
                        )
                        .eq("user_id", user.id)
                        .order("created_at", { ascending: false }),
                    supabase
                        .from("deals")
                        .select("id, contact_id, value, status")
                        .eq("user_id", user.id)
                        .in("status", ["open", "won"]),
                ]);

            if (columnsResult.error) {
                console.error("Error fetching columns:", columnsResult.error);
                return;
            }

            // Initialize columns with empty deals
            const columnsWithDeals: PipelineColumn[] = (
                columnsResult.data || []
            ).map((column) => ({ ...column, deals: [], totalValue: 0 }));

            if (columnsWithDeals.length === 0) {
                setColumns([]);
                return;
            }

            const firstColumn = columnsWithDeals[0];

            // Process contacts and deals
            if (!contactsResult.error && contactsResult.data) {
                // Calculate total deals value per contact
                const contactDealsTotal: { [contactId: string]: number } = {};
                if (!dealsResult.error && dealsResult.data) {
                    dealsResult.data.forEach((deal) => {
                        contactDealsTotal[deal.contact_id] =
                            (contactDealsTotal[deal.contact_id] || 0) +
                            (deal.value || 0);
                    });
                }

                // Create contact cards and distribute them
                contactsResult.data.forEach((contact) => {
                    const savedColumnId = loadedContactPositions[contact.id];
                    const targetColumnId = savedColumnId || firstColumn.id;
                    const targetColumnIndex = columnsWithDeals.findIndex(
                        (col) => col.id === targetColumnId
                    );
                    const actualColumnIndex =
                        targetColumnIndex !== -1 ? targetColumnIndex : 0;

                    const contactCard = {
                        id: `contact-${contact.id}`,
                        title: contact.name || "Contato sem nome",
                        value: contactDealsTotal[contact.id] || 0,
                        status: "open" as const,
                        contact: {
                            ...contact,
                            totalDealsValue: contactDealsTotal[contact.id] || 0,
                        },
                        created_at: contact.created_at,
                        expected_close_date: null,
                        notes: "",
                        currency: "BRL",
                        pipeline_column_id:
                            columnsWithDeals[actualColumnIndex].id,
                        deal_tags: [],
                        isContact: true,
                    };

                    columnsWithDeals[actualColumnIndex].deals.push(contactCard);
                });

                // Calculate total value per column
                columnsWithDeals.forEach((column) => {
                    column.totalValue = column.deals.reduce(
                        (total, deal) => total + (deal.value || 0),
                        0
                    );
                });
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

    // Realtime subscription for contacts and messages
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

                    // Add the new contact to the first column without full reload
                    const newContact = payload.new as Contact;
                    const contactCard = {
                        id: `contact-${newContact.id}`,
                        title: newContact.name || "Contato sem nome",
                        value: 0, // New contacts start with 0 value
                        status: "open" as const,
                        contact: { ...newContact, totalDealsValue: 0 },
                        created_at: newContact.created_at,
                        expected_close_date: null,
                        notes: "",
                        currency: "BRL",
                        pipeline_column_id: columns[0]?.id || "",
                        deal_tags: [],
                        isContact: true,
                    };

                    setColumns((prevColumns) => {
                        if (prevColumns.length === 0) return prevColumns;

                        const updatedColumns = [...prevColumns];
                        updatedColumns[0] = {
                            ...updatedColumns[0],
                            deals: [contactCard, ...updatedColumns[0].deals],
                        };
                        return updatedColumns;
                    });

                    // Update contact positions in localStorage
                    if (columns[0]?.id) {
                        const newContactPositions = {
                            ...contactPositions,
                            [newContact.id]: columns[0].id,
                        };
                        setContactPositions(newContactPositions);
                        localStorage.setItem(
                            `contactPositions_${user?.id}`,
                            JSON.stringify(newContactPositions)
                        );
                    }
                }
            )
            .on(
                "postgres_changes",
                {
                    event: "UPDATE",
                    schema: "public",
                    table: "contacts",
                    filter: `user_id=eq.${user.id}`,
                },
                (payload) => {
                    console.log("Contact updated:", payload);

                    // Update contact info in cards without full reload
                    const updatedContact = payload.new as Contact;
                    setColumns((prevColumns) =>
                        prevColumns.map((column) => ({
                            ...column,
                            deals: column.deals.map((deal) =>
                                deal.isContact &&
                                deal.contact.id === updatedContact.id
                                    ? {
                                          ...deal,
                                          contact: {
                                              ...updatedContact,
                                              totalDealsValue:
                                                  deal.contact.totalDealsValue,
                                          },
                                          title:
                                              updatedContact.name ||
                                              "Contato sem nome",
                                      }
                                    : deal
                            ),
                        }))
                    );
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
                    // Messages are already handled by contact creation,
                    // so we don't need to do anything here for performance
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
    }, [user?.id, columns, contactPositions]);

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

    // Memoized utility functions for better performance
    const formatCurrency = useMemo(
        () => (value: number) =>
            new Intl.NumberFormat("pt-BR", {
                style: "currency",
                currency: "BRL",
            }).format(value),
        []
    );

    const getContactInitials = useMemo(
        () => (name: string) => {
            if (!name?.trim()) return "?";
            return name
                .split(" ")
                .map((word) => word[0])
                .join("")
                .toUpperCase()
                .slice(0, 2);
        },
        []
    );

    const formatWhatsAppNumber = useMemo(
        () => (number: string) => {
            const cleaned = number.replace(/\D/g, "");
            if (cleaned.length === 13 && cleaned.startsWith("55")) {
                const formatted = cleaned.slice(2);
                return `(${formatted.slice(0, 2)}) ${formatted.slice(
                    2,
                    7
                )}-${formatted.slice(7)}`;
            }
            return number;
        },
        []
    );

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
                    Conecte seu WhatsApp na tela de configurações para começar a receber leads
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
                            <SortableColumn
                                key={column.id}
                                column={column}
                                onOpenChat={onOpenChat}
                                onContactDetails={(contact) =>
                                    setSelectedContactForModal(contact)
                                }
                                onColumnUpdated={fetchPipelineData}
                                formatCurrency={formatCurrency}
                                getContactInitials={getContactInitials}
                                formatWhatsAppNumber={formatWhatsAppNumber}
                            />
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
                                                <DraggableCard
                                                    deal={deal}
                                                    onOpenChat={onOpenChat}
                                                    onContactDetails={(
                                                        contact
                                                    ) =>
                                                        setSelectedContactForModal(
                                                            contact
                                                        )
                                                    }
                                                    formatCurrency={
                                                        formatCurrency
                                                    }
                                                    getContactInitials={
                                                        getContactInitials
                                                    }
                                                    formatWhatsAppNumber={
                                                        formatWhatsAppNumber
                                                    }
                                                />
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
