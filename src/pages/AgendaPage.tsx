import React, { useState, useEffect, useCallback } from "react";
import {
    format,
    parseISO,
    isSameDay,
    startOfMonth,
    endOfMonth,
    startOfWeek,
    endOfWeek,
    addDays,
    addMonths,
    subMonths,
    isToday,
    isSameMonth,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import { useAuth } from "@/components/auth/AuthProvider";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import {
    Plus,
    ChevronLeft,
    ChevronRight,
    Clock,
    DollarSign,
    User,
    Phone,
    Edit,
    Trash2,
    MoreVertical,
} from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EditDealModal } from "@/components/dashboard/EditDealModal";
import { CreateDealModal } from "@/components/dashboard/CreateDealModal";
import { DeleteConfirmationModal } from "@/components/dashboard/DeleteConfirmationModal";
import { DayEventsModal } from "@/components/dashboard/DayEventsModal";
import { EventDetailModal } from "@/components/dashboard/EventDetailModal";
import { cn } from "@/lib/utils";

interface Deal {
    id: string;
    title: string;
    value: number | null;
    status: string;
    created_at: string;
    updated_at: string;
    appointment_datetime: string | null;
    notes: string | null;
    contact_id: string;
    professional_id: string | null;
    service_id: string | null;
    user_id: string;
    contacts?: {
        name: string | null;
        whatsapp_number: string;
    };
    professionals?: {
        name: string;
    };
    services?: {
        name: string;
    };
}

interface Service {
    id: string;
    name: string;
    price: number | null;
}

interface Professional {
    id: string;
    name: string;
}

interface Contact {
    id: string;
    name: string | null;
    whatsapp_number: string;
}

