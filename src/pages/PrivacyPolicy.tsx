import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

const PrivacyPolicy = () => {
  return (
    <div className="min-h-screen bg-gradient-background p-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <Link to="/">
            <Button variant="ghost" className="mb-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar
            </Button>
          </Link>
        </div>

        <Card className="shadow-lg">
          <CardContent className="p-8">
            <div className="prose prose-slate max-w-none">
              <h1 className="text-3xl font-bold mb-6 text-foreground">Política de Privacidade</h1>
              
              <p className="text-sm text-muted-foreground mb-8">
                Última atualização: {new Date().toLocaleDateString('pt-BR')}
              </p>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-foreground">1. Introdução</h2>
                <p className="text-muted-foreground mb-4">
                  Esta Política de Privacidade descreve como o Harmoniza CRM ("nós", "nosso" ou "nossa") coleta, usa e protege suas informações pessoais quando você usa nosso serviço de gestão de relacionamento com clientes (CRM) que se integra com a API do WhatsApp Business através da plataforma Meta.
                </p>
                <p className="text-muted-foreground">
                  Ao usar nosso serviço, você concorda com a coleta e uso de informações de acordo com esta política.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-foreground">2. Informações que Coletamos</h2>
                
                <h3 className="text-xl font-medium mb-3 text-foreground">2.1 Informações Fornecidas Diretamente</h3>
                <p className="text-muted-foreground mb-4">
                  Coletamos informações que você nos fornece diretamente, incluindo:
                </p>
                <ul className="list-disc list-inside text-muted-foreground mb-4 space-y-1">
                  <li>Nome da clínica e informações de contato</li>
                  <li>Endereço de e-mail</li>
                  <li>Informações de pagamento e cobrança</li>
                  <li>Informações de perfil do usuário</li>
                </ul>

                <h3 className="text-xl font-medium mb-3 text-foreground">2.2 Informações da Plataforma Meta</h3>
                <p className="text-muted-foreground mb-4">
                  Quando você conecta sua conta do WhatsApp Business ao nosso serviço, recebemos da plataforma Meta as seguintes informações:
                </p>
                <ul className="list-disc list-inside text-muted-foreground mb-4 space-y-1">
                  <li>ID do usuário Meta</li>
                  <li>ID da Conta WhatsApp Business (WABA)</li>
                  <li>ID do número de telefone</li>
                  <li>Nome do perfil comercial</li>
                  <li>Conteúdo de mensagens enviadas e recebidas através da nossa plataforma</li>
                  <li>Metadados das mensagens (horário, status de entrega, etc.)</li>
                </ul>

                <h3 className="text-xl font-medium mb-3 text-foreground">2.3 Informações Coletadas Automaticamente</h3>
                <p className="text-muted-foreground mb-4">
                  Coletamos automaticamente certas informações quando você usa nosso serviço:
                </p>
                <ul className="list-disc list-inside text-muted-foreground mb-4 space-y-1">
                  <li>Endereços IP</li>
                  <li>Informações do navegador e dispositivo</li>
                  <li>Dados de uso da aplicação</li>
                  <li>Cookies e tecnologias similares</li>
                </ul>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-foreground">3. Como Usamos Suas Informações</h2>
                <p className="text-muted-foreground mb-4">
                  Utilizamos suas informações para os seguintes propósitos:
                </p>
                <ul className="list-disc list-inside text-muted-foreground mb-4 space-y-1">
                  <li>Fornecer e manter nosso serviço de CRM</li>
                  <li>Habilitar o envio e recebimento de mensagens através da API do WhatsApp</li>
                  <li>Processar e gerenciar conversas com seus pacientes</li>
                  <li>Fornecer suporte ao cliente</li>
                  <li>Processar pagamentos e cobranças</li>
                  <li>Melhorar nossos serviços e desenvolver novos recursos</li>
                  <li>Cumprir obrigações legais e regulamentares</li>
                </ul>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-foreground">4. Compartilhamento de Dados com Terceiros</h2>
                <p className="text-muted-foreground mb-4">
                  Compartilhamos suas informações com prestadores de serviços essenciais nas seguintes categorias:
                </p>

                <h3 className="text-xl font-medium mb-3 text-foreground">4.1 Meta (Facebook/WhatsApp)</h3>
                <p className="text-muted-foreground mb-4">
                  Compartilhamos dados necessários com a Meta para transmitir mensagens através da API do WhatsApp Business, incluindo conteúdo de mensagens e metadados associados.
                </p>

                <h3 className="text-xl font-medium mb-3 text-foreground">4.2 Provedores de Hospedagem em Nuvem</h3>
                <p className="text-muted-foreground mb-4">
                  Utilizamos serviços de hospedagem em nuvem (como AWS, Vercel) para hospedar nossa aplicação e banco de dados, garantindo a disponibilidade e segurança do serviço.
                </p>

                <h3 className="text-xl font-medium mb-3 text-foreground">4.3 Provedores de Serviços de IA</h3>
                <p className="text-muted-foreground mb-4">
                  Compartilhamos dados de conversas com provedores de IA (como Google Gemini) para processar conversas e fornecer recursos do nosso agente de IA.
                </p>

                <h3 className="text-xl font-medium mb-3 text-foreground">4.4 Processadores de Pagamento</h3>
                <p className="text-muted-foreground mb-4">
                  Compartilhamos informações de pagamento com processadores de pagamento seguros para gerenciar assinaturas e cobranças.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-foreground">5. Segurança dos Dados</h2>
                <p className="text-muted-foreground mb-4">
                  Implementamos medidas de segurança apropriadas para proteger suas informações pessoais, incluindo:
                </p>
                <ul className="list-disc list-inside text-muted-foreground mb-4 space-y-1">
                  <li>Criptografia SSL/TLS para dados em trânsito</li>
                  <li>Controles de acesso restrito aos dados</li>
                  <li>Monitoramento regular de segurança</li>
                  <li>Armazenamento seguro de dados com criptografia</li>
                  <li>Auditorias regulares de segurança</li>
                </ul>
                <p className="text-muted-foreground">
                  Embora nos esforcemos para usar meios comercialmente aceitáveis para proteger suas informações pessoais, não podemos garantir sua segurança absoluta.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-foreground">6. Direitos do Usuário e Exclusão de Dados</h2>
                <p className="text-muted-foreground mb-4">
                  Você tem os seguintes direitos em relação às suas informações pessoais:
                </p>
                <ul className="list-disc list-inside text-muted-foreground mb-4 space-y-1">
                  <li>Direito de acesso às suas informações</li>
                  <li>Direito de retificar informações incorretas</li>
                  <li>Direito de exclusão de dados</li>
                  <li>Direito de portabilidade de dados</li>
                  <li>Direito de revogar consentimento</li>
                </ul>
                <div className="bg-accent/50 border border-accent rounded-lg p-4 mb-4">
                  <h3 className="text-lg font-medium mb-2 text-foreground">Solicitação de Exclusão de Dados</h3>
                  <p className="text-muted-foreground">
                    Para solicitar a exclusão dos seus dados, entre em contato conosco através do e-mail: <strong>privacidade@harmonizacrm.com</strong>
                  </p>
                  <p className="text-muted-foreground mt-2">
                    Processaremos sua solicitação dentro de 30 dias úteis e confirmaremos a exclusão por e-mail.
                  </p>
                </div>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-foreground">7. Informações de Contato</h2>
                <p className="text-muted-foreground mb-4">
                  Se você tiver dúvidas sobre esta Política de Privacidade ou sobre como tratamos suas informações pessoais, entre em contato conosco:
                </p>
                <div className="bg-muted/50 border border-muted rounded-lg p-4">
                  <p className="text-foreground font-medium">Harmoniza CRM</p>
                  <p className="text-muted-foreground">E-mail: privacidade@harmonizacrm.com</p>
                  <p className="text-muted-foreground">E-mail de Suporte: suporte@harmonizacrm.com</p>
                </div>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-foreground">8. Alterações a Esta Política</h2>
                <p className="text-muted-foreground mb-4">
                  Podemos atualizar nossa Política de Privacidade periodicamente. Notificaremos você sobre quaisquer alterações publicando a nova Política de Privacidade nesta página e atualizando a data da "última atualização" no topo do documento.
                </p>
                <p className="text-muted-foreground">
                  Recomendamos que você revise esta Política de Privacidade periodicamente para verificar se há alterações. As alterações a esta Política de Privacidade são efetivas quando publicadas nesta página.
                </p>
              </section>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PrivacyPolicy;