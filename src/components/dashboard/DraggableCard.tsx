import { memo } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MoreHorizontal } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Separator } from "@/components/ui/separator";
import { ContactTagsManager } from "./ContactTagsManager";
import { KanbanDeal, Contact } from "@/types/dashboard";
import { formatPhoneNumber } from "@/lib/phone-utils";

interface DraggableCardProps {
    deal: KanbanDeal;
    onOpenChat?: (contact: Contact) => void;
    onContactDetails: (contact: Contact) => void;
    formatCurrency: (value: number) => string;
    getContactInitials: (name: string) => string;
}

export const DraggableCard = memo(
    ({
        deal,
        onOpenChat,
        onContactDetails,
        formatCurrency,
        getContactInitials,
    }: DraggableCardProps) => {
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
                                                    ?.profile_picture_url ||
                                                undefined
                                            }
                                        />
                                        <AvatarFallback className="bg-secondary text-secondary-foreground text-sm">
                                            {deal.contact?.name
                                                ? getContactInitials(
                                                      deal.contact.name
                                                  )
                                                : "?"}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1">
                                        <h4 className="font-medium text-sm">
                                            {deal.contact?.name || "Sem nome"}
                                        </h4>
                                        <p className="text-xs text-muted-foreground">
                                            {deal.contact?.whatsapp_number
                                                ? formatPhoneNumber(
                                                      deal.contact
                                                          .whatsapp_number
                                                  )
                                                : "Sem telefone"}
                                        </p>
                                        {/* Show total deals value for contact */}
                                        {deal.contact?.totalDealsValue !==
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
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            if (deal.contact) {
                                                onContactDetails(deal.contact);
                                            }
                                        }}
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

                                {/* Tags */}
                                <div className="min-h-[24px]">
                                    <ContactTagsManager
                                        contactId={deal.contact?.id || ""}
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
                                            if (deal.contact) {
                                                onOpenChat?.(deal.contact);
                                            }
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
    }
);

DraggableCard.displayName = "DraggableCard";
