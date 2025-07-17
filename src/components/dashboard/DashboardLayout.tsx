import { useState } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  MessageSquare, 
  Settings, 
  LogOut, 
  Bell, 
  Search,
  Plus,
  Filter,
  Calendar,
  BarChart3,
  Users,
  TrendingUp,
  TestTube2
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { KanbanBoard } from './KanbanBoard';
import { WhatsAppOnboarding } from './WhatsAppOnboarding';
import { Link } from 'react-router-dom';

export const DashboardLayout = () => {
  const { user, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<'pipeline' | 'messages' | 'analytics' | 'settings'>('pipeline');
  const [showOnboarding, setShowOnboarding] = useState(false);

  const handleGetStarted = () => {
    setShowOnboarding(true);
  };

  const handleOnboardingComplete = () => {
    setShowOnboarding(false);
  };

  const getUserInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (showOnboarding) {
    return <WhatsAppOnboarding onComplete={handleOnboardingComplete} />;
  }

  return (
    <div className="min-h-screen bg-gradient-background">
      {/* Header */}
      <header className="bg-card border-b border-border shadow-sm">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-6">
              <div className="flex items-center space-x-2">
                <MessageSquare className="w-8 h-8 text-secondary" />
                <h1 className="text-2xl font-bold">
                  CRM <span className="gradient-text">Harmoniza</span>
                </h1>
              </div>
              
              <nav className="hidden md:flex space-x-1">
                <Button
                  variant={activeTab === 'pipeline' ? 'default' : 'ghost'}
                  onClick={() => setActiveTab('pipeline')}
                  className="relative"
                >
                  <Users className="w-4 h-4 mr-2" />
                  Pipeline
                </Button>
                <Button
                  variant={activeTab === 'messages' ? 'default' : 'ghost'}
                  onClick={() => setActiveTab('messages')}
                  className="relative"
                >
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Conversas
                  <Badge variant="secondary" className="ml-2">3</Badge>
                </Button>
                <Button
                  variant={activeTab === 'analytics' ? 'default' : 'ghost'}
                  onClick={() => setActiveTab('analytics')}
                >
                  <BarChart3 className="w-4 h-4 mr-2" />
                  Analytics
                </Button>
                <Button
                  variant={activeTab === 'settings' ? 'default' : 'ghost'}
                  onClick={() => setActiveTab('settings')}
                >
                  <Settings className="w-4 h-4 mr-2" />
                  Configurações
                </Button>
              </nav>
            </div>

            <div className="flex items-center space-x-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar leads, conversas..."
                  className="pl-10 w-80 hidden lg:block"
                />
              </div>
              
              <Button variant="outline" size="icon">
                <Bell className="w-4 h-4" />
              </Button>
              
              <Link to="/whatsapp-test">
                <Button variant="outline" size="sm">
                  <TestTube2 className="w-4 h-4 mr-2" />
                  Teste WhatsApp
                </Button>
              </Link>
              
              <div className="flex items-center space-x-2">
                <Avatar className="w-8 h-8">
                  <AvatarImage src={user?.user_metadata?.avatar_url} />
                  <AvatarFallback className="bg-secondary text-secondary-foreground">
                    {getUserInitials(user?.user_metadata?.full_name || user?.email || 'U')}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden md:block">
                  <p className="text-sm font-medium">{user?.user_metadata?.full_name || 'Usuário'}</p>
                  <p className="text-xs text-muted-foreground">{user?.user_metadata?.clinic_name || 'Clínica'}</p>
                </div>
              </div>
              
              <Button variant="outline" size="icon" onClick={signOut}>
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-6">
        {activeTab === 'pipeline' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-3xl font-bold tracking-tight">Pipeline de Vendas</h2>
                <p className="text-muted-foreground">
                  Gerencie seus leads e acompanhe o progresso dos seus negócios
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <Button variant="outline" size="sm">
                  <Filter className="w-4 h-4 mr-2" />
                  Filtrar
                </Button>
                <Button variant="outline" size="sm">
                  <Calendar className="w-4 h-4 mr-2" />
                  Período
                </Button>
                <Button size="sm" onClick={handleGetStarted}>
                  <Plus className="w-4 h-4 mr-2" />
                  Novo Lead
                </Button>
              </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total de Leads</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">0</div>
                  <p className="text-xs text-muted-foreground">
                    Conecte o WhatsApp para começar
                  </p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Valor Total</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">R$ 0,00</div>
                  <p className="text-xs text-muted-foreground">
                    Em negociação
                  </p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Taxa de Conversão</CardTitle>
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">0%</div>
                  <p className="text-xs text-muted-foreground">
                    Últimos 30 dias
                  </p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Procedimentos</CardTitle>
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">0</div>
                  <p className="text-xs text-muted-foreground">
                    Este mês
                  </p>
                </CardContent>
              </Card>
            </div>

            <KanbanBoard />
          </div>
        )}

        {activeTab === 'messages' && (
          <div className="space-y-6">
            <div className="text-center py-12">
              <MessageSquare className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-2xl font-bold mb-2">Conecte seu WhatsApp</h3>
              <p className="text-muted-foreground mb-6">
                Para começar a receber e gerenciar conversas, você precisa conectar sua conta do WhatsApp Business.
              </p>
              <Button onClick={handleGetStarted}>
                Conectar WhatsApp
              </Button>
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="space-y-6">
            <div className="text-center py-12">
              <BarChart3 className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-2xl font-bold mb-2">Analytics em Breve</h3>
              <p className="text-muted-foreground">
                Dashboards detalhados com métricas de vendas, conversões e performance estarão disponíveis em breve.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="space-y-6">
            <div className="text-center py-12">
              <Settings className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-2xl font-bold mb-2">Configurações</h3>
              <p className="text-muted-foreground">
                Painel de configurações será implementado em breve.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};