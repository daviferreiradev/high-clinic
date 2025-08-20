import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";

interface Service {
    id: string;
    name: string;
}

interface Tag {
    id: string;
    name: string;
    color: string;
}

export interface ContactFilters {
    services: string[];
    tags: string[];
    hasEmail: boolean | null;
    hasNotes: boolean | null;
    dateRange: {
        from: Date | null;
        to: Date | null;
    };
}

interface ContactFiltersModalProps {
    isOpen: boolean;
    onClose: () => void;
    filters: ContactFilters;
    onApplyFilters: (filters: ContactFilters) => void;
    onClearFilters: () => void;
}

export const ContactFiltersModal = ({
    isOpen,
    onClose,
    filters,
    onApplyFilters,
    onClearFilters,
}: ContactFiltersModalProps) => {
    const { user } = useAuth();
    const [services, setServices] = useState<Service[]>([]);
    const [tags, setTags] = useState<Tag[]>([]);
    const [localFilters, setLocalFilters] = useState<ContactFilters>(filters);
    const [loading, setLoading] = useState(false);

    const loadFiltersData = useCallback(async () => {
        if (!user?.id) return;

        setLoading(true);
        try {
            // Carregar serviços
            const { data: servicesData, error: servicesError } = await supabase
                .from("services")
                .select("id, name")
                .eq("user_id", user.id)
                .order("name");

            if (servicesError) throw servicesError;

            // Carregar tags
            const { data: tagsData, error: tagsError } = await supabase
                .from("tags")
                .select("id, name, color")
                .eq("user_id", user.id)
                .order("name");

            if (tagsError) throw tagsError;

            setServices(servicesData || []);
            setTags(tagsData || []);
        } catch (error) {
            console.error("Erro ao carregar dados para filtros:", error);
        } finally {
            setLoading(false);
        }
    }, [user?.id]);

    // Carregar serviços e tags ao abrir o modal
    useEffect(() => {
        if (isOpen && user?.id) {
            loadFiltersData();
        }
    }, [isOpen, user?.id, loadFiltersData]);

    // Sincronizar filtros locais com filtros externos
    useEffect(() => {
        setLocalFilters(filters);
    }, [filters]);

    const handleServiceToggle = (serviceId: string) => {
        setLocalFilters((prev) => ({
            ...prev,
            services: prev.services.includes(serviceId)
                ? prev.services.filter((id) => id !== serviceId)
                : [...prev.services, serviceId],
        }));
    };

    const handleTagToggle = (tagId: string) => {
        setLocalFilters((prev) => ({
            ...prev,
            tags: prev.tags.includes(tagId)
                ? prev.tags.filter((id) => id !== tagId)
                : [...prev.tags, tagId],
        }));
    };

    const handleDateRangeChange = (
        field: "from" | "to",
        date: Date | undefined
    ) => {
        setLocalFilters((prev) => ({
            ...prev,
            dateRange: {
                ...prev.dateRange,
                [field]: date || null,
            },
        }));
    };

    const handleApply = () => {
        onApplyFilters(localFilters);
        onClose();
    };

    const handleClear = () => {
        const clearedFilters: ContactFilters = {
            services: [],
            tags: [],
            hasEmail: null,
            hasNotes: null,
            dateRange: {
                from: null,
                to: null,
            },
        };
        setLocalFilters(clearedFilters);
        onClearFilters();
        onClose();
    };

    const getActiveFiltersCount = () => {
        let count = 0;
        if (localFilters.services.length > 0) count++;
        if (localFilters.tags.length > 0) count++;
        if (localFilters.hasEmail !== null) count++;
        if (localFilters.hasNotes !== null) count++;
        if (localFilters.dateRange.from || localFilters.dateRange.to) count++;
        return count;
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center justify-between">
                        Filtros Avançados
                        {getActiveFiltersCount() > 0 && (
                            <Badge variant="secondary" className="ml-2">
                                {getActiveFiltersCount()} ativo
                                {getActiveFiltersCount() > 1 ? "s" : ""}
                            </Badge>
                        )}
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-6 py-4">
                    {/* Filtrar por Serviços */}
                    <div className="space-y-3">
                        <Label className="text-sm font-medium">
                            Contatos que fizeram negócios com serviços:
                        </Label>
                        {loading ? (
                            <div className="text-sm text-muted-foreground">
                                Carregando serviços...
                            </div>
                        ) : services.length === 0 ? (
                            <div className="text-sm text-muted-foreground">
                                Nenhum serviço cadastrado
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto">
                                {services.map((service) => (
                                    <div
                                        key={service.id}
                                        className="flex items-center space-x-2"
                                    >
                                        <Checkbox
                                            id={`service-${service.id}`}
                                            checked={localFilters.services.includes(
                                                service.id
                                            )}
                                            onCheckedChange={() =>
                                                handleServiceToggle(service.id)
                                            }
                                        />
                                        <Label
                                            htmlFor={`service-${service.id}`}
                                            className="text-sm cursor-pointer"
                                        >
                                            {service.name}
                                        </Label>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Filtrar por Tags */}
                    <div className="space-y-3">
                        <Label className="text-sm font-medium">Tags:</Label>
                        {loading ? (
                            <div className="text-sm text-muted-foreground">
                                Carregando tags...
                            </div>
                        ) : tags.length === 0 ? (
                            <div className="text-sm text-muted-foreground">
                                Nenhuma tag cadastrada
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto">
                                {tags.map((tag) => (
                                    <div
                                        key={tag.id}
                                        className="flex items-center space-x-2"
                                    >
                                        <Checkbox
                                            id={`tag-${tag.id}`}
                                            checked={localFilters.tags.includes(
                                                tag.id
                                            )}
                                            onCheckedChange={() =>
                                                handleTagToggle(tag.id)
                                            }
                                        />
                                        <Label
                                            htmlFor={`tag-${tag.id}`}
                                            className="text-sm cursor-pointer flex items-center"
                                        >
                                            <div
                                                className="w-3 h-3 rounded-full mr-2"
                                                style={{
                                                    backgroundColor: tag.color,
                                                }}
                                            />
                                            {tag.name}
                                        </Label>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Filtrar por dados opcionais */}
                    <div className="space-y-3">
                        <Label className="text-sm font-medium">
                            Informações:
                        </Label>
                        <div className="space-y-2">
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="has-email"
                                    checked={localFilters.hasEmail === true}
                                    onCheckedChange={(checked) => {
                                        setLocalFilters((prev) => ({
                                            ...prev,
                                            hasEmail: checked ? true : null,
                                        }));
                                    }}
                                />
                                <Label
                                    htmlFor="has-email"
                                    className="text-sm cursor-pointer"
                                >
                                    Possui e-mail
                                </Label>
                            </div>
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="has-notes"
                                    checked={localFilters.hasNotes === true}
                                    onCheckedChange={(checked) => {
                                        setLocalFilters((prev) => ({
                                            ...prev,
                                            hasNotes: checked ? true : null,
                                        }));
                                    }}
                                />
                                <Label
                                    htmlFor="has-notes"
                                    className="text-sm cursor-pointer"
                                >
                                    Possui observações
                                </Label>
                            </div>
                        </div>
                    </div>

                    {/* Filtrar por data de criação */}
                    <div className="space-y-3">
                        <Label className="text-sm font-medium">
                            Data de criação:
                        </Label>
                        <div className="flex space-x-2">
                            <div className="flex-1">
                                <Label className="text-xs text-muted-foreground">
                                    De:
                                </Label>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            className={cn(
                                                "w-full justify-start text-left font-normal",
                                                !localFilters.dateRange.from &&
                                                    "text-muted-foreground"
                                            )}
                                        >
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {localFilters.dateRange.from
                                                ? format(
                                                      localFilters.dateRange
                                                          .from,
                                                      "dd/MM/yyyy",
                                                      { locale: ptBR }
                                                  )
                                                : "Selecionar"}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0">
                                        <Calendar
                                            mode="single"
                                            selected={
                                                localFilters.dateRange.from ||
                                                undefined
                                            }
                                            onSelect={(date) =>
                                                handleDateRangeChange(
                                                    "from",
                                                    date
                                                )
                                            }
                                            initialFocus
                                            locale={ptBR}
                                        />
                                    </PopoverContent>
                                </Popover>
                            </div>
                            <div className="flex-1">
                                <Label className="text-xs text-muted-foreground">
                                    Até:
                                </Label>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            className={cn(
                                                "w-full justify-start text-left font-normal",
                                                !localFilters.dateRange.to &&
                                                    "text-muted-foreground"
                                            )}
                                        >
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {localFilters.dateRange.to
                                                ? format(
                                                      localFilters.dateRange.to,
                                                      "dd/MM/yyyy",
                                                      { locale: ptBR }
                                                  )
                                                : "Selecionar"}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0">
                                        <Calendar
                                            mode="single"
                                            selected={
                                                localFilters.dateRange.to ||
                                                undefined
                                            }
                                            onSelect={(date) =>
                                                handleDateRangeChange(
                                                    "to",
                                                    date
                                                )
                                            }
                                            initialFocus
                                            locale={ptBR}
                                        />
                                    </PopoverContent>
                                </Popover>
                            </div>
                        </div>
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={handleClear}>
                        Limpar Filtros
                    </Button>
                    <Button variant="outline" onClick={onClose}>
                        Cancelar
                    </Button>
                    <Button onClick={handleApply}>Aplicar Filtros</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
