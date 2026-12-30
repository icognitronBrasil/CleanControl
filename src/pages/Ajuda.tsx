import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import pkg from '../../package.json';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, BookOpen, LayoutDashboard, Target, Users, FileText, 
  Calendar, Package, DollarSign, BarChart3, Briefcase, 
  Truck, Settings, ChevronRight, BadgeDollarSign, MessageSquare, Wrench
} from 'lucide-react';
import { cn } from '../lib/utils';

interface ManualTopic {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  color: string;
  bgColor: string;
  content: string;
}

const normalizeSearch = (text: string) =>
  (text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

const manualContent: ManualTopic[] = [
  {
    id: 'basico',
    title: 'Navegação Básica e Atalhos',
    subtitle: 'Primeiros passos, menu lateral compacto e produtividade pelo teclado.',
    icon: BookOpen,
    color: 'text-sky-300',
    bgColor: 'bg-sky-500/15',
    content: `
      Ao entrar no **CleanControl**, o menu lateral esquerdo compacto dá acesso imediato a todos os módulos, mantendo a maior área útil possível para as tabelas e agendas.
      • **Menu Lateral:** Clique em qualquer módulo para navegar diretamente. Cada seção possui um ícone identificador.
      • **Barra de Pesquisa Global:** No topo da tela, busque rapidamente por nome, telefone ou **@ (redes sociais)** de clientes e acesse seus registros.
      • **Botão "+ Novo Lead":** No topo do aplicativo, cadastre rapidamente um novo contato interessado já informando o **@ de redes sociais** e seja redirecionado ao CRM.
      • **Atalhos de Teclado nas Listas:** Em campos pesquisáveis (como Cliente, Tipo de Serviço e Descrição do Tipo de Item), pressione **Seta para Baixo (↓)** para abrir a lista completa em **ordem alfabética**, navegue com **↓ / ↑**, confirme com **Enter** e feche com **Esc**. Pressionar **Enter** dentro de campos do orçamento nunca salva o formulário por acidente.
      • **Botões Rápidos e Tela Cheia:** No canto inferior direito há acesso rápido à **Calculadora** e à **Agenda de Hoje**; no topo direito, o botão de foco expande o aplicativo em tela cheia.
    `
  },
  {
    id: 'dashboard',
    title: 'Dashboard',
    subtitle: 'Visão geral imediata dos resultados do dia e do mês.',
    icon: LayoutDashboard,
    color: 'text-sky-400',
    bgColor: 'bg-sky-500/10',
    content: `
      A tela inicial apresenta o resumo executivo da operação para tomada rápida de decisão.
      • **Indicadores Principais:** Acompanhe vendas, serviços agendados, orçamentos pendentes, receitas e despesas em cartões de leitura rápida.
      • **Atalhos de Ação:** Acesse rapidamente a criação de orçamentos, serviços do dia e módulos financeiros sem precisar procurar no menu.
    `
  },
  {
    id: 'crm',
    title: 'CRM e Leads',
    subtitle: 'Acompanhe interessados desde o primeiro contato até virarem clientes.',
    icon: Target,
    color: 'text-pink-400',
    bgColor: 'bg-pink-500/10',
    content: `
      O CRM organiza todas as negociações comerciais antes de o serviço ser fechado.
      • **Cadastro de Leads:** Use **"+ Novo Lead"** (no topo ou no CRM) para registrar nome, telefone, **@ de redes sociais** e interesse. Ao salvar, o sistema direciona automaticamente para o CRM.
      • **Funil por Etapas:** Acompanhe cada negociação avançando as etapas (Contato Inicial, Orçamento Enviado, Fechado, Perdido).
      • **Conversão para Cliente:** Ao converter um Lead em Cliente, os dados — incluindo o **@ de redes sociais** — são importados automaticamente para o cadastro de Clientes.
    `
  },
  {
    id: 'clientes',
    title: 'Clientes',
    subtitle: 'Base completa de contatos, endereços, redes sociais e histórico.',
    icon: Users,
    color: 'text-amber-400',
    bgColor: 'bg-amber-500/10',
    content: `
      Centralize todos os dados dos clientes atendidos pela sua empresa.
      • **Botão "+ Novo Cliente":** Cadastre nome, telefone, **@ de redes sociais**, CEP (usado para cálculo automático de deslocamento), endereço completo e observações de acesso.
      • **Busca Inteligente:** Pesquise por nome, telefone ou **@**. A lista também alimenta em **ordem alfabética** a seleção de clientes nos orçamentos.
      • **Histórico e Ações Rápidas:** Visualize todos os serviços e orçamentos anteriores do cliente, inicie um novo orçamento diretamente para ele, edite dados cadastrais ou arquive/exclua registros.
    `
  },
  {
    id: 'tabela_precos',
    title: 'Tabela de Preços',
    subtitle: 'Cadastre Tipos de Serviço, Itens (Unitário ou m²) e Preços de Tapetes.',
    icon: BadgeDollarSign,
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/10',
    content: `
      Acessível em **Configurações → Tabela de Preços**, este módulo padroniza os preços e alimenta automaticamente a criação de orçamentos. Os itens cadastrados são exibidos em **formato de lista (tabela)** em **ordem alfabética**.
      • **Seção 1 — Cadastro de Tipos de Serviço e Itens:** Cadastre serviços feitos no local (estofados, colchões, carpetes, poltronas, cadeiras, etc.). **Tapetes não entram nesta seção**, pois possuem cadastro próprio logo abaixo.
      • **Campo "Tipo de Serviço *" Digitável:** Digite um novo tipo (ex.: **Lavagem**, **Impermeabilização**, **Higienização**, **Limpeza**) ou pressione **Seta para Baixo (↓)** para escolher um tipo já existente. Novos tipos são gravados automaticamente para uso futuro, e qualquer tipo pode ser removido pelo botão de lixeira na lista suspensa.
      • **Descrição do Tipo de Item e Forma de Valor:** Informe o nome do item (ex.: Sofá 3 Lugares, Carpete, Colchão), selecione **Forma de Valor** (**Valor Unitário** ou **Metro Quadrado (m²)**) e informe o **Valor Unitário** ou **Valor / m²**.
      • **Seção 2 — Preços de Tapetes por Metro Quadrado (m²):** Cadastre cada tipo de tecido de tapete (ex.: Pelo Curto, Pelo Alto / Felpudo, Sisal, Couro) com seu respectivo **Valor / m²**, também exibido em lista ordenada alfabeticamente com edição e exclusão rápidas.
    `
  },
  {
    id: 'orcamentos',
    title: 'Orçamentos',
    subtitle: 'Monte orçamentos rápidos pela Tabela de Preços, aplique descontos e aprove para a Agenda.',
    icon: FileText,
    color: 'text-violet-400',
    bgColor: 'bg-violet-500/10',
    content: `
      Crie, envie em PDF/WhatsApp e converta orçamentos em agendamentos com total integração à Tabela de Preços.
      • **Janela Ampliada e Foco Automático:** Ao clicar em **"+ Novo Orçamento"** (ou **"Orçamento de Tapetes"**), a janela ampla exibe todos os campos iniciais, totais e botões sem rolagem; o cursor já inicia no campo **Cliente** (digite ou pressione **↓** para listar em ordem alfabética).
      • **Seleção em Cascata pela Tabela de Preços:** Os campos **Tipo de Serviço *** e **Descrição do Tipo de Item *** iniciam vazios por padrão. Comece a digitar ou pressione **↓** para escolher nas listas em **ordem alfabética**. Ao selecionar o item, **Forma de Valor** e **Valor Unitário / Valor / m²** são preenchidos automaticamente.
      • **Cadastro Automático de Novos Tipos/Itens:** Se você digitar um **Tipo de Serviço**, **Descrição do Tipo de Item** ou **Tecido de Tapete** que ainda não existe, ao clicar em **Salvar Novo Orçamento** o sistema pergunta se deseja cadastrá-lo automaticamente na **Tabela de Preços** salvando todos os campos compatíveis (Tipo de Serviço, Descrição do Item, Forma de Valor e Valor).
      • **Metragem Total (m²) e Quantidade:** Quando **Forma de Valor** for **Metro Quadrado (m²)**, informe **Larg.(m)** e **Comp.(m)** — o sistema exibe automaticamente o campo **Metragem Total** (` + 'Largura × Comprimento em m²' + `) e calcula o **Valor Final**. Para **Valor Unitário**, informe a **Qtd**.
      • **Desconto (%), Deslocamento e Taxa de Estacionamento:** Ao selecionar um cliente cuja distância entre o seu CEP e o **CEP Base da Empresa** (em Configurações) ultrapasse o **Raio Grátis (km)**, aparece imediatamente acima do campo **Deslocamento** (sem alterar o layout) somente a distância e o valor sugerido — calculado por **(distância − Raio Grátis) × Valor por KM (Deslocamento)** (ou pela **Taxa de Deslocamento** fixa caso o Valor por KM esteja zerado). O campo **Deslocamento** não é preenchido automaticamente, ficando a seu critério digitar ou clicar na sugestão para aplicar. Ao lado de **Deslocamento**, o card **Taxa de Estacionamento** exibe o valor fixo configurado em **Regras de Negócio & Taxas** (não editável) com uma **caixinha de seleção** para somá-lo ao pedido quando necessário. O campo **Desconto (%)** permite aplicar de ` + '0% a 100%' + ` **somente sobre o valor dos itens** (os valores de **Deslocamento** e **Taxa de Estacionamento**, quando existirem, permanecem intactos), exibindo o valor abatido em reais e o **Total do Pedido** ao vivo.
      • **Múltiplos Itens ("+ Add Item") e Coluna "Valor do Item":** Cada novo item entra no topo da lista com foco automático no primeiro campo. Na tabela da tela **Orçamentos**, as colunas **Serviço**, **Descrição do Tipo de Item** e **Valor do Item** exibem **todos os itens um abaixo do outro**, alinhados linha a linha — mostrando o valor individual de cada item e, quando houver desconto aplicado no orçamento, o valor já descontado acompanhado do selo **Já com desconto** ao lado. O campo de busca filtra por cliente, telefone, tipo de serviço e item.
      • **Sequência de Botões e Fluxo de Status na Lista:** Cada orçamento exibe os botões organizados em uma barra na **parte inferior do orçamento** na ordem **Editar → Enviar Orçamento → Aprovar → Agendar → Finalizar → Recibo** e **permanece visível na lista** mudando automaticamente o status na coluna **Status**: inicia em **Orçamento Por Enviar**, muda para **Orçamento enviado** ao enviar/compartilhar o orçamento, passa para **Já Aprovado** ao aprovar (desabilitando automaticamente o **contador de validade** e liberando o orçamento para agendamento — tanto no botão **Agendar** quanto na **Agenda**), muda para **Agendado** (com **data e horário** ao lado) e muda para **Finalizado** (com **data sem horário** ao lado) ao concluir. Caso o orçamento seja de **Tapete** ou possua algum tapete, aparece logo abaixo do status principal o **status atual do tapete** sincronizado em tempo real com o **Kanban Tapetes** (**Aguardando Aprovação**, **Fila de Coleta**, **Já coletado**, **Em Lavagem**, **Pronto / Seco**, **Entrega Agend.**, **Retorno** ou **Entregue**). Ao editar um orçamento já salvo, o status volta para **Orçamento Por Enviar** com o selo menor **Editado** abaixo e o **contador de validade é reativado com o prazo máximo**, indicando a necessidade de reenvio e nova aprovação; ao criar ou enviar o recibo, aparece o indicador **Recibo Enviado/Criado**.
      • **Enviar Orçamento (Pré-visualização e Compartilhamento Multi-Canal):** Clique em **Enviar Orçamento** em qualquer orçamento para abrir a pré-visualização oficial no formato padrão do sistema — detalhada item por item (exibindo tipo de tecido somente para **Tapetes**) com todos os dados da empresa, cliente, validade, desconto (%), deslocamento e estacionamento — com opções para **Imprimir**, **Baixar PDF** e **Compartilhar** via **WhatsApp (PDF ou texto)**, **E-mail**, **Instagram / Direct**, **Facebook / Messenger**, **Copiar Texto Completo** ou outros aplicativos do sistema.
      • **Finalizar com Confirmação de Itens Executados e Recibo PDF:** Ao clicar em **Finalizar**, o sistema exibe todos os itens do orçamento marcados para confirmação. Se algum item não tiver sido feito, você pode desmarcá-lo — nesse caso, o valor final é recalculado automaticamente apenas pelos itens executados e o campo **Observações** torna-se **obrigatório** para registrar o motivo da não execução (além da forma de pagamento). Se todos os itens forem feitos, o campo **Observações** não precisa ser preenchido. O **Recibo** em tela e em PDF reflete fielmente apenas os serviços realmente executados, exibindo a **porcentagem de desconto** quando aplicada (ex.: **Desconto Aplicado (10%)**), discriminando **Deslocamento** e **Taxa de Estacionamento** quando cobrados e registrando eventuais **Observações da Execução**.
      • **Orçamento Misto Desmembrado Automaticamente:** Ao salvar um orçamento com itens **no local** e tapetes para **coleta (Lavanderia)**, o sistema cria **2 orçamentos vinculados** — **No Local** e **Lavanderia** — cada um com seu próprio status, total e cobrança. O desconto é dividido proporcionalmente e o deslocamento fica só no card **No Local**. Uma etiqueta **Pedido #nº • No Local / Lavanderia** mostra o vínculo.
      • **Envio Unificado e Aprovação Vinculada:** Em orçamentos vinculados, **Enviar Orçamento** pergunta se deseja enviar o **Orçamento Completo (Unificado)** — um único PDF/WhatsApp com todos os itens, desconto e total — ou **Apenas Esta Parte**. Ao **Aprovar** uma parte, a parte vinculada também é aprovada.
      • **Cobrança Independente:** Você pode receber o serviço no local no dia da execução e os tapetes só na entrega (ou marcar na finalização que o cliente já pagou os tapetes). Cada card tem seu próprio **Recibo**.
    `
  },
  {
    id: 'agenda',
    title: 'Agenda',
    subtitle: 'Controle diário, semanal e mensal, conflitos de horário, WhatsApp e Fluxo de Tapetes.',
    icon: Calendar,
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/10',
    content: `
      O coração da operação diária! Visualize e gerencie todos os serviços marcados nas visões **Dia**, **Semana** e **Mês**.
      • **Agendamento em Horário Livre e Fila de Coletas:** Clique em qualquer faixa **Horário Livre** para agendar orçamentos aprovados, retrabalhos, coletas ou entregas de tapetes, definindo horário e técnico responsável. Orçamentos de **Lavagem de Tapete** com status **Já Aprovado** não aparecem na aba **Orçamentos** do modal **Agendar Serviço** — eles são direcionados automaticamente para a aba **Coletas** e para **Agenda Flow → Fila de Coletas (Agendar Lote de Coletas)** exibindo cada tapete incluso.
      • **Detecção e Limpeza Automática de Conflito de Horário:** Se o mesmo técnico tiver dois serviços com horários sobrepostos, ambos os cards exibem o alerta **Conflito de Horário!**. Assim que um dos agendamentos for **Reagendado** para um horário livre, trocar de técnico ou for cancelado/concluído, o aviso **desaparece automaticamente** de todos os cards envolvidos.
      • **Regra Exclusiva do Fluxo de Tapetes:** Somente itens do tipo **Tapete** entram no **Fluxo de Tapetes** (coleta, lavanderia e entrega). **Carpetes**, estofados, colchões e demais itens são sempre executados no local, exibindo o botão **Finalizar** (nunca **Coletado**).
      • **Fluxo de Tapetes Sincronizado no Card:** Cards que possuem tapetes (inclusive tapetes vinculados de orçamento misto com coleta em outro dia/horário) exibem as **7 etapas** do Kanban com destaque dinâmico da etapa atual, atualizadas em tempo real conforme os cartões avançam no módulo **Tapetes**.
      • **WhatsApp para Cliente ou Técnico:** Ao clicar no botão **Chat / WhatsApp** do card, escolha se deseja enviar a mensagem para o **Cliente** ou para o **Técnico**, usando templates prontos com dados completos do serviço, endereço, link do Google Maps, pagamento e observações (inclusive com nome do item em casos de **Retrabalho**).
      • **Finalizar, Reagendar, Pedido, Retrabalho e Recibo:** Conclua serviços lançando automaticamente a receita no **Financeiro**, reagende data/hora, edite o pedido, registre retrabalhos ou emita o **Recibo** em PDF. No topo da Agenda, acompanhe os atalhos **Fila de Coletas**, **Fila de Entrega** e **Na Lavanderia**.
      • **Rota de Coletas com Etiquetas:** Cada coleta agendada exibe o **código único de cada tapete** (ex.: **AC-042-1**) e o botão **Etiquetas PDF** para imprimir ou enviar ao técnico. Ao dar baixa, informe o motivo dos tapetes **não coletados** — a rota continua visível na Agenda.
    `
  },
  {
    id: 'tapetes',
    title: 'Tapetes (Kanban)',
    subtitle: 'Fluxo exclusivo de coleta, lavanderia e entrega de tapetes em 7 colunas.',
    icon: Package,
    color: 'text-pink-400',
    bgColor: 'bg-pink-500/10',
    content: `
      Módulo dedicado exclusivamente à lavanderia de **Tapetes** (carpetes e estofados não entram neste fluxo).
      • **7 Etapas do Kanban e Ocultação Automática em Entregue (24h / 7 dias):** Arraste e solte cada tapete entre as colunas: **Fila de Coleta**, **Já coletado**, **Em Lavagem**, **Pronto / Seco**, **Entrega Agend.**, **Retorno** e **Entregue**. Ao entrar na coluna **Entregue**, inicia automaticamente um **contador regressivo de 24 horas** (Oculta em HH:MM:SS); após 24h, o tapete é ocultado da coluna para manter o quadro limpo. Utilize o botão **Mostrar Ocultos (7d)** para visualizar temporariamente os tapetes ocultos movidos para **Entregue** nos **últimos 7 dias**.
      • **Sincronização em Tempo Real:** Qualquer movimentação no Kanban atualiza automaticamente o status exibido no **Fluxo de Tapetes** do card correspondente na **Agenda**. Se um tapete em **Entrega Agend.** for movido para qualquer outra coluna (ex.: **Em Lavagem** ou **Retorno**), **somente aquele tapete** sai automaticamente da **Rota de Entregas** na Agenda — mantendo intactos outros tapetes do mesmo cliente na rota e removendo a rota apenas quando ficar vazia.
      • **Baixa Coletas e Baixa Entregas:** Utilize os botões no topo para dar baixa em lote nas rotas do dia, confirmando o que foi coletado/entregue ou registrando motivo de retorno caso o cliente não esteja no local.
      • **Código Único e Busca:** Cada tapete recolhido tem um código único que o acompanha da coleta à entrega; a **busca** do Kanban encontra por cliente, descrição ou **código**.
    `
  },
  {
    id: 'financeiro',
    title: 'Financeiro',
    subtitle: 'Entradas automáticas, despesas, formas de pagamento e saldo mensal.',
    icon: DollarSign,
    color: 'text-green-400',
    bgColor: 'bg-green-500/10',
    content: `
      Controle completo do fluxo de caixa da sua empresa.
      • **Receitas (Entradas):** Ao finalizar serviços na Agenda ou concluir entregas, as receitas entram automaticamente com a forma de pagamento (PIX, Dinheiro, Débito, Crédito à vista ou parcelado). Você também pode lançar entradas manuais em **"+ Nova Receita"**.
      • **Despesas (Saídas):** Clique em **"+ Nova Despesa"** para registrar produtos químicos, combustível, manutenção, salários e contas fixas.
      • **Resumo de Saldos:** Acompanhe no topo o total recebido, o total gasto e o resultado líquido do período.
      • **Aba A Receber (Fiado):** Serviços finalizados como **Devendo/em aberto** ficam na aba **A Receber**, com o total em aberto e botões **PIX**, **Dinheiro**, **Crédito** e **Débito** para registrar o recebimento — o valor entra na receita do mês em que foi pago.
      • **Pagamento Antecipado de Tapetes:** Tapetes pagos antecipadamente entram na receita no dia do pagamento.
    `
  },
  {
    id: 'relatorios',
    title: 'Relatórios',
    subtitle: 'Gráficos comparativos de faturamento, serviços e despesas por período.',
    icon: BarChart3,
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/10',
    content: `
      Analise o desempenho financeiro e operacional da empresa com visualizações claras.
      • **Filtro por Período:** Selecione o mês e o ano desejados para consultar o histórico.
      • **Gráficos e Comparativos:** Veja a distribuição de receitas por tipo de serviço, evolução mensal e proporção de despesas para identificar oportunidades de economia e crescimento.
    `
  },
  {
    id: 'equipe',
    title: 'Equipe',
    subtitle: 'Cadastro de técnicos, vendedores, administradores e comissões.',
    icon: Briefcase,
    color: 'text-teal-400',
    bgColor: 'bg-teal-500/10',
    content: `
      Gerencie todos os colaboradores que atuam nos atendimentos e vendas.
      • **Botão "+ Novo Membro":** Cadastre nome, telefone (usado para envio de ordens de serviço via WhatsApp na Agenda), função (**Técnico**, **Vendas** ou **Admin**) e percentual de comissão.
      • **Ativos e Inativos:** Apenas técnicos marcados como **Ativo** aparecem para seleção na Agenda. Você pode desativar membros sem perder o histórico de serviços já realizados.
    `
  },
  {
    id: 'frota',
    title: 'Frota',
    subtitle: 'Controle de veículos, quilometragem, documentação e manutenções.',
    icon: Truck,
    color: 'text-sky-400',
    bgColor: 'bg-sky-500/10',
    content: `
      Mantenha o controle dos veículos utilizados nas visitas e rotas de coleta/entrega.
      • **Botão "+ Novo Veículo":** Registre modelo, placa, ano e dados básicos da frota.
      • **Manutenções e Custos:** Anote trocas de óleo, revisões, pneus, IPVA e reparos para acompanhar o custo real de cada veículo.
    `
  },
  {
    id: 'equipamentos',
    title: 'Equipamentos',
    subtitle: 'Gestão de extratoras, aspiradores, politrizes e histórico de reparos.',
    icon: Wrench,
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/10',
    content: `
      Acompanhe a vida útil e a manutenção das máquinas da empresa.
      • **Botão "+ Novo Equipamento":** Cadastre marca, modelo, número de série e data de aquisição das extratoras, aspiradores e acessórios.
      • **Registro de Manutenções:** Mantenha o histórico de revisões preventivas e consertos para evitar paradas inesperadas na agenda.
    `
  },
  {
    id: 'estoque',
    title: 'Estoque',
    subtitle: 'Controle de químicos, insumos, baixas de uso e alertas de reposição.',
    icon: Package,
    color: 'text-orange-400',
    bgColor: 'bg-orange-500/10',
    content: `
      Evite falta de produtos no meio dos atendimentos acompanhando seu estoque em tempo real.
      • **Botão "+ Novo Produto":** Cadastre shampoos, flotadores, impermeabilizantes, neutralizantes e insumos com quantidade inicial e estoque mínimo.
      • **Baixa e Reposição:** Registre o consumo diário e novas compras; o sistema atualiza o saldo e sinaliza automaticamente quando um item precisa ser reposto.
    `
  },
  {
    id: 'fornecedores',
    title: 'Fornecedores',
    subtitle: 'Agenda de fornecedores de produtos químicos e assistência técnica.',
    icon: Users,
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/10',
    content: `
      Guarde os contatos de quem fornece insumos ou presta manutenção aos seus equipamentos.
      • **Botão "+ Novo Fornecedor":** Salve razão social, telefone/WhatsApp, endereço, categoria e observações comerciais para agilizar cotações e reposições de estoque.
    `
  },
  {
    id: 'whatsapp_templates',
    title: 'Templates do WhatsApp',
    subtitle: 'Mensagens prontas para Clientes e Técnicos com preenchimento automático.',
    icon: MessageSquare,
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/10',
    content: `
      Em **Configurações → Templates do WhatsApp**, personalize mensagens padrão separadas por destinatário (**Cliente** ou **Técnico**).
      • **Filtro por Destinatário:** Visualize **Todos**, apenas modelos de **Cliente** (orçamentos, confirmações, lembretes, pós-venda) ou modelos de **Técnico** (**Ordem de Serviço**, **Lembrete de Atendimento**, **Rota de Coleta / Entrega**).
      • **Tags Inteligentes:** Insira variáveis que o sistema substitui automaticamente na hora do envio, como **{nome_cliente}**, **{telefone_cliente}**, **{endereco_cliente}**, **{link_maps}**, **{data_servico}**, **{hora_servico}**, **{itens_servico}**, **{valor_total}**, **{forma_pagamento}**, **{tecnico_responsavel}**, **{validade_orcamento}**, **{nome_empresa}**, **{observacoes_acesso}** e **{observacoes_servico}**.
      • **Proteção Contra Duplicidade:** O sistema impede cadastrar dois templates com o mesmo nome para o mesmo destinatário e mantém a lista limpa automaticamente.
    `
  },
  {
    id: 'configuracoes',
    title: 'Configurações e Auditoria',
    subtitle: 'Identidade visual, deslocamento, validade de orçamentos e histórico de auditoria.',
    icon: Settings,
    color: 'text-slate-300',
    bgColor: 'bg-slate-500/15',
    content: `
      Ajustes administrativos para personalizar o CleanControl à realidade da sua empresa.
      • **Dados da Empresa e Logo:** Configure nome fantasia, telefone, CNPJ, endereço, cores e **Logo** (utilizada no cabeçalho e nos **Recibos em PDF**).
      • **Regras de Deslocamento, Orçamento e Garantia Técnica:** Defina o **CEP Base**, **Raio Grátis (km)**, **Valor por KM (Deslocamento)** (usado para multiplicar os km excedentes acima do raio grátis), **Taxa de Deslocamento** padrão, **Taxa de Estacionamento** (disponível para seleção opcional no orçamento), prazo de validade dos orçamentos, **Garantia Técnica (dias)** para contestação dos serviços e **Tempo ideal de ventilação (horas)** — estes dois últimos aplicados automaticamente no setor **Garantia Técnica:** dos **Recibos em PDF**.
      • **Tabela de Preços e Templates:** Gerencie as abas **Tabela de Preços** e **Templates do WhatsApp** diretamente na mesma tela de Configurações.
      • **Auditoria:** Registra automaticamente data, hora, operador e detalhes de criações, edições, reagendamentos, cancelamentos e exclusões para total rastreabilidade e segurança.
      • **Auditoria Detalhada:** Além das ações do dia a dia, a Auditoria registra o **Recebimento de Fiado**, as **baixas de coleta/entrega** e as mudanças de configuração (agrupadas para não poluir o histórico). Alterar as datas do filtro volta a listagem para a primeira página.
    `
  }
];

const renderFormattedText = (text: string) => {
  const parts = text.split(/\*\*(.*?)\*\*/g);
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <strong key={idx} className="text-white font-bold">
        {part}
      </strong>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
};

const TOPIC_ROUTES: Record<string, string> = {
  dashboard: '/',
  crm: '/crm',
  clientes: '/clientes',
  tabela_precos: '/configuracoes',
  orcamentos: '/orcamentos',
  agenda: '/agenda',
  tapetes: '/tapetes',
  financeiro: '/financeiro',
  relatorios: '/relatorios',
  equipe: '/equipe',
  frota: '/frota',
  equipamentos: '/equipamentos',
  estoque: '/estoque',
  fornecedores: '/fornecedores',
  whatsapp_templates: '/configuracoes',
  configuracoes: '/configuracoes',
};

export default function Ajuda() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTopic, setSelectedTopic] = useState<ManualTopic>(manualContent[0]);

  const normalizedTerm = normalizeSearch(searchTerm);
  const filteredContent = manualContent.filter(item => {
    if (!normalizedTerm) return true;
    return (
      normalizeSearch(item.title).includes(normalizedTerm) ||
      normalizeSearch(item.subtitle).includes(normalizedTerm) ||
      normalizeSearch(item.content).includes(normalizedTerm)
    );
  });

  useEffect(() => {
    if (
      filteredContent.length > 0 &&
      !filteredContent.some(item => item.id === selectedTopic.id)
    ) {
      setSelectedTopic(filteredContent[0]);
    }
  }, [filteredContent, selectedTopic.id]);

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl md:text-3xl font-bold text-white flex items-center gap-3">
              <BookOpen className="text-sky-400" size={32} />
              Ajuda e Manual
            </h1>
            <span className="text-[11px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">
              Atualizado • v{pkg.version}
            </span>
          </div>
          <p className="text-slate-300 mt-2 text-sm">
            Guia completo e atualizado de todas as telas, regras e atalhos do CleanControl.
          </p>
        </div>
        
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input
            type="text"
            placeholder="Pesquisar no manual (ex: tabela, tapete, conflito)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            data-testid="manual-search-input"
            className="w-full pl-10 pr-4 py-3 bg-slate-800/70 border border-white/20 rounded-xl text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/50 transition-all text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Menu Lateral */}
        <div className="lg:col-span-1 bg-slate-800/40 border border-white/20 rounded-2xl p-3.5 overflow-y-auto max-h-[calc(100vh-230px)] custom-scrollbar">
          <div className="space-y-1">
            {filteredContent.length === 0 ? (
              <p className="text-slate-300 text-sm text-center py-6">Nenhum tópico encontrado.</p>
            ) : (
              filteredContent.map((topic) => {
                const isSelected = selectedTopic.id === topic.id;
                const Icon = topic.icon;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    data-manual-topic={topic.id}
                    onClick={() => setSelectedTopic(topic)}
                    className={cn(
                      "w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left transition-all duration-200 cursor-pointer",
                      isSelected 
                        ? "bg-slate-700/70 border border-white/25 text-white shadow-lg" 
                        : "text-slate-300 hover:text-white hover:bg-slate-800/70 border border-transparent"
                    )}
                  >
                    <div className={cn("p-2 rounded-lg shrink-0", isSelected ? topic.bgColor : "bg-slate-900/60")}>
                      <Icon size={17} className={isSelected ? topic.color : "text-slate-300"} />
                    </div>
                    <span className="font-semibold text-xs sm:text-sm flex-1 leading-snug">{topic.title}</span>
                    {isSelected && <ChevronRight size={15} className="text-sky-300 shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Conteúdo Principal */}
        <div className="lg:col-span-3 bg-slate-800/40 border border-white/20 rounded-2xl p-6 lg:p-8 min-h-[520px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedTopic.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/20 pb-5">
                <div className="flex items-center gap-4">
                  <div className={cn("p-4 rounded-2xl shrink-0", selectedTopic.bgColor)}>
                    <selectedTopic.icon size={32} className={selectedTopic.color} />
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-white">{selectedTopic.title}</h2>
                    <p className="text-slate-300 text-sm mt-1">{selectedTopic.subtitle}</p>
                  </div>
                </div>
                {TOPIC_ROUTES[selectedTopic.id] && (
                  <button
                    type="button"
                    onClick={() => navigate(TOPIC_ROUTES[selectedTopic.id])}
                    className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black uppercase tracking-wider shrink-0 transition-colors cursor-pointer"
                  >
                    Abrir esta tela →
                  </button>
                )}
              </div>

              <div className="prose prose-invert max-w-none space-y-3" data-testid="manual-topic-content">
                {selectedTopic.content.split('\n').map((rawLine, index) => {
                  const line = rawLine.trim();
                  if (!line) return null;
                  
                  if (line.startsWith('•')) {
                    const cleanLine = line.replace(/^•\s*/, '');
                    return (
                      <div key={index} className="flex items-start gap-3 text-slate-200 leading-relaxed bg-slate-900/55 p-4 rounded-xl border border-white/15">
                        <span className="text-sky-400 mt-0.5 shrink-0 font-black">•</span>
                        <p className="m-0 text-sm sm:text-[15px] leading-relaxed">
                          {renderFormattedText(cleanLine)}
                        </p>
                      </div>
                    );
                  }

                  return (
                    <p key={index} className="text-slate-200 text-sm sm:text-base leading-relaxed">
                      {renderFormattedText(line)}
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
