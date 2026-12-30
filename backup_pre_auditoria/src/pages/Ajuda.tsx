import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, BookOpen, LayoutDashboard, Target, Users, FileText, 
  Calendar, Package, DollarSign, BarChart3, Briefcase, 
  Truck, Settings, ChevronRight
} from 'lucide-react';
import { cn } from '../lib/utils';

const manualContent = [
  {
    id: 'basico',
    title: 'Navegação Básica',
    icon: BookOpen,
    color: 'text-slate-300',
    bgColor: 'bg-slate-500/10',
    content: `
      Ao entrar no sistema, você verá um menu lateral esquerdo com todas as opções. Cada opção tem um ícone colorido para ajudar na identificação.
      • Para ir para uma seção, basta clicar no nome dela no menu.
      • **Barra de Pesquisa:** No topo da tela, há uma barra onde você pode digitar o nome ou telefone de um cliente para encontrá-lo rapidamente.
      • **Botões Rápidos:** No canto inferior direito da tela, você sempre terá acesso rápido à **Calculadora** (ícone laranja) e à **Agenda de Hoje** (ícone de calendário azul).
      • **Tela Cheia:** No topo, no canto direito, há um botão de foco para expandir o sistema para a tela inteira.
    `
  },
  {
    id: 'dashboard',
    title: 'Dashboard',
    icon: LayoutDashboard,
    color: 'text-sky-400',
    bgColor: 'bg-sky-500/10',
    content: `
      Esta é a tela inicial do sistema. Ela mostra um resumo rápido de como está o seu negócio.
      • **Gráficos e Números:** Você verá quadros com o total de vendas, orçamentos fechados, etc.
      • **Ações:** Não há botões complexos aqui, é apenas uma tela para você bater o olho e ver os resultados do mês ou do dia.
    `
  },
  {
    id: 'crm',
    title: 'CRM',
    icon: Target,
    color: 'text-pink-400',
    bgColor: 'bg-pink-500/10',
    content: `
      O CRM é onde você acompanha as negociações com os clientes antes deles fecharem o serviço.
      • **Tabela de Negociações:** Você verá clientes separados por etapas (ex: Contato Inicial, Orçamento Enviado, etc).
      • **Botão Novo Contato:** Um botão verde para adicionar uma nova pessoa que entrou em contato.
      • **Mover:** Você pode clicar no contato e alterar a "fase" dele conforme a negociação avança (aprovado ou reprovado).
    `
  },
  {
    id: 'clientes',
    title: 'Clientes',
    icon: Users,
    color: 'text-amber-400',
    bgColor: 'bg-amber-500/10',
    content: `
      Aqui fica a sua lista de contatos, ou seja, todos os clientes que você já cadastrou.
      • **Botão "+ Novo Cliente":** Clique neste botão (com um símbolo de '+') para abrir a janela de cadastro. Preencha nome, telefone, endereço, etc. e clique em "Salvar".
      • **Ícone de Olho (Visualizar):** Ao lado de cada cliente na lista, você pode clicar para ver o histórico de serviços dele.
      • **Ícone de Lápis (Editar):** Para alterar o telefone ou endereço de um cliente cadastrado.
      • **Ícone de Lixeira (Excluir):** Para apagar o cliente (cuidado, essa ação não tem volta).
    `
  },
  {
    id: 'orcamentos',
    title: 'Orçamentos',
    icon: FileText,
    color: 'text-violet-400',
    bgColor: 'bg-violet-500/10',
    content: `
      Nesta tela você cria e gerencia orçamentos de serviços a serem feitos no local (ex: Limpeza de Estofados).
      • **Botão "+ Novo Orçamento":** Abre uma janela para você escolher o cliente, o serviço (ex: Limpeza de Sofá), os valores e a data.
      • Após salvar, o orçamento aparece na lista. Você pode enviá-lo por WhatsApp clicando no botão com ícone do WhatsApp.
      • Quando o cliente aprovar, você clica no botão verde de aprovar e esse serviço vai automaticamente para a sua **Agenda**.
    `
  },
  {
    id: 'agenda',
    title: 'Agenda',
    icon: Calendar,
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/10',
    content: `
      O coração do seu dia a dia! Aqui você vê todos os serviços marcados.
      • **Visualização:** Você verá caixinhas (cards) com os serviços agendados para cada dia.
      • **Botão de Concluir (Símbolo de Check/✓):** Quando o serviço for feito, clique nele. O sistema perguntará a forma de pagamento e enviará o dinheiro diretamente para o Financeiro.
      • **Botão de Cancelar (Símbolo de 'X'):** Se o cliente desmarcar ou ocorrer imprevistos.
      • **Reagendar:** Você pode clicar no serviço e alterar a data e horário.
    `
  },
  {
    id: 'tapetes',
    title: 'Tapetes',
    icon: Package,
    color: 'text-pink-400',
    bgColor: 'bg-pink-500/10',
    content: `
      Módulo exclusivo para quem lava tapetes, pois o processo é diferente (você retira o tapete, lava na empresa e devolve).
      • **Botão "+ Nova Coleta":** Para marcar que você buscou um tapete no cliente.
      • **Etapas:** O sistema tem colunas (quadros). Você arrasta ou move o tapete pelas fases: "A Lavar", "Lavando", "Secando", "Pronto" e "Entregue".
      • Quando você clica e confirma que o tapete foi "Entregue" para o cliente, o valor entra como pago no módulo Financeiro.
    `
  },
  {
    id: 'financeiro',
    title: 'Financeiro',
    icon: DollarSign,
    color: 'text-green-400',
    bgColor: 'bg-green-500/10',
    content: `
      Onde o dinheiro entra e sai.
      • **Entradas (Receitas):** O dinheiro entra automaticamente quando você conclui um serviço na Agenda ou entrega um Tapete. Mas você também pode adicionar entradas manuais clicando no botão verde "+ Nova Receita".
      • **Saídas (Despesas):** Clique no botão vermelho "+ Nova Despesa" para anotar compras de produtos químicos, gasolina, pagamentos de salário, etc.
      • **Saldos:** No topo da tela, o sistema mostra o que entrou (verde), o que saiu (vermelho) e o Lucro que sobrou no mês.
    `
  },
  {
    id: 'relatorios',
    title: 'Relatórios',
    icon: BarChart3,
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/10',
    content: `
      Tela para análises mais profundas sobre como vai a sua empresa.
      • Escolha o mês e o ano.
      • O sistema vai gerar gráficos coloridos (de pizza e de barras) mostrando de onde vem o seu dinheiro e para onde ele está indo. Ideal para ver os resultados gerais e comparar despesas.
    `
  },
  {
    id: 'equipe',
    title: 'Equipe',
    icon: Briefcase,
    color: 'text-teal-400',
    bgColor: 'bg-teal-500/10',
    content: `
      Gerencie os profissionais que trabalham com você.
      • **Botão "+ Novo Membro":** Cadastre seus funcionários, coloque o telefone e a função.
      • Ao cadastrar, você pode colocar as porcentagens de comissão que eles ganham. Assim, na Agenda, ao concluir um serviço com aquele membro, o sistema já sabe a comissão dele.
    `
  },
  {
    id: 'frota',
    title: 'Frota',
    icon: Truck,
    color: 'text-sky-400',
    bgColor: 'bg-sky-500/10',
    content: `
      Controle os carros ou motos da empresa.
      • **Botão "+ Novo Veículo":** Adicione placa, modelo, etc.
      • Você pode registrar trocas de óleo, IPVA e manutenções do dia a dia. Isso ajuda a saber quanto cada carro gasta.
    `
  },
  {
    id: 'equipamentos',
    title: 'Equipamentos',
    icon: Settings,
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/10',
    content: `
      Controle suas máquinas de trabalho (extratoras, aspiradores, enceradeiras).
      • **Botão "+ Novo Equipamento":** Adicione a marca, modelo e quando foi comprado.
      • Você também tem botões para registrar manutenções e reparos que precisou fazer nas máquinas.
    `
  },
  {
    id: 'estoque',
    title: 'Estoque',
    icon: Package,
    color: 'text-orange-400',
    bgColor: 'bg-orange-500/10',
    content: `
      Controle os produtos químicos (shampoos, neutralizantes) e insumos que você tem.
      • **Botão "+ Novo Produto":** Cadastre o nome do produto e a quantidade total que você tem (ex: 5 Litros).
      • **Botão de Dar Baixa/Registrar Uso:** Quando você usar um produto no trabalho, você vem no estoque e diz "Gastei 1 litro". O sistema diminui a quantidade e te avisa quando o produto estiver acabando.
    `
  },
  {
    id: 'fornecedores',
    title: 'Fornecedores',
    icon: Users,
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/10',
    content: `
      Guarde o contato de quem te vende produtos ou de quem conserta suas máquinas.
      • **Botão "+ Novo Fornecedor":** Salve o nome da loja, telefone, endereço e o que eles vendem. Assim, fica fácil achar o número e mandar um WhatsApp quando precisar repor estoque.
    `
  },
  {
    id: 'configuracoes',
    title: 'Configurações e Auditoria',
    icon: Settings,
    color: 'text-slate-300',
    bgColor: 'bg-slate-500/10',
    content: `
      Opções avançadas para o administrador.
      • **Configurações:** Onde você pode alterar o nome da sua empresa, colocar a cor da sua marca e fazer o upload da sua Logo para ela aparecer no sistema.
      • **Auditoria:** Uma tela que serve como o "espião" do sistema. Ela mostra um histórico com tudo o que foi feito no dia. Por exemplo, se alguém excluiu um cliente, a Auditoria vai registrar o dia, a hora e o que foi apagado.
    `
  }
];

