import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MessageSquare, Send, Phone, User, Clock, CheckCircle, AlertCircle, Loader2, ArrowLeft, Home } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/auth/AuthProvider';
import { Link } from 'react-router-dom';

interface Message {
  id: string;
  content: string;
  timestamp: string;
  is_from_contact: boolean;
  contact_id: string;
  message_type: string;
  contact: {
    name: string;
    whatsapp_number: string;
  };
}

interface Contact {
  id: string;
  name: string;
  whatsapp_number: string;
  created_at: string;
}

export default function WhatsAppTest() {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [loading, setLoading] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [whatsappSettings, setWhatsappSettings] = useState<any>(null);

  useEffect(() => {
    if (user) {
      fetchWhatsAppSettings();
      fetchContacts();
      fetchMessages();
      
      // Set up real-time subscription for new messages
      const messagesChannel = supabase
        .channel('messages-changes')
        .on('postgres_changes', 
          { event: 'INSERT', schema: 'public', table: 'messages' }, 
          (payload) => {
            console.log('New message received:', payload.new);
            fetchMessages();
          }
        )
        .subscribe();

      const contactsChannel = supabase
        .channel('contacts-changes')
        .on('postgres_changes', 
          { event: 'INSERT', schema: 'public', table: 'contacts' }, 
          (payload) => {
            console.log('New contact created:', payload.new);
            fetchContacts();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(messagesChannel);
        supabase.removeChannel(contactsChannel);
      };
    }
  }, [user]);

  const fetchWhatsAppSettings = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('whatsapp_settings')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();
      
      if (error) {
        console.error('Error fetching WhatsApp settings:', error);
        return;
      }
      
      setWhatsappSettings(data);
    } catch (error) {
      console.error('Error fetching WhatsApp settings:', error);
    }
  };

  const fetchContacts = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('contacts')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Error fetching contacts:', error);
        return;
      }
      
      setContacts(data || []);
    } catch (error) {
      console.error('Error fetching contacts:', error);
    }
  };

  const fetchMessages = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          contact:contacts(name, whatsapp_number)
        `)
        .eq('user_id', user.id)
        .order('timestamp', { ascending: false })
        .limit(50);
      
      if (error) {
        console.error('Error fetching messages:', error);
        return;
      }
      
      setMessages(data || []);
    } catch (error) {
      console.error('Error fetching messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!selectedContact || !newMessage.trim() || !whatsappSettings) return;
    
    setSendingMessage(true);
    try {
      const { error } = await supabase.functions.invoke('whatsapp-send', {
        body: {
          user_id: user?.id,
          contact_id: selectedContact.id,
          message: newMessage
        }
      });
      
      if (error) throw error;
      
      setNewMessage('');
      toast({
        title: "Mensagem enviada!",
        description: "Sua mensagem foi enviada com sucesso.",
      });
      
      // Refresh messages
      fetchMessages();
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: "Erro ao enviar mensagem",
        description: "Falha ao enviar mensagem. Verifique sua configuração.",
        variant: "destructive",
      });
    } finally {
      setSendingMessage(false);
    }
  };

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getContactMessages = (contactId: string) => {
    return messages.filter(msg => msg.contact_id === contactId);
  };

  const getConnectionStatus = () => {
    if (!whatsappSettings) return 'disconnected';
    return whatsappSettings.is_connected ? 'connected' : 'disconnected';
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-4">
        <div className="mb-6">
          <div className="flex items-center gap-4 mb-4">
            <Link to="/">
              <Button variant="outline" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Voltar ao Dashboard
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Home className="w-5 h-5 text-muted-foreground" />
              <span className="text-muted-foreground">Dashboard</span>
              <span className="text-muted-foreground">/</span>
              <span className="font-medium">WhatsApp Test</span>
            </div>
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2">WhatsApp Business - Teste</h1>
          <p className="text-muted-foreground">
            Monitor e gerencie suas mensagens do WhatsApp Business
          </p>
        </div>

        {/* Status Card */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5" />
              Status da Conexão
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                {getConnectionStatus() === 'connected' ? (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-red-600" />
                )}
                <span className="font-medium">
                  {getConnectionStatus() === 'connected' ? 'Conectado' : 'Desconectado'}
                </span>
              </div>
              <Badge variant={getConnectionStatus() === 'connected' ? 'default' : 'destructive'}>
                {getConnectionStatus() === 'connected' ? 'Ativo' : 'Inativo'}
              </Badge>
            </div>
            {whatsappSettings && (
              <div className="mt-4 text-sm text-muted-foreground">
                <p>Phone Number ID: {whatsappSettings.phone_number_id || 'Não configurado'}</p>
                <p>Webhook URL: {whatsappSettings.webhook_url || 'Não configurado'}</p>
                <p>Última sincronização: {whatsappSettings.last_sync ? formatTimestamp(whatsappSettings.last_sync) : 'Nunca'}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Contacts List */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                Contatos ({contacts.length})
              </CardTitle>
              <CardDescription>
                Contatos que enviaram mensagens
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px]">
                <div className="space-y-2">
                  {contacts.map((contact) => (
                    <div
                      key={contact.id}
                      className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                        selectedContact?.id === contact.id
                          ? 'bg-primary/10 border-primary'
                          : 'hover:bg-muted/50'
                      }`}
                      onClick={() => setSelectedContact(contact)}
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                          <User className="w-4 h-4 text-primary" />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-sm">{contact.name}</p>
                          <p className="text-xs text-muted-foreground">{contact.whatsapp_number}</p>
                        </div>
                      </div>
                      <div className="mt-2 text-xs text-muted-foreground">
                        {getContactMessages(contact.id).length} mensagens
                      </div>
                    </div>
                  ))}
                  {contacts.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p>Nenhum contato encontrado</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Messages */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5" />
                {selectedContact ? `Conversas com ${selectedContact.name}` : 'Todas as Mensagens'}
              </CardTitle>
              <CardDescription>
                {selectedContact ? `WhatsApp: ${selectedContact.whatsapp_number}` : 'Mensagens recebidas no WhatsApp'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span className="ml-2">Carregando mensagens...</span>
                </div>
              ) : (
                <>
                  <ScrollArea className="h-[400px] mb-4">
                    <div className="space-y-4">
                      {(selectedContact ? getContactMessages(selectedContact.id) : messages).map((message) => (
                        <div
                          key={message.id}
                          className={`flex ${message.is_from_contact ? 'justify-start' : 'justify-end'}`}
                        >
                          <div
                            className={`max-w-[80%] p-3 rounded-lg ${
                              message.is_from_contact
                                ? 'bg-muted text-foreground'
                                : 'bg-primary text-primary-foreground'
                            }`}
                          >
                            {!selectedContact && (
                              <div className="text-xs opacity-70 mb-1">
                                {message.contact?.name} ({message.contact?.whatsapp_number})
                              </div>
                            )}
                            <p className="text-sm">{message.content}</p>
                            <div className="flex items-center gap-1 mt-1">
                              <Clock className="w-3 h-3 opacity-70" />
                              <span className="text-xs opacity-70">
                                {formatTimestamp(message.timestamp)}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                      {(selectedContact ? getContactMessages(selectedContact.id) : messages).length === 0 && (
                        <div className="text-center py-8 text-muted-foreground">
                          <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
                          <p>Nenhuma mensagem encontrada</p>
                        </div>
                      )}
                    </div>
                  </ScrollArea>

                  {/* Send Message */}
                  {selectedContact && getConnectionStatus() === 'connected' && (
                    <>
                      <Separator className="mb-4" />
                      <div className="flex gap-2">
                        <Input
                          placeholder="Digite sua mensagem..."
                          value={newMessage}
                          onChange={(e) => setNewMessage(e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && !sendingMessage && sendMessage()}
                          disabled={sendingMessage}
                        />
                        <Button
                          onClick={sendMessage}
                          disabled={sendingMessage || !newMessage.trim()}
                          size="sm"
                        >
                          {sendingMessage ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Send className="w-4 h-4" />
                          )}
                        </Button>
                      </div>
                    </>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Total de Mensagens</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{messages.length}</div>
              <p className="text-xs text-muted-foreground">
                Mensagens recebidas
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Contatos Ativos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{contacts.length}</div>
              <p className="text-xs text-muted-foreground">
                Contatos únicos
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Status da API</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {getConnectionStatus() === 'connected' ? '✓' : '✗'}
              </div>
              <p className="text-xs text-muted-foreground">
                {getConnectionStatus() === 'connected' ? 'Conectado' : 'Desconectado'}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}