import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/auth/AuthProvider';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { MessageSquare, Plus, MoreHorizontal, Phone, Mail } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Separator } from '@/components/ui/separator';

interface PipelineColumn {
  id: string;
  name: string;
  color: string;
  position: number;
  deals: Deal[];
}

interface Deal {
  id: string;
  title: string;
  value: number;
  status: string;
  contact: {
    id: string;
    name: string | null;
    whatsapp_number: string;
    profile_picture_url: string | null;
  };
  created_at: string;
}

export const KanbanBoard = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [columns, setColumns] = useState<PipelineColumn[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchPipelineData();
    }
  }, [user]);

  const fetchPipelineData = async () => {
    try {
      setLoading(true);
      
      // Fetch pipeline columns
      const { data: columnsData, error: columnsError } = await supabase
        .from('pipeline_columns')
        .select('*')
        .eq('user_id', user?.id)
        .order('position');

      if (columnsError) {
        console.error('Error fetching columns:', columnsError);
        return;
      }

      // Fetch deals with contacts
      const { data: dealsData, error: dealsError } = await supabase
        .from('deals')
        .select(`
          *,
          contact:contacts(*)
        `)
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (dealsError) {
        console.error('Error fetching deals:', dealsError);
        return;
      }

      // Group deals by pipeline column
      const columnsWithDeals: PipelineColumn[] = (columnsData || []).map(column => ({
        ...column,
        deals: (dealsData || []).filter(deal => deal.pipeline_column_id === column.id)
      }));

      setColumns(columnsWithDeals);
    } catch (error) {
      console.error('Error fetching pipeline data:', error);
      toast({
        title: "Erro ao carregar pipeline",
        description: "Não foi possível carregar os dados do pipeline.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const formatWhatsAppNumber = (number: string) => {
    // Remove country code and format as WhatsApp number
    const cleaned = number.replace(/\D/g, '');
    if (cleaned.length === 13 && cleaned.startsWith('55')) {
      const formatted = cleaned.slice(2);
      return `(${formatted.slice(0, 2)}) ${formatted.slice(2, 7)}-${formatted.slice(7)}`;
    }
    return number;
  };

  const getContactInitials = (name: string) => {
    if (!name || name.trim() === '') return '?';
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Carregando pipeline...</p>
        </div>
      </div>
    );
  }

  if (columns.length === 0) {
    return (
      <div className="text-center py-12">
        <MessageSquare className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
        <h3 className="text-2xl font-bold mb-2">Seu pipeline está vazio</h3>
        <p className="text-muted-foreground mb-6">
          Conecte seu WhatsApp para começar a receber leads automaticamente ou adicione leads manualmente.
        </p>
        <Button>
          <Plus className="w-4 h-4 mr-2" />
          Adicionar Lead
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex overflow-x-auto pb-4 gap-6 min-h-[600px]">
        {columns.map((column) => (
          <div key={column.id} className="flex-shrink-0 w-80">
            <div className="space-y-4">
              {/* Column Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: column.color }}
                  />
                  <h3 className="font-semibold text-lg">{column.name}</h3>
                  <Badge variant="secondary" className="text-xs">
                    {column.deals.length}
                  </Badge>
                </div>
                <Button variant="ghost" size="sm">
                  <MoreHorizontal className="w-4 h-4" />
                </Button>
              </div>

              {/* Column Content */}
              <div className="space-y-3">
                {column.deals.map((deal) => (
                  <Card key={deal.id} className="hover:shadow-md transition-shadow cursor-pointer">
                    <CardContent className="p-4">
                      <div className="space-y-3">
                        {/* Deal Header */}
                        <div className="flex items-start justify-between">
                          <div className="flex items-center space-x-3">
                            <Avatar className="w-10 h-10">
                              <AvatarImage src={deal.contact.profile_picture_url || undefined} />
                              <AvatarFallback className="bg-secondary text-secondary-foreground text-sm">
                                {getContactInitials(deal.contact.name)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                              <h4 className="font-medium text-sm">
                                {deal.contact.name || 'Sem nome'}
                              </h4>
                              <p className="text-xs text-muted-foreground">
                                {formatWhatsAppNumber(deal.contact.whatsapp_number)}
                              </p>
                            </div>
                          </div>
                          <Button variant="ghost" size="sm">
                            <MoreHorizontal className="w-4 h-4" />
                          </Button>
                        </div>

                        {/* Deal Info */}
                        <div>
                          <p className="text-sm font-medium mb-1">{deal.title}</p>
                          <div className="flex items-center justify-between">
                            <span className="text-lg font-bold text-success">
                              {formatCurrency(deal.value)}
                            </span>
                            <Badge 
                              variant={deal.status === 'won' ? 'default' : deal.status === 'lost' ? 'destructive' : 'secondary'}
                              className="text-xs"
                            >
                              {deal.status === 'won' ? 'Ganho' : deal.status === 'lost' ? 'Perdido' : 'Aberto'}
                            </Badge>
                          </div>
                        </div>

                        <Separator />

                        {/* Deal Footer */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <Button variant="ghost" size="sm" className="h-7 px-2">
                              <MessageSquare className="w-3 h-3 mr-1" />
                              Chat
                            </Button>
                            <Button variant="ghost" size="sm" className="h-7 px-2">
                              <Phone className="w-3 h-3 mr-1" />
                              Ligar
                            </Button>
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(deal.created_at), { 
                              addSuffix: true, 
                              locale: ptBR 
                            })}
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {/* Add Deal Button */}
                <Card className="border-dashed border-2 hover:border-primary transition-colors">
                  <CardContent className="p-4">
                    <Button variant="ghost" className="w-full h-12 text-muted-foreground">
                      <Plus className="w-4 h-4 mr-2" />
                      Adicionar Lead
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};