export const AgendaPage = () => {
    const { user } = useAuth();
    const { toast } = useToast();

    const [currentDate, setCurrentDate] = useState<Date>(new Date());
    const [viewMode, setViewMode] = useState<"month" | "week" | "day">("month");
    const [deals, setDeals] = useState<Deal[]>([]);
    const [services, setServices] = useState<Service[]>([]);
    const [professionals, setProfessionals] = useState<Professional[]>([]);
    const [contacts, setContacts] = useState<Contact[]>([]);
    const [loading, setLoading] = useState(true);

    // Modal states
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [isDayEventsModalOpen, setIsDayEventsModalOpen] = useState(false);
    const [isEventDetailModalOpen, setIsEventDetailModalOpen] = useState(false);
    const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);
    const [selectedDate, setSelectedDate] = useState<Date | null>(null);
    const [selectedDateForCreation, setSelectedDateForCreation] =
        useState<Date | null>(null);

    const fetchData = useCallback(async () => {
        if (!user?.id) return;

        setLoading(true);
        try {
            // Fetch deals with related data
            const { data: dealsData, error: dealsError } = await supabase
                .from("deals")
                .select(
                    `
                    *,
                    contacts!deals_contact_id_fkey (
                        name,
                        whatsapp_number
                    ),
                    professionals!deals_professional_id_fkey (
                        name
                    ),
                    services!deals_service_id_fkey (
                        name
                    )
                `
                )
                .eq("user_id", user.id)
                .order("created_at", { ascending: false });

            if (dealsError) throw dealsError;

            // Fetch services
            const { data: servicesData, error: servicesError } = await supabase
                .from("services")
                .select("*")
                .eq("user_id", user.id)
                .order("name");

            if (servicesError) throw servicesError;

            // Fetch professionals
            const { data: professionalsData, error: professionalsError } =
                await supabase
                    .from("professionals")
                    .select("*")
                    .eq("user_id", user.id)
                    .order("name");

            if (professionalsError) throw professionalsError;

            // Fetch contacts
            const { data: contactsData, error: contactsError } = await supabase
                .from("contacts")
                .select("id, name, whatsapp_number")
                .eq("user_id", user.id)
                .order("name");

            if (contactsError) throw contactsError;

            setDeals(dealsData || []);
            setServices(servicesData || []);
            setProfessionals(professionalsData || []);
            setContacts(contactsData || []);
        } catch (error) {
            console.error("Error fetching data:", error);
            toast({
                title: "Erro",
                description: "Não foi possível carregar os dados.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    }, [user?.id, toast]);

    useEffect(() => {
        if (user?.id) {
            fetchData();
        }
    }, [user?.id, fetchData]);

    const getDealsForDate = (date: Date) => {
        return deals.filter((deal) => {
            const dealDate = deal.appointment_datetime
                ? parseISO(deal.appointment_datetime)
                : parseISO(deal.created_at);
            return isSameDay(dealDate, date);
        });
    };

    const handlePrevious = () => {
        setCurrentDate((prev) => subMonths(prev, 1));
    };

    const handleNext = () => {
        setCurrentDate((prev) => addMonths(prev, 1));
    };

    const handleToday = () => {
        setCurrentDate(new Date());
    };

    const handleCreateDeal = (date: Date) => {
        setSelectedDateForCreation(date);
        setIsCreateModalOpen(true);
    };

    const handleEditDeal = (deal: Deal) => {
        setSelectedDeal(deal);
        setIsEditModalOpen(true);
    };

    const handleDeleteDeal = (deal: Deal) => {
        setSelectedDeal(deal);
        setIsDeleteModalOpen(true);
    };

    const handleDayClick = (date: Date) => {
        const dayDeals = getDealsForDate(date);
        if (dayDeals.length > 0) {
            setSelectedDate(date);
            setIsDayEventsModalOpen(true);
        } else {
            handleCreateDeal(date);
        }
    };

    const handleEventClick = (event: React.MouseEvent, deal: Deal) => {
        event.stopPropagation();
        setSelectedDeal(deal);
        setIsEventDetailModalOpen(true);
    };

    const handleEditFromDetail = (deal: Deal) => {
        setIsEventDetailModalOpen(false);
        setSelectedDeal(deal);
        setIsEditModalOpen(true);
    };

    const handleDeleteFromDetail = (deal: Deal) => {
        setIsEventDetailModalOpen(false);
        setSelectedDeal(deal);
        setIsDeleteModalOpen(true);
    };

    const confirmDeleteDeal = async () => {
        if (!selectedDeal || !user?.id) return;

        try {
            const { error } = await supabase
                .from("deals")
                .delete()
                .eq("id", selectedDeal.id)
                .eq("user_id", user.id);

            if (error) throw error;

            setDeals((prev) =>
                prev.filter((deal) => deal.id !== selectedDeal.id)
            );
            setIsDeleteModalOpen(false);
            setSelectedDeal(null);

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

    const formatCurrency = (value: number | null) => {
        if (!value) return "R$ 0,00";
        return new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL",
        }).format(value);
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case "won":
                return "bg-green-100 border-green-300 text-green-800";
            case "lost":
                return "bg-red-100 border-red-300 text-red-800";
            default:
                return "bg-blue-100 border-blue-300 text-blue-800";
        }
    };

    const renderMonthView = () => {
        const monthStart = startOfMonth(currentDate);
        const monthEnd = endOfMonth(monthStart);
        const startDate = startOfWeek(monthStart, { weekStartsOn: 0 });
        const endDate = endOfWeek(monthEnd, { weekStartsOn: 0 });

        const dateFormat = "d";
        const rows = [];

        let days = [];
        let day = startDate;

        // Days of week header
        const daysOfWeek = [];
        for (let i = 0; i < 7; i++) {
            daysOfWeek.push(
                <div
                    key={i}
                    className="p-2 text-center text-sm font-medium text-muted-foreground border-r last:border-r-0"
                >
                    {format(addDays(startDate, i), "EEE", { locale: ptBR })}
                </div>
            );
        }

        rows.push(
            <div key="header" className="grid grid-cols-7 border-b">
                {daysOfWeek}
            </div>
        );

        // Calendar days
        while (day <= endDate) {
            for (let i = 0; i < 7; i++) {
                const cloneDay = day;
                const dayDeals = getDealsForDate(day);

                days.push(
                    <div
                        key={day.toString()}
                        className={cn(
                            "min-h-[120px] p-2 border-r last:border-r-0 border-b cursor-pointer hover:bg-muted/30 transition-colors group",
                            !isSameMonth(day, monthStart) &&
                                "bg-muted/10 text-muted-foreground",
                            isToday(day) && "bg-blue-50"
                        )}
                        onClick={() => handleDayClick(cloneDay)}
                    >
                        <div
                            className={cn(
                                "w-6 h-6 rounded-full flex items-center justify-center text-sm mb-1",
                                isToday(day) && "bg-blue-600 text-white"
                            )}
                        >
                            {format(day, dateFormat)}
                        </div>

                        <div className="space-y-1">
                            {dayDeals.slice(0, 3).map((deal) => (
                                <TooltipProvider key={deal.id}>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <div
                                                className={cn(
                                                    "text-xs p-1 rounded border text-left cursor-pointer hover:shadow-sm group",
                                                    getStatusColor(deal.status)
                                                )}
                                                onClick={(e) =>
                                                    handleEventClick(e, deal)
                                                }
                                            >
                                                <div className="flex items-center justify-between">
                                                    <span className="truncate flex-1">
                                                        {deal.appointment_datetime &&
                                                            format(
                                                                parseISO(
                                                                    deal.appointment_datetime
                                                                ),
                                                                "HH:mm"
                                                            )}{" "}
                                                        {deal.title}
                                                    </span>
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger
                                                            onClick={(e) =>
                                                                e.stopPropagation()
                                                            }
                                                            className="opacity-0 group-hover:opacity-100 hover:bg-black/10 rounded p-0.5 ml-1"
                                                        >
                                                            <MoreVertical className="w-3 h-3" />
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent
                                                            align="end"
                                                            className="w-40"
                                                        >
                                                            <DropdownMenuItem
                                                                onClick={(
                                                                    e
                                                                ) => {
                                                                    e.stopPropagation();
                                                                    handleEditDeal(
                                                                        deal
                                                                    );
                                                                }}
                                                                className="cursor-pointer"
                                                            >
                                                                <Edit className="w-3 h-3 mr-2" />
                                                                Editar
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem
                                                                onClick={(
                                                                    e
                                                                ) => {
                                                                    e.stopPropagation();
                                                                    handleDeleteDeal(
                                                                        deal
                                                                    );
                                                                }}
                                                                className="text-red-600 cursor-pointer"
                                                            >
                                                                <Trash2 className="w-3 h-3 mr-2" />
                                                                Excluir
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </div>
                                            </div>
                                        </TooltipTrigger>
                                        <TooltipContent
                                            side="top"
                                            className="max-w-xs"
                                        >
                                            <div className="space-y-1 text-xs">
                                                <div className="font-semibold">
                                                    {deal.title}
                                                </div>
                                                {deal.contacts && (
                                                    <div className="flex items-center gap-1">
                                                        <Phone className="w-3 h-3" />
                                                        {deal.contacts.name ||
                                                            deal.contacts
                                                                .whatsapp_number}
                                                    </div>
                                                )}
                                                {deal.value && (
                                                    <div className="flex items-center gap-1">
                                                        <DollarSign className="w-3 h-3" />
                                                        {formatCurrency(
                                                            deal.value
                                                        )}
                                                    </div>
                                                )}
                                                {deal.professionals && (
                                                    <div className="flex items-center gap-1">
                                                        <User className="w-3 h-3" />
                                                        {
                                                            deal.professionals
                                                                .name
                                                        }
                                                    </div>
                                                )}
                                                {deal.appointment_datetime && (
                                                    <div className="flex items-center gap-1">
                                                        <Clock className="w-3 h-3" />
                                                        {format(
                                                            parseISO(
                                                                deal.appointment_datetime
                                                            ),
                                                            "dd/MM/yyyy HH:mm"
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </TooltipContent>
                                    </Tooltip>
                                </TooltipProvider>
                            ))}

                            {dayDeals.length > 3 && (
                                <div className="text-xs text-muted-foreground">
                                    +{dayDeals.length - 3} mais
                                </div>
                            )}
                        </div>
                    </div>
                );
                day = addDays(day, 1);
            }

            rows.push(
                <div key={day.toString()} className="grid grid-cols-7">
                    {days}
                </div>
            );
            days = [];
        }

        return <div className="border rounded-lg overflow-hidden">{rows}</div>;
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
                    <p className="text-muted-foreground">
                        Carregando agenda...
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full p-8">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                    <h1 className="text-2xl font-semibold text-foreground">
                        Agenda
                    </h1>

                    {/* Navigation Controls */}
                    <div className="flex items-center gap-2">
                        <Button
                            onClick={handleToday}
                            variant="outline"
                            size="sm"
                        >
                            Hoje
                        </Button>
                        <div className="flex items-center">
                            <Button
                                onClick={handlePrevious}
                                variant="ghost"
                                size="sm"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </Button>
                            <Button
                                onClick={handleNext}
                                variant="ghost"
                                size="sm"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </Button>
                        </div>
                        <h2 className="text-xl font-semibold min-w-[200px]">
                            {format(currentDate, "MMMM yyyy", { locale: ptBR })
                                .charAt(0)
                                .toUpperCase() +
                                format(currentDate, "MMMM yyyy", {
                                    locale: ptBR,
                                }).slice(1)}
                        </h2>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {/* View Mode Buttons */}
                    <div className="flex border rounded-lg overflow-hidden">
                        <Button
                            variant={viewMode === "month" ? "default" : "ghost"}
                            size="sm"
                            onClick={() => setViewMode("month")}
                            className="rounded-none"
                        >
                            Mês
                        </Button>
                        <Button
                            variant={viewMode === "week" ? "default" : "ghost"}
                            size="sm"
                            onClick={() => setViewMode("week")}
                            className="rounded-none"
                            disabled
                        >
                            Semana
                        </Button>
                        <Button
                            variant={viewMode === "day" ? "default" : "ghost"}
                            size="sm"
                            onClick={() => setViewMode("day")}
                            className="rounded-none"
                            disabled
                        >
                            Dia
                        </Button>
                    </div>

                    <Button onClick={() => handleCreateDeal(new Date())}>
                        <Plus className="w-4 h-4" />
                        Novo Negócio
                    </Button>
                </div>
            </div>

            {/* Calendar */}
            <div className="flex-1 min-h-0">
                {viewMode === "month" && renderMonthView()}
            </div>

            {/* Modals */}
            <CreateDealModal
                open={isCreateModalOpen}
                onOpenChange={setIsCreateModalOpen}
                selectedDate={selectedDateForCreation}
                contacts={contacts}
                services={services}
                professionals={professionals}
                onSuccess={(newDeal) => {
                    setDeals((prev) => [
                        {
                            ...newDeal,
                            updated_at:
                                newDeal.created_at || new Date().toISOString(),
                            user_id: newDeal.user_id || "",
                        },
                        ...prev,
                    ]);
                    setIsCreateModalOpen(false);
                    toast({
                        title: "Negócio criado",
                        description: "O negócio foi criado com sucesso.",
                    });
                }}
            />

            <EditDealModal
                open={isEditModalOpen}
                onOpenChange={setIsEditModalOpen}
                deal={
                    selectedDeal
                        ? {
                              ...selectedDeal,
                              status: selectedDeal.status as
                                  | "open"
                                  | "won"
                                  | "lost",
                          }
                        : null
                }
                contacts={contacts}
                services={services}
                professionals={professionals}
                onSuccess={(updatedDeal) => {
                    setDeals((prev) =>
                        prev.map((deal) =>
                            deal.id === updatedDeal.id ? updatedDeal : deal
                        )
                    );
                    setIsEditModalOpen(false);
                    setSelectedDeal(null);
                    toast({
                        title: "Negócio atualizado",
                        description: "O negócio foi atualizado com sucesso.",
                    });
                }}
            />

            <DeleteConfirmationModal
                open={isDeleteModalOpen}
                onOpenChange={setIsDeleteModalOpen}
                title="Confirmar Exclusão"
                description={`Tem certeza que deseja excluir o negócio "${selectedDeal?.title}"?`}
                onConfirm={confirmDeleteDeal}
            />

            <DayEventsModal
                open={isDayEventsModalOpen}
                onOpenChange={setIsDayEventsModalOpen}
                date={selectedDate}
                events={selectedDate ? getDealsForDate(selectedDate) : []}
                onCreateNew={() =>
                    selectedDate && handleCreateDeal(selectedDate)
                }
                onEditEvent={handleEditDeal}
                onDeleteEvent={handleDeleteDeal}
            />

            <EventDetailModal
                open={isEventDetailModalOpen}
                onOpenChange={setIsEventDetailModalOpen}
                event={selectedDeal}
                onEdit={handleEditFromDetail}
                onDelete={handleDeleteFromDetail}
            />
        </div>
    );
};
