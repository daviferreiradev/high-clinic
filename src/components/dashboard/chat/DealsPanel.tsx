import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
    Plus,
    TrendingUp,
    TrendingDown,
    Clock,
    DollarSign,
    FileText,
    Edit2,
    Trash2,
    MoreVertical,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import { useToast } from "@/hooks/use-toast";
import { CreateDealModal } from "../CreateDealModal";
import { EditDealModal } from "../EditDealModal";
import { DealCard } from "./DealCard";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { Database } from "@/types/database.types";

type DealStatus = "open" | "won" | "lost";
type Service = Database["public"]["Tables"]["services"]["Row"];
type Professional = Database["public"]["Tables"]["professionals"]["Row"];

interface Contact {
    id: string;
    name: string | null;
    whatsapp_number: string;
}

interface Deal {
    id: string;
    title: string;
    value: number | null;
    status: DealStatus;
    notes: string | null;
    appointment_datetime: string | null;
    contact_id: string;
    user_id: string;
    professional_id: string | null;
    service_id: string | null;
    created_at: string;
    updated_at: string;
}

interface DealsPanelProps {
    contactId: string;
    contactName: string | null;
    contactWhatsappNumber: string;
}

export const DealsPanel = ({
    contactId,
    contactName,
    contactWhatsappNumber,
}: DealsPanelProps) => {
    const { user } = useAuth();
    const { toast } = useToast();

    const [deals, setDeals] = useState<Deal[]>([]);
    const [services, setServices] = useState<Service[]>([]);
    const [professionals, setProfessionals] = useState<Professional[]>([]);
    const [loading, setLoading] = useState(false);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isEditDealOpen, setIsEditDealOpen] = useState(false);
    const [editingDeal, setEditingDeal] = useState<Deal | null>(null);

    // Contact object for CreateDealModal
    const contact: Contact = {
        id: contactId,
        name: contactName,
        whatsapp_number: contactWhatsappNumber,
    };

    // Fetch deals for this contact
    const fetchDeals = useCallback(async () => {
        if (!user?.id || !contactId) return;

        try {
            setLoading(true);

            const { data, error } = await supabase
                .from("deals")
                .select(
                    `
                    *,
                    professionals (
                        name
                    ),
                    services (
                        name
                    )
                `
                )
                .eq("contact_id", contactId)
                .eq("user_id", user.id)
                .order("created_at", { ascending: false });

            if (error) {
                console.error("Error fetching deals:", error);
                return;
            }

            setDeals(
                (data || []).map((deal) => ({
                    ...deal,
                    status: deal.status as DealStatus,
                }))
            );
        } catch (error) {
            console.error("Error fetching deals:", error);
        } finally {
            setLoading(false);
        }
    }, [user?.id, contactId]);

    // Fetch services
    const fetchServices = useCallback(async () => {
        if (!user?.id) return;

        try {
            const { data, error } = await supabase
                .from("services")
                .select("*")
                .eq("user_id", user.id)
                .order("name");

            if (error) throw error;
            setServices(data || []);
        } catch (error) {
            console.error("Error fetching services:", error);
        }
    }, [user?.id]);

    // Fetch professionals
    const fetchProfessionals = useCallback(async () => {
        if (!user?.id) return;

        try {
            const { data, error } = await supabase
                .from("professionals")
                .select("*")
                .eq("user_id", user.id)
                .order("name");

            if (error) throw error;
            setProfessionals(data || []);
        } catch (error) {
            console.error("Error fetching professionals:", error);
        }
    }, [user?.id]);

    // Load initial data
    useEffect(() => {
        if (user?.id) {
            fetchDeals();
            fetchServices();
            fetchProfessionals();
        }
    }, [user?.id, fetchDeals, fetchServices, fetchProfessionals]);

    const handleDealCreated = (newDeal: Deal) => {
        setDeals((prev) => [newDeal, ...prev]);
        setIsCreateModalOpen(false);
        toast({
            title: "Negócio criado",
            description: "O negócio foi criado com sucesso.",
        });
    };

    const handleEditDeal = (deal: Deal) => {
        setEditingDeal(deal);
        setIsEditDealOpen(true);
    };

    const handleDeleteDeal = async (dealId: string) => {
        if (!user?.id) return;

        try {
            const { error } = await supabase
                .from("deals")
                .delete()
                .eq("id", dealId)
                .eq("user_id", user.id);

            if (error) throw error;

            setDeals((prev) => prev.filter((deal) => deal.id !== dealId));

            toast({
                title: "Negócio excluído",
                description: "O negócio foi excluído com sucesso.",
            });
        } catch (error) {
            console.error("Error deleting deal:", error);
            toast({
                title: "Erro",
                description: "Não foi possível excluir o negócio.",
                variant: "destructive",
            });
        }
    };

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL",
        }).format(value);
    };

    const openDeals = deals.filter((deal) => deal.status === "open");
    const wonDeals = deals.filter((deal) => deal.status === "won");
    const lostDeals = deals.filter((deal) => deal.status === "lost");

    const totalValue = deals.reduce((sum, deal) => sum + (deal.value || 0), 0);
    const wonValue = wonDeals.reduce((sum, deal) => sum + (deal.value || 0), 0);

    return (
        <div className="h-full flex flex-col">
            {/* Header do painel */}
            <div className="p-4 border-b border-border">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold">Negócios</h3>
                    <Button
                        size="sm"
                        onClick={() => setIsCreateModalOpen(true)}
                    >
                        <Plus className="w-4 h-4" />
                        Novo Negócio
                    </Button>
                </div>

                {/* Estatísticas rápidas */}
                <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="bg-muted/50 rounded-lg p-2">
                        <div className="flex items-center space-x-1">
                            <DollarSign className="w-3 h-3 text-green-500" />
                            <span className="text-muted-foreground">Total</span>
                        </div>
                        <p className="font-semibold text-sm">
                            {formatCurrency(totalValue)}
                        </p>
                    </div>
                    <div className="bg-muted/50 rounded-lg p-2">
                        <div className="flex items-center space-x-1">
                            <TrendingUp className="w-3 h-3 text-green-500" />
                            <span className="text-muted-foreground">Ganho</span>
                        </div>
                        <p className="font-semibold text-sm">
                            {formatCurrency(wonValue)}
                        </p>
                    </div>
                </div>
            </div>

            {/* Lista de negócios */}
            <ScrollArea className="flex-1">
                <div className="p-4 space-y-4">
                    {deals.length === 0 ? (
                        <div className="text-center text-muted-foreground py-8">
                            <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
                            <p className="text-sm mb-1">
                                Nenhum negócio criado
                            </p>
                            <p className="text-xs">
                                Crie o primeiro negócio para este contato
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Negócios Abertos */}
                            {openDeals.length > 0 && (
                                <div className="space-y-2">
                                    <h4 className="text-sm font-medium flex items-center">
                                        <Clock className="w-4 h-4 mr-2 text-blue-500" />
                                        Em Andamento ({openDeals.length})
                                    </h4>
                                    {openDeals.map((deal) => (
                                        <DealCard
                                            key={deal.id}
                                            deal={deal}
                                            services={services}
                                            professionals={professionals}
                                            onEdit={handleEditDeal}
                                            onDelete={handleDeleteDeal}
                                        />
                                    ))}
                                </div>
                            )}

                            {/* Negócios Ganhos */}
                            {wonDeals.length > 0 && (
                                <div className="space-y-2">
                                    <h4 className="text-sm font-medium flex items-center">
                                        <TrendingUp className="w-4 h-4 mr-2 text-green-500" />
                                        Fechados ({wonDeals.length})
                                    </h4>
                                    {wonDeals.map((deal) => (
                                        <DealCard
                                            key={deal.id}
                                            deal={deal}
                                            services={services}
                                            professionals={professionals}
                                            onEdit={handleEditDeal}
                                            onDelete={handleDeleteDeal}
                                        />
                                    ))}
                                </div>
                            )}

                            {/* Negócios Perdidos */}
                            {lostDeals.length > 0 && (
                                <div className="space-y-2">
                                    <h4 className="text-sm font-medium flex items-center">
                                        <TrendingDown className="w-4 h-4 mr-2 text-red-500" />
                                        Perdidos ({lostDeals.length})
                                    </h4>
                                    {lostDeals.map((deal) => (
                                        <DealCard
                                            key={deal.id}
                                            deal={deal}
                                            services={services}
                                            professionals={professionals}
                                            onEdit={handleEditDeal}
                                            onDelete={handleDeleteDeal}
                                        />
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </div>
            </ScrollArea>

            {/* Create Deal Modal */}
            <CreateDealModal
                open={isCreateModalOpen}
                onOpenChange={setIsCreateModalOpen}
                onSuccess={handleDealCreated}
                selectedContact={contact}
                services={services}
                professionals={professionals}
                contacts={[contact]}
            />

            {/* Edit Deal Modal */}
            <EditDealModal
                open={isEditDealOpen}
                onOpenChange={setIsEditDealOpen}
                deal={editingDeal}
                services={services}
                professionals={professionals}
                contacts={[contact]}
                onSuccess={(updatedDeal) => {
                    setDeals((prev) =>
                        prev.map((deal) =>
                            deal.id === updatedDeal.id ? updatedDeal : deal
                        )
                    );
                    setIsEditDealOpen(false);
                    setEditingDeal(null);
                }}
            />
        </div>
    );
};
