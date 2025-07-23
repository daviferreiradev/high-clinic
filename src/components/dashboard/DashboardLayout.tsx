import { useState, useEffect } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { supabase } from '@/integrations/supabase/client';
import { KanbanBoard } from './KanbanBoard';
import { WhatsAppOnboarding } from './WhatsAppOnboarding';
import { ChatWindow } from '@/components/chat/ChatWindow';
import { ConversationsList } from '@/components/chat/ConversationsList';
import { RealtimeNotifications } from '@/components/chat/RealtimeNotifications';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Users, 
  Clock, 
  CheckCircle, 
  MessageSquare, 
  Phone, 
  Settings,
  Plus,
  Smartphone,
  LogOut,
  AlertCircle
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQuery } from '@tanstack/react-query';

export const DashboardLayout = () => {
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [whatsappConnected, setWhatsappConnected] = useState(false);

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

  const { data: whatsappSettings } = useQuery({
    queryKey: ['whatsapp-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('whatsapp_settings')
        .select('*')
        .eq('user_id', user?.id)
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  useEffect(() => {
    if (whatsappSettings) {
      setWhatsappConnected(whatsappSettings.is_connected || false);
    }
  }, [whatsappSettings]);

  const handleGetStarted = () => {
    setShowOnboarding(true);
  };

  const handleOnboardingComplete = () => {
    setShowOnboarding(false);
    setWhatsappConnected(true);
    toast({
      title: "WhatsApp configurado!",
      description: "Sua conta está pronta para receber mensagens.",
    });
  };

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
    }
  };

  const handleOpenChat = (conversationId?: string) => {
    setSelectedConversation(conversationId || null);
    setShowChat(true);
  };

  const handleCloseChat = () => {
    setShowChat(false);
    setSelectedConversation(null);
  };

  if (showOnboarding) {
    return <WhatsAppOnboarding onComplete={handleOnboardingComplete} />;
  }

  const totalLeads = leads.length;
  const newLeads = leads.filter(lead => lead.status === 'new').length;
  const inProgress = leads.filter(lead => lead.status === 'in_progress').length;
  const closedLeads = leads.filter(lead => lead.status === 'closed').length;

  return (
    <div className="min-h-screen bg-gradient-background">
      <RealtimeNotifications />
      
      {/* Header */}
      <header className="bg-card border-b border-border">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold text-foreground">
                CRM Dashboard
              </h1>
              
              {/* WhatsApp Status Indicator */}
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${whatsappConnected ? 'bg-success' : 'bg-destructive'}`} />
                <span className="text-sm text-muted-foreground">
                  WhatsApp {whatsappConnected ? 'Conectado' : 'Não Conectado'}
                </span>
                {!whatsappConnected && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleGetStarted}
                    className="ml-2"
                  >
                    <Settings className="w-4 h-4 mr-2" />
                    Configurar
                  </Button>
                )}
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <span className="text-sm text-muted-foreground">
                Olá, {user?.email}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSignOut}
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sair
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total de Leads</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalLeads}</div>
              {totalLeads === 0 && !whatsappConnected && (
                <div className="mt-2 space-y-2">
                  <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                    <AlertCircle className="w-3 h-3" />
                    <span>Conecte o WhatsApp para começar</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleGetStarted}
                    className="w-full"
                  >
                    <Smartphone className="w-4 h-4 mr-2" />
                    Conectar WhatsApp
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Novos</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{newLeads}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Em Andamento</CardTitle>
              <MessageSquare className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{inProgress}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Finalizados</CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{closedLeads}</div>
            </CardContent>
          </Card>
        </div>

        {/* Kanban Board */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Pipeline de Vendas</h2>
            <div className="flex items-center space-x-2">
              <ConversationsList onOpenChat={handleOpenChat} />
              {whatsappConnected && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleGetStarted}
                >
                  <Settings className="w-4 h-4 mr-2" />
                  Reconfigurar WhatsApp
                </Button>
              )}
            </div>
          </div>
          
          <KanbanBoard 
            onGetStarted={handleGetStarted}
            whatsappConnected={whatsappConnected}
          />
        </div>
      </main>

      {/* Chat Window */}
      {showChat && (
        <ChatWindow 
          conversationId={selectedConversation}
          onClose={handleCloseChat}
        />
      )}
    </div>
  );
};