export default function Ajuda() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTopic, setSelectedTopic] = useState(manualContent[0]);

  const filteredContent = manualContent.filter(item => 
    item.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    item.content.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white flex items-center gap-3">
            <BookOpen className="text-sky-400" size={32} />
            Ajuda e Manual
          </h1>
          <p className="text-slate-300 mt-2">Aprenda a usar todas as ferramentas do sistema de forma fácil.</p>
        </div>
        
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
          <input
            type="text"
            placeholder="Pesquisar no manual..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500/50 transition-all"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Menu Lateral */}
        <div className="lg:col-span-1 bg-slate-800/30 border border-white/20 rounded-2xl p-4 overflow-y-auto max-h-[calc(100vh-250px)] scrollbar-thin">
          <div className="space-y-1">
            {filteredContent.length === 0 ? (
              <p className="text-slate-300 text-sm text-center py-4">Nenhum tópico encontrado.</p>
            ) : (
              filteredContent.map((topic) => {
                const isSelected = selectedTopic.id === topic.id;
                const Icon = topic.icon;
                return (
                  <button
                    key={topic.id}
                    onClick={() => setSelectedTopic(topic)}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all duration-200",
                      isSelected 
                        ? "bg-slate-700/50 border border-white/20 text-white shadow-lg" 
                        : "text-slate-300 hover:text-white hover:bg-slate-800/50"
                    )}
                  >
                    <div className={cn("p-2 rounded-lg", isSelected ? topic.bgColor : "bg-slate-800")}>
                      <Icon size={18} className={isSelected ? topic.color : "text-slate-300"} />
                    </div>
                    <span className="font-semibold text-sm flex-1">{topic.title}</span>
                    {isSelected && <ChevronRight size={16} className="text-slate-300" />}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Conteúdo Principal */}
        <div className="lg:col-span-3 bg-slate-800/30 border border-white/20 rounded-2xl p-6 lg:p-8 min-h-[500px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedTopic.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div className="flex items-center gap-4 border-b border-white/20 pb-6">
                <div className={cn("p-4 rounded-2xl", selectedTopic.bgColor)}>
                  <selectedTopic.icon size={32} className={selectedTopic.color} />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white">{selectedTopic.title}</h2>
                  <p className="text-slate-300 text-sm mt-1">Siga as instruções abaixo para entender como funciona.</p>
                </div>
              </div>

              <div className="prose prose-invert max-w-none">
                {selectedTopic.content.split('\n').map((paragraph, index) => {
                  if (!paragraph.trim()) return null;
                  
                  if (paragraph.trim().startsWith('•')) {
                    // Highlight bold text between **
                    const parts = paragraph.split(/\\*\\*(.*?)\\*\\*/g);
                    return (
                      <div key={index} className="flex items-start gap-3 mt-4 text-slate-300 leading-relaxed bg-slate-800/40 p-4 rounded-xl border border-white/20">
                        <span className="text-sky-400 mt-1 shrink-0">•</span>
                        <p className="m-0">
                          {parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="text-white font-bold">{part}</strong> : part.replace('• ', ''))}
                        </p>
                      </div>
                    );
                  }
                  return (
                    <p key={index} className="text-slate-300 text-base leading-relaxed mt-4">
                      {paragraph.trim()}
                    </p>
                  );
                })}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
