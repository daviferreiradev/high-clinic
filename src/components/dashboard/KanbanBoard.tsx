import { useState, useEffect } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LeadModal } from './LeadModal';
import { 
  DndContext, 
  DragEndEvent, 
  DragStartEvent,
  useSensor,
  useSensors,
  PointerSensor,
  KeyboardSensor,
  closestCenter
} from '@dnd-kit/core';
import { 
  SortableContext, 
  useSortable,
  verticalListSortingStrategy,
  sortableKeyboardCoordinates
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { 
  Phone, 
  Mail, 
  MessageSquare, 
  Calendar, 
  User, 
  Plus,
  Settings,
  Smartphone,
  AlertCircle
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useQueryClient } from '@tanstack/react-query';

interface KanbanBoardProps {
  onGetStarted?: () => void;
  whatsappConnected?: boolean;
}

export const KanbanBoard = ({ onGetStarted, whatsappConnected = false }: KanbanBoardProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [selectedLead, setSelectedLead] = useState<any>(null);
  const [showLeadModal, setShowLeadModal] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const { data: leads = [], isLoading: leadsLoading } = useQuery({
    queryKey: ['leads'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('leads')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });

  const { data: columns = [], isLoading: columnsLoading } = useQuery({
    queryKey: ['columns'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('columns')
        .select('*')
        .eq('user_id', user?.id)
        .order('order_position', { ascending: true });
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });

  useEffect(() => {
    if (user && columns.length === 0) {
      createDefaultColumns();
    }
  }, [user, columns]);

  const createDefaultColumns = async () => {
    const defaultColumns = [
      { name: 'Novos Leads', status: 'new', color: '#3b82f6', order_position: 1 },
      { name: 'Em Contato', status: 'in_progress', color: '#f59e0b', order_position: 2 },
      { name: 'Interessados', status: 'interested', color: '#10b981', order_position: 3 },
      { name: 'Agendados', status: 'scheduled', color: '#8b5cf6', order_position: 4 },
      { name: 'Finalizados', status: 'closed', color: '#6b7280', order_position: 5 }
    ];

    try {
      for (const column of defaultColumns) {
        await supabase
          .from('columns')
          .insert({
            user_id: user?.id,
            name: column.name,
            status: column.status,
            color: column.color,
            order_position: column.order_position
          });
      }
      queryClient.invalidateQueries({ queryKey: ['columns'] });
    } catch (error) {
      console.error('Error creating default columns:', error);
    }
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    
    if (!over) return;
    
    const leadId = active.id as string;
    const newColumnId = over.id as string;
    
    try {
      await supabase
        .from('leads')
        .update({ 
          status: newColumnId,
          updated_at: new Date().toISOString()
        })
        .eq('id', leadId);
      
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      
      toast({
        title: "Lead atualizado!",
        description: "O status do lead foi alterado com sucesso.",
      });
    } catch (error) {
      console.error('Error updating lead:', error);
      toast({
        title: "Erro ao atualizar lead",
        description: "Houve um problema ao alterar o status do lead.",
        variant: "destructive",
      });
    }
    
    setActiveId(null);
  };

  const handleLeadClick = (lead: any) => {
    setSelectedLead(lead);
    setShowLeadModal(true);
  };

  const handleCloseModal = () => {
    setShowLeadModal(false);
    setSelectedLead(null);
  };

  const handleSaveLead = async (leadData: any) => {
    try {
      if (selectedLead) {
        await supabase
          .from('leads')
          .update({
            ...leadData,
            updated_at: new Date().toISOString()
          })
          .eq('id', selectedLead.id);
      } else {
        await supabase
          .from('leads')
          .insert({
            ...leadData,
            user_id: user?.id,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          });
      }
      
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      handleCloseModal();
      
      toast({
        title: selectedLead ? "Lead atualizado!" : "Lead criado!",
        description: selectedLead ? "As informações do lead foram atualizadas." : "O novo lead foi adicionado ao pipeline.",
      });
    } catch (error) {
      console.error('Error saving lead:', error);
      toast({
        title: "Erro ao salvar lead",
        description: "Houve um problema ao salvar as informações do lead.",
        variant: "destructive",
      });
    }
  };

  if (leadsLoading || columnsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Carregando pipeline...</p>
        </div>
      </div>
    );
  }

  if (columns.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center space-y-4">
          <div className="bg-muted/50 p-8 rounded-lg">
            <AlertCircle className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-medium mb-2">Configurando seu pipeline</h3>
            <p className="text-muted-foreground mb-4">
              Estamos criando as colunas padrão para seu pipeline de vendas.
            </p>
            {!whatsappConnected && onGetStarted && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  Conecte seu WhatsApp para começar a receber leads automaticamente
                </p>
                <Button onClick={onGetStarted} className="w-full">
                  <Smartphone className="w-4 h-4 mr-2" />
                  Configurar WhatsApp
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const activeItem = activeId ? leads.find(lead => lead.id === activeId) : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Button
            onClick={() => {
              setSelectedLead(null);
              setShowLeadModal(true);
            }}
            size="sm"
          >
            <Plus className="w-4 h-4 mr-2" />
            Novo Lead
          </Button>
          {!whatsappConnected && onGetStarted && (
            <Button
              variant="outline"
              size="sm"
              onClick={onGetStarted}
            >
              <Settings className="w-4 h-4 mr-2" />
              Configurar WhatsApp
            </Button>
          )}
        </div>
        <div className="text-sm text-muted-foreground">
          {leads.length} leads no pipeline
        </div>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
          {columns.map((column) => (
            <KanbanColumn
              key={column.id}
              column={column}
              leads={leads.filter(lead => lead.status === column.status)}
              onLeadClick={handleLeadClick}
            />
          ))}
        </div>
        
        <DragOverlay>
          {activeItem && (
            <LeadCard lead={activeItem} onClick={() => {}} isDragging />
          )}
        </DragOverlay>
      </DndContext>

      {showLeadModal && (
        <LeadModal
          lead={selectedLead}
          onClose={handleCloseModal}
          onSave={handleSaveLead}
        />
      )}
    </div>
  );
};

interface KanbanColumnProps {
  column: any;
  leads: any[];
  onLeadClick: (lead: any) => void;
}

const KanbanColumn = ({ column, leads, onLeadClick }: KanbanColumnProps) => {
  const { setNodeRef } = useSortable({
    id: column.status,
    data: {
      type: 'Column',
      column,
    },
  });

  return (
    <div ref={setNodeRef} className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div 
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: column.color }}
          />
          <h3 className="font-medium">{column.name}</h3>
        </div>
        <Badge variant="secondary">{leads.length}</Badge>
      </div>
      
      <SortableContext items={leads.map(lead => lead.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-3 min-h-[200px]">
          {leads.map((lead) => (
            <LeadCard
              key={lead.id}
              lead={lead}
              onClick={() => onLeadClick(lead)}
            />
          ))}
        </div>
      </SortableContext>
    </div>
  );
};

interface LeadCardProps {
  lead: any;
  onClick: () => void;
  isDragging?: boolean;
}

const LeadCard = ({ lead, onClick, isDragging = false }: LeadCardProps) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: isCurrentlyDragging,
  } = useSortable({ id: lead.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isCurrentlyDragging ? 0.5 : 1,
  };

  return (
    <Card
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`cursor-pointer hover:shadow-md transition-shadow ${
        isDragging ? 'shadow-lg' : ''
      }`}
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="font-medium text-sm">{lead.name}</h4>
            <Badge variant="outline" className="text-xs">
              {lead.source || 'WhatsApp'}
            </Badge>
          </div>
          
          <div className="space-y-1">
            {lead.phone && (
              <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                <Phone className="w-3 h-3" />
                <span>{lead.phone}</span>
              </div>
            )}
            {lead.email && (
              <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                <Mail className="w-3 h-3" />
                <span>{lead.email}</span>
              </div>
            )}
            {lead.last_message && (
              <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                <MessageSquare className="w-3 h-3" />
                <span className="truncate">{lead.last_message}</span>
              </div>
            )}
          </div>
          
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center space-x-1">
              <Calendar className="w-3 h-3" />
              <span>{new Date(lead.created_at).toLocaleDateString()}</span>
            </div>
            {lead.assigned_to && (
              <div className="flex items-center space-x-1">
                <User className="w-3 h-3" />
                <span>{lead.assigned_to}</span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
