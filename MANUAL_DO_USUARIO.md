# Manual do Usuário - CLEANCONTROL (v1.2.76)

Bem-vindo ao **CleanControl**! Este manual reúne todas as telas, regras de negócio, fluxos de trabalho e atalhos atualizados do sistema de forma clara e direta.

---

## ÍNDICE
1. [Navegação Básica e Atalhos](#1-navegação-básica-e-atalhos)
2. [Dashboard](#2-dashboard)
3. [CRM e Leads](#3-crm-e-leads)
4. [Clientes](#4-clientes)
5. [Tabela de Preços](#5-tabela-de-preços)
6. [Orçamentos](#6-orçamentos)
7. [Agenda](#7-agenda)
8. [Tapetes (Kanban)](#8-tapetes-kanban)
9. [Financeiro](#9-financeiro)
10. [Relatórios](#10-relatórios)
11. [Equipe](#11-equipe)
12. [Frota](#12-frota)
13. [Equipamentos](#13-equipamentos)
14. [Estoque](#14-estoque)
15. [Fornecedores](#15-fornecedores)
16. [Templates do WhatsApp](#16-templates-do-whatsapp)
17. [Configurações e Auditoria](#17-configurações-e-auditoria)

---

## 1. Navegação Básica e Atalhos

Ao entrar no **CleanControl**, o menu lateral esquerdo compacto dá acesso rápido a todos os módulos, mantendo máxima área útil para tabelas e agendas.

- **Menu Lateral:** Clique em qualquer módulo para navegar diretamente.
- **Barra de Pesquisa Global:** No topo da tela, pesquise clientes por nome, telefone ou **@ (redes sociais)**.
- **Botão "+ Novo Lead":** No topo do aplicativo, cadastre rapidamente um novo interessado (incluindo o **@ de redes sociais**) e seja direcionado automaticamente ao CRM.
- **Atalhos de Teclado nas Listas:** Em campos pesquisáveis (Cliente, Tipo de Serviço, Descrição do Tipo de Item), pressione **Seta para Baixo (`↓`)** para abrir a lista completa em **ordem alfabética**, navegue com **`↓` / `↑`**, confirme com **`Enter`** e feche com **`Esc`**. Pressionar `Enter` em campos de texto do orçamento não envia o formulário por acidente.
- **Botões Rápidos e Tela Cheia:** No canto inferior direito há acesso rápido à **Calculadora** e à **Agenda de Hoje**; no topo direito, o botão de foco expande o sistema em tela cheia.

---

## 2. Dashboard

Tela inicial com o resumo executivo da operação do dia e do mês.

- **Indicadores Principais:** Acompanhe vendas, serviços agendados, orçamentos pendentes, receitas e despesas em cartões de leitura imediata.
- **Atalhos de Ação:** Crie novos orçamentos e acesse os principais módulos diretamente pelo painel.

---

## 3. CRM e Leads

Acompanhe negociações comerciais desde o primeiro contato até o fechamento.

- **Cadastro de Leads:** Use **"+ Novo Lead"** (no topo ou no CRM) para registrar nome, telefone, **@ de redes sociais** e interesse. Ao salvar, o sistema redireciona automaticamente para o CRM.
- **Funil por Etapas:** Mova contatos entre etapas conforme a negociação avança.
- **Conversão para Cliente:** Ao converter um Lead em Cliente, todos os dados — incluindo o **@ de redes sociais** — são importados automaticamente.

---

## 4. Clientes

Base completa de contatos, endereços e histórico de atendimentos.

- **Botão "+ Novo Cliente":** Cadastre nome, telefone, **@ de redes sociais**, CEP (utilizado no cálculo automático de deslocamento), endereço e observações de acesso.
- **Busca Inteligente:** Pesquise por nome, telefone ou **@**. Os clientes ativos também aparecem em **ordem alfabética** nos orçamentos.
- **Histórico e Ações:** Consulte atendimentos anteriores, abra um novo orçamento para o cliente, edite dados ou arquive/exclua registros.

---

## 5. Tabela de Preços

Acessível em **Configurações → Tabela de Preços**, padroniza os preços e alimenta automaticamente os orçamentos. Todos os registros são exibidos em **formato de lista (tabela)** em **ordem alfabética**.

- **Seção 1 — Cadastro de Tipos de Serviço e Itens:** Para serviços executados no local (estofados, colchões, carpetes, poltronas, cadeiras, etc.). **Tapetes não entram nesta seção**, pois possuem cadastro próprio na seção abaixo.
- **Campo "Tipo de Serviço *" Digitável:** Digite um novo tipo (ex.: `Lavagem`, `Impermeabilização`, `Higienização`, `Limpeza`) ou pressione **`↓`** para selecionar um existente. Novos tipos são gravados automaticamente, e qualquer tipo pode ser excluído diretamente pela lixeira da lista.
- **Descrição do Tipo de Item e Forma de Valor:** Informe o nome do item, escolha a **Forma de Valor** (**Valor Unitário** ou **Metro Quadrado (m²)**) e defina o **Valor Unitário** ou **Valor / m²**.
- **Seção 2 — Preços de Tapetes por Metro Quadrado (m²):** Cadastre cada tipo de tecido de tapete (ex.: Pelo Curto, Pelo Alto / Felpudo, Sisal, Couro) com seu respectivo **Valor / m²**, exibido em lista ordenada alfabeticamente.

---

## 6. Orçamentos

Crie, edite, emita recibos em PDF e converta orçamentos em agendamentos com integração total à Tabela de Preços.

- **Janela Ampliada e Foco Automático:** Ao abrir **"+ Novo Orçamento"** (ou **"Orçamento de Tapetes"**), todos os campos iniciais, totais e botões aparecem sem rolagem; o cursor já inicia no campo **Cliente** (digite ou pressione `↓` para listar em ordem alfabética).
- **Seleção em Cascata pela Tabela de Preços:** Os campos **Tipo de Serviço \*** e **Descrição do Tipo de Item \*** iniciam vazios por padrão. Digite ou pressione `↓` para escolher em **ordem alfabética**. Ao selecionar um item cadastrado, **Forma de Valor** e **Valor Unitário / Valor / m²** são preenchidos automaticamente.
- **Cadastro Automático na Tabela de Preços:** Ao digitar um **Tipo de Serviço**, **Descrição do Tipo de Item** ou **Tecido de Tapete** que ainda não existe, ao clicar em **Salvar Novo Orçamento** o sistema pergunta se deseja cadastrá-lo automaticamente na **Tabela de Preços**, gravando todos os campos compatíveis (Tipo de Serviço, Descrição do Item, Forma de Valor e Valor).
- **Metragem Total (m²) e Quantidade:** Quando **Forma de Valor** for **Metro Quadrado (m²)**, o sistema exibe o campo **Metragem Total** (`Larg.(m) × Comp.(m)` em `m²`) e recalcula o **Valor Final** ao vivo. Em **Valor Unitário**, utiliza o campo **Qtd**.
- **Desconto (%), Deslocamento e Taxa de Estacionamento:** Ao selecionar um cliente cuja distância entre o seu CEP e o **CEP Base da Empresa** (em Configurações) ultrapasse o **Raio Grátis (km)**, aparece imediatamente acima do campo **Deslocamento** (sem alterar o layout) somente a distância e o valor sugerido — calculado por **`(distância − Raio Grátis) × Valor por KM (Deslocamento)`** (ou pela **Taxa de Deslocamento** fixa caso o Valor por KM esteja zerado). O campo **Deslocamento** não é preenchido automaticamente, ficando a seu critério digitar ou clicar na sugestão para aplicar. Ao lado de **Deslocamento**, o card **Taxa de Estacionamento** exibe o valor configurado em **Regras de Negócio & Taxas** (não editável) com uma **caixinha de seleção** para adicioná-lo ao pedido quando necessário. O campo **Desconto (%)** permite aplicar de `0%` a `100%` **somente sobre o valor dos itens** (os valores de **Deslocamento** e **Taxa de Estacionamento**, quando existirem, permanecem intactos), exibindo o valor abatido em reais e o **Total do Pedido** em tempo real.
- **Múltiplos Itens e Coluna "Valor do Item" na Tabela de Orçamentos:** Cada novo item de **"+ Add Item"** é inserido no topo com foco automático. Na tabela da tela **Orçamentos**, as colunas **Serviço**, **Descrição do Tipo de Item** e **Valor do Item** listam **todos os itens um abaixo do outro**, alinhados linha a linha — exibindo o valor individual de cada item e, quando houver desconto no orçamento, o valor já abatido seguido de **Já com desconto** ao lado; a busca filtra por cliente, telefone, serviço e item.
- **Sequência de Botões e Fluxo de Status na Lista:** Cada orçamento apresenta os botões organizados em uma barra na **parte inferior do orçamento** na ordem **Editar → Enviar Orçamento → Aprovar → Agendar → Finalizar → Recibo** e **permanece visível na lista**, atualizando automaticamente a coluna **Status**: **Orçamento Por Enviar** (inicial) → **Orçamento enviado** (após enviar/compartilhar) → **Já Aprovado** (após aprovar; o **contador de validade é desabilitado** e **somente orçamentos com status Já Aprovado ficam disponíveis para agendamento**, tanto pelo botão **Agendar** quanto diretamente pela **Agenda**) → **Agendado** com **data e horário** ao lado → **Finalizado** com **data sem horário** ao lado. Caso o orçamento seja de **Tapete** ou inclua algum tapete, aparece logo abaixo do status principal o **status atual do tapete** sincronizado ao vivo com o **Kanban Tapetes** (**Aguardando Aprovação**, **Fila de Coleta**, **Já coletado**, **Em Lavagem**, **Pronto / Seco**, **Entrega Agend.**, **Retorno** ou **Entregue**). Ao editar um orçamento já salvo, o status volta para **Orçamento Por Enviar** com o selo menor **Editado** abaixo e o **contador de validade é reativado começando pela validade máxima**, exigindo novo envio e aprovação; ao clicar e enviar/criar o recibo, aparece o indicador **Recibo Enviado/Criado**.
- **Enviar Orçamento (Pré-visualização e Compartilhamento Multi-Canal):** Clique em **Enviar Orçamento** para abrir a pré-visualização oficial da proposta no padrão do sistema (detalhada por item — exibindo tipo de tecido somente para **Tapetes** — com todos os dados do orçamento, empresa, cliente, validade, desconto em `%`, deslocamento e taxa de estacionamento), permitindo **Imprimir**, **Baixar PDF** e **Compartilhar** via **WhatsApp (PDF ou texto)**, **E-mail**, **Instagram / Direct**, **Facebook / Messenger**, **Copiar Texto Completo** ou outros aplicativos do sistema.
- **Finalizar com Confirmação de Itens Executados e Recibo PDF:** Ao clicar em **Finalizar**, todos os itens do orçamento aparecem marcados para confirmação. Caso algum item não tenha sido executado, desmarque-o: o valor final é recalculado automaticamente sobre os itens realmente feitos e o campo **Observações** passa a ser **obrigatório** para justificar o motivo da não execução (junto à forma de pagamento). Quando todos os itens permanecem marcados como feitos, **Observações** é opcional. O **Recibo** (em tela e PDF) reflete fielmente apenas os itens efetivamente executados e o valor real pago, exibindo a **porcentagem de desconto** (ex.: `Desconto Aplicado (10%)`), **Deslocamento** e **Taxa de Estacionamento** quando cobrados, além do bloco **Observações da Execução** em caso de execução parcial.

---

## 7. Agenda

Gerencie os serviços agendados nas visões **Dia**, **Semana** e **Mês**.

- **Horário Livre e Fila de Coletas:** Clique em qualquer faixa **Horário Livre** para agendar orçamentos aprovados, retrabalhos, coletas ou entregas, definindo horário e técnico responsável. Orçamentos de **Lavagem de Tapete** com status **Já Aprovado** aparecem diretamente na aba **Coletas** (e não em **Orçamentos**) do modal **Agendar Serviço**, além de entrarem automaticamente em **Agenda Flow → Fila de Coletas (Agendar Lote de Coletas)** exibindo os itens de tapete do cliente.
- **Conflito de Horário com Limpeza Automática:** Quando o mesmo técnico possui dois serviços em horários sobrepostos, ambos os cards exibem o alerta **Conflito de Horário!**. Ao **Reagendar** um deles para um horário livre, trocar o técnico ou cancelar/concluir o serviço, o alerta **desaparece automaticamente** de todos os cards envolvidos.
- **Fluxo de Tapetes Exclusivo para Tapetes:** Apenas itens do tipo **Tapete** entram no **Fluxo de Tapetes**. **Carpetes**, estofados, colchões e demais itens são executados no local e exibem o botão **Finalizar** (nunca **Coletado**).
- **Sincronização com o Kanban de Tapetes:** Cards com tapetes (incluindo tapetes de orçamento misto coletados em outro dia/horário) exibem as **7 etapas** do Fluxo de Tapetes com destaque da etapa atual, sincronizadas em tempo real com o módulo **Tapetes**.
- **WhatsApp para Cliente ou Técnico:** Pelo botão **Chat / WhatsApp** do card, escolha enviar para o **Cliente** ou para o **Técnico**, utilizando templates prontos com dados completos do serviço (incluindo o nome do item em casos de **Retrabalho**).
- **Ações do Card e Filas:** Conclua serviços lançando automaticamente no **Financeiro**, reagende, edite o pedido, registre retrabalhos, gere o **Recibo** em PDF e acompanhe **Fila de Coletas**, **Fila de Entrega** e **Na Lavanderia**.

---

## 8. Tapetes (Kanban)

Módulo exclusivo para lavanderia de **Tapetes** (carpetes e estofados não entram neste módulo).

- **7 Colunas do Kanban e Ocultação em Entregue (24h / 7 dias):** Arraste e solte cada tapete pelas etapas: **Fila de Coleta**, **Já coletado**, **Em Lavagem**, **Pronto / Seco**, **Entrega Agend.**, **Retorno** e **Entregue**. Ao ser colocado em **Entregue**, o tapete ativa um **contador regressivo de 24 horas** (`Oculta em HH:MM:SS`) e, após esse prazo, fica oculto da coluna; use o botão **Mostrar Ocultos (7d)** para exibir os itens ocultos entregues nos **últimos 7 dias**.
- **Sincronização ao Vivo e Remoção Individual de Rotas:** Cada mudança no Kanban atualiza instantaneamente o **Fluxo de Tapetes** exibido no card correspondente da **Agenda**. Ao arrastar um tapete de **Entrega Agend.** para qualquer outro status (ex.: **Em Lavagem** para relavar ou **Retorno**), **somente o tapete movimentado** é retirado da **Rota de Entregas** na Agenda, mantendo eventuais outros tapetes do mesmo cliente na rota e excluindo a rota automaticamente caso fique vazia.
- **Baixa Coletas e Baixa Entregas:** Dê baixa em lote nas rotas agendadas do dia, confirmando sucesso ou registrando retorno com motivo.

---

## 9. Financeiro

Controle completo de entradas, saídas e resultados.

- **Receitas:** Lançadas automaticamente ao concluir serviços na Agenda/entregas (com forma de pagamento e parcelamento) ou manualmente em **"+ Nova Receita"**.
- **Despesas:** Registre gastos com produtos, combustível, manutenção e custos fixos em **"+ Nova Despesa"**.
- **Saldos:** Visualize no topo entradas, saídas e lucro líquido do período.

---

## 10. Relatórios

Análise gráfica e comparativa do desempenho da empresa.

- Escolha mês e ano para visualizar gráficos de receitas por tipo de serviço, evolução mensal e distribuição de despesas.

---

## 11. Equipe

Gerencie técnicos, vendedores e administradores.

- **"+ Novo Membro":** Cadastre nome, telefone (para envio de OS via WhatsApp), função (**Técnico**, **Vendas**, **Admin**) e percentual de comissão.
- Apenas técnicos ativos aparecem para seleção na Agenda; membros podem ser desativados preservando todo o histórico.

---

## 12. Frota

Controle de veículos, documentação e manutenção.

- Cadastre veículos em **"+ Novo Veículo"** e registre trocas de óleo, revisões, IPVA e manutenções para acompanhar o custo de cada carro/moto.

---

## 13. Equipamentos

Gestão das máquinas da operação (extratoras, aspiradores, politrizes).

- Cadastre marca, modelo e data de compra em **"+ Novo Equipamento"** e registre revisões e reparos.

---

## 14. Estoque

Controle de produtos químicos e insumos.

- Cadastre itens com quantidade e estoque mínimo em **"+ Novo Produto"**, dê baixa conforme o uso diário e acompanhe alertas automáticos de reposição.

---

## 15. Fornecedores

Agenda de contatos de fornecedores de produtos e assistência técnica.

- Salve loja, telefone/WhatsApp, endereço e produtos fornecidos em **"+ Novo Fornecedor"** para agilizar compras e cotações.

---

## 16. Templates do WhatsApp

Configurado em **Configurações → Templates do WhatsApp**, permite manter modelos prontos separados para **Cliente** e **Técnico**.

- **Modelos por Destinatário:** Filtre por **Todos**, **Cliente** ou **Técnico** (ex.: *Ordem de Serviço (Técnico)*, *Lembrete de Atendimento (Técnico)*, *Rota de Coleta / Entrega (Técnico)*).
- **Tags Inteligentes:** Utilize `{nome_cliente}`, `{telefone_cliente}`, `{endereco}`, `{link_maps}`, `{data}`, `{hora}`, `{itens}`, `{valor_total}`, `{forma_pagamento}`, `{observacoes_acesso}` e `{observacoes_servico}` para preenchimento automático.
- **Sem Duplicidade:** O sistema bloqueia nomes repetidos por destinatário e mantém os templates organizados automaticamente.

---

## 17. Configurações e Auditoria

Personalização completa e segurança operacional.

- **Identidade Visual:** Altere nome da empresa, dados fiscais, cores e **Logo** (exibida no aplicativo e nos **Recibos em PDF**).
- **Regras Comerciais:** Configure **CEP Base**, **Raio Grátis (km)**, **Valor por KM (Deslocamento)** (multiplicado pelos km excedentes), taxa de deslocamento, **Taxa de Estacionamento** (disponível para marcação opcional nos orçamentos), prazo de validade dos orçamentos, **Garantia Técnica (dias)** para contestação de serviços e **Tempo ideal de ventilação (horas)** (ambos usados automaticamente no setor **Garantia Técnica:** dos **Recibos em PDF**), **Tabela de Preços** e **Templates do WhatsApp**.
- **Auditoria:** Registra automaticamente data, hora, operador e detalhes de criações, alterações, reagendamentos, cancelamentos e exclusões no sistema.

---
*Manual atualizado para o CleanControl v1.2.76. Dentro do aplicativo, acesse **Ajuda / Manual** no menu lateral para pesquisar qualquer tópico interativamente.*
