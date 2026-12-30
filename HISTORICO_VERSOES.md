# CleanControl - Histórico de Versões e Modificações
> **Documento de Controle Interno e Auditoria**  
> *Este documento é mantido para fins de auditoria interna, rastreabilidade e controle de mudanças. Não é compilado nem distribuído no instalador do aplicativo.*

---

## [Versão 1.2.81] - 09/12/2026 às 17:21
### Correções da Auditoria Lógica Profunda (Tapetes Desmembrados, Conflitos, Extrato e Estoque)
- **Tapetes Desmembrados & Orçamentos Mistos**:
  - [itemRules.ts](file:///e:/cleancontrol-fase-2/src/utils/itemRules.ts): `isTapeteItem()` agora verifica `carpete` (false), `type === 'tapete' || 'tapetes'` e `service_type` (`lavagem_tapete`) antes do curto-circuito, impedindo que tapetes orçados no orçamento normal sejam ignorados.
  - [Tapetes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Tapetes.tsx): mover tapete de orçamento `Já Aprovado` (`status: 'orcamento'`) no Kanban agora atualiza `status: 'na_lavanderia'`, `originated_from_budget: true` e `budget_stage: 'agendado'`, impedindo que ele suma da Fila de Entrega.
  - [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx): editar orçamento já `ja_aprovado` ou `orcamento_enviado` agora preserva `budget_stage` em vez de resetar para `orcamento_por_enviar`.
  - [Orcamentos.tsx](file:///e:/cleancontrol-fase-2/src/pages/Orcamentos.tsx): tapetes desmembrados inicializados com `rug_status: 'coletado'`, `originated_from_budget: true` e leitura segura de taxas extras (`amount || value`).
- **Agenda, Rotas, Conflitos, Financeiro & Estoque**:
  - [RotaCard.tsx](file:///e:/cleancontrol-fase-2/src/components/RotaCard.tsx): comparação segura `String(c.id) === String(service.client_id)` com fallback visual e `id="service-card-X"` para deep-links.
  - [scheduleConflicts.ts](file:///e:/cleancontrol-fase-2/src/utils/scheduleConflicts.ts): duração `>= 15` interpretada como minutos (evitando falsos conflitos de 20h).
  - [Financeiro.tsx](file:///e:/cleancontrol-fase-2/src/pages/Financeiro.tsx): Extrato de Caixa exclui `fiado`, usa `getServiceCompetenceDate(s)` e corrige plural `"itens"`; Contas a Pagar filtra por `due_date || date`.
  - [useStock.ts](file:///e:/cleancontrol-fase-2/src/hooks/useStock.ts): `registerPurchase` re-lê o saldo atualizado do banco dentro do loop para não perder quantidade nem distorcer o Custo Médio Ponderado em linhas duplicadas.

---

## [Versão 1.2.80] - 09/12/2026 às 10:23
### Correções Pós-Vistoria E2E Completa (CRM → Clientes → Orçamentos → Agenda → Tapetes → Financeiro)
- **Navegação & Modais ([AppLayout.tsx](file:///e:/cleancontrol-fase-2/src/components/layout/AppLayout.tsx), [Modal.tsx](file:///e:/cleancontrol-fase-2/src/components/ui/Modal.tsx), [index.css](file:///e:/cleancontrol-fase-2/src/index.css))**:
  - Rotas diretas (`/crm`, `/agenda`, `/orcamentos`, etc.) não são mais redirecionadas por `cleancontrol_last_route` (restauração restrita à raiz `/`).
  - Botões flutuantes (`Calculadora` e `Ver Agenda Hoje`) ocultados automaticamente enquanto qualquer modal está aberto (`body.modal-open`), eliminando sobreposição sobre botões de confirmação.
- **Orçamentos, Agenda, Financeiro & CRM**:
  - [Orcamentos.tsx](file:///e:/cleancontrol-fase-2/src/pages/Orcamentos.tsx): bloqueados botões `Finalizar` e `Excluir` em orçamentos já `FINALIZADO`; coluna `VALOR` corrigida para `text-sky-300` com prefixo `R$ `.
  - [Agenda.tsx](file:///e:/cleancontrol-fase-2/src/pages/Agenda.tsx): conectado callback `onReceiptSent` no `ReciboModal` para marcar o selo `Recibo Enviado/Criado` ao emitir recibo pela Agenda.
  - [Financeiro.tsx](file:///e:/cleancontrol-fase-2/src/pages/Financeiro.tsx): corrigido contraste de `Receita Total` (`text-sky-300`) e `Despesas` (`text-red-400`) e adicionado prefixo `R$ ` nos KPIs.
  - [CRM.tsx](file:///e:/cleancontrol-fase-2/src/pages/CRM.tsx): barra de métricas (`Em Negociação R$` / `Conversão %`) visível a partir de `lg` (`1024px+`).

---

## [Versão 1.2.79] - 08/12/2026 às 13:47
### Pacote de Melhorias da Vistoria Total (Fase 4 — 🔵) + Cabeçalhos Fixos Definitivos
- **Cabeçalhos 100% Fixos (sem efeito da rolagem de página)**:
  - Corrigido o layout de `CRM`, `Clientes`, `Agenda` (Dia, Semana e Mês) e `Kanban de Tapetes` para `fixed left-0 right-0 bottom-0 lg:left-[186px]` ancorado em `top: ${headerHeight}px` com `overflow-hidden`, eliminando a rolagem externa causada pelo padding inferior do `<main>`.
- **Melhorias Implementadas (`AJD-06`, `AUD-06`, `CRM-09`)**:
  - [Ajuda.tsx](file:///e:/cleancontrol-fase-2/src/pages/Ajuda.tsx): botão **"Abrir esta tela →"** no topo de cada tópico do Manual para navegar diretamente à funcionalidade.
  - [Auditoria.tsx](file:///e:/cleancontrol-fase-2/src/pages/Auditoria.tsx): filtros de **Data Inicial / Data Final** e botão **Exportar CSV** (UTF-8 com BOM para Excel).
  - [CRM.tsx](file:///e:/cleancontrol-fase-2/src/pages/CRM.tsx): barra compacta de métricas no cabeçalho (**Total em Negociação `R$`** e **Taxa de Conversão `%`**).

---

## [Versão 1.2.78] - 08/12/2026 às 12:46
### Pacote de Padronização Visual Dark Mode & UI/UX da Vistoria Total (Fase 3 — 35 Itens 🟡)
- **UI Base & Global (`GLB-09`–`GLB-11`, `AUD-05`)**:
  - Placeholders em alto contraste (`placeholder:text-slate-400 text-white`) em [Input.tsx](file:///e:/cleancontrol-fase-2/src/components/ui/Input.tsx).
  - [Modal.tsx](file:///e:/cleancontrol-fase-2/src/components/ui/Modal.tsx): alerta de emergência estritamente opt-in (`emergency?: boolean`), fechamento pela tecla `Esc`, `type="button"` no botão fechar, `aria-modal="true"` e contador de stack para scroll lock com múltiplos modais.
  - [NotificationsMenu.tsx](file:///e:/cleancontrol-fase-2/src/components/NotificationsMenu.tsx): paleta dark de alto contraste (`bg-slate-900/95`, `bg-red-950/60`) e deep-link direto para `/agenda?service={id}`.
  - [Auditoria.tsx](file:///e:/cleancontrol-fase-2/src/pages/Auditoria.tsx): clique na linha expande/recolhe o detalhe completo do evento.
- **Dashboard, CRM, Clientes, Tapetes & Relatórios (`DASH-06`, `CRM-07`, `CLI-09`, `TAP-12`–`13`, `REL-10`–`11`)**:
  - Removido seletor CSS genérico do painel de alertas do Dashboard (preservando cor verde quando em dia); totalizador financeiro `R$` no cabeçalho de cada coluna do CRM; corrigido contraste do card `Total Faturado` no Dossiê do Cliente; destaque visual (`dragOverColumn`) + contador de alto contraste no Kanban de Tapetes; `PdfLayoutConfigurator` com unidade `pt` e loading escuro translúcido; cards de Retrabalho Recente em `Relatorios.tsx` com fundo escuro translúcido.

---

## [Versão 1.2.77] - 08/12/2026 às 11:47
### Pacote de Integridade & Sincronização da Vistoria Total (Fase 2 — 43 Itens 🟠)
- **Auditoria Global & Schema (`AUD-03`, `AUD-04`, `CFG-08`)**:
  - Schema Dexie `v6` adicionando índices `entity_type` e `entity_id` em `db.activityLog`.
  - Campo estruturado `operator` no `activityLogger.ts` com fallback retrocompatível para logs antigos (`;;`), paginação de 50 registros/página e novas abas na Auditoria (`Tapetes`, `CRM`, `Equipe`, `Frota/Equip./Forn.`, `Configs`).
  - Auditoria automática ativa em CRM, Equipe, Frota, Equipamentos, Fornecedores, Financeiro, Tapetes e Configurações.
- **Clientes & CRM (`CLI-06`–`CLI-08`, `CRM-03`–`CRM-05`)**:
  - Merge inteligente na deduplicação de clientes (evitando fundir homônimos com telefones distintos, preservando campos não vazios e migrando `activityLog`); busca por dígitos limpos (telefone/CEP/CPF); limpeza de campos opcionais ao trocar de Lead na importação; Dossiê exibindo endereço completo + `@social_handle`; `estado` adicionado ao tipo `Lead`; limpeza de `imported_lead_id` ao excluir Lead.
- **Orçamentos, Kanban Tapetes, Financeiro, Relatórios, Ajuda & Configurações (`ORC-10`, `TAP-09`–`TAP-11`, `FIN-08`–`FIN-10`, `REL-09`, `AJD-03`, `CFG-07`)**:
  - Bloqueio de edição/aprovação em orçamentos já finalizados, cancelamento em cascata de tapetes vinculados (`linked_upholstery_service_id`) e preservação de `internal_notes` + `cancel_reason`.
  - Tapetes de orçamentos `Já Aprovados` visíveis na coluna `Fila de Coleta` do Kanban; timer de 1s ativo somente quando há cards em contagem regressiva <24h; log no módulo `tapetes`.
  - Campo `Meta de Margem de Lucro (%)` exposto em Configurações (`settings.minMarginPercent`), `Dias Validade Orçamento` com mínimo `1`, `ResizeObserver` do Financeiro re-observando ao trocar de aba, versão do Manual lida automaticamente de `package.json`.
  - Proteção referencial em Fornecedores (arquiva automaticamente se houver compras/despesas vinculadas) e alerta de agendamentos futuros ao inativar Técnico/Motorista.

---

## [Versão 1.2.76] - 07/12/2026 às 20:35
### Pacote Completo dos 83 Itens Críticos da Vistoria Total (Todos os 16 Setores)
- **Estrutura Global, UI Base e Auditoria (`GLB-01`–`GLB-06`, `AUD-01`, `AUD-02`)**:
  - Botões desabilitados permanecem visíveis com opacidade reduzida (`Button.tsx`); navegação SPA corrigida do Histórico Global para Agenda (`AppLayout.tsx`); busca global blindada contra telefone ausente com suporte a `@social_handle` e dígitos limpos; removida migração destrutiva `db.team.clear()`; calculadora com avaliador seguro, encadeamento pós-`=`, `Esc` para fechar e alto contraste no LCD; removido override destrutivo `!important` de `overflow-y` no desktop; criada Auditoria centralizada (`activityLogger.ts`), adicionada ao Menu Lateral e em Configurações → Dados & Segurança.
- **Dashboard, CRM e Clientes (`DASH-01`–`DASH-03`, `CRM-01`–`CRM-02`, `CLI-01`–`CLI-05`)**:
  - Finalização no Dashboard abre Recibo automaticamente, grava `finished_at`/`budget_stage` e padroniza formas de pagamento; unificados Card e Modal *Em Aberto* e competência financeira; adicionado seletor rápido de etapa nos cards do CRM para uso em toque/celular; preservados `tags` e `imported_lead_id` ao editar cliente; corrigido clique do botão Recibo no Dossiê (`stopPropagation`), busca CEP sem abrir Google desnecessariamente, filtros do Relatório Avançado e exclusão definitiva de clientes sem histórico (arquivando os com histórico).
- **Orçamentos, Recibo, PDF e WhatsApp (`ORC-01`–`ORC-09`)**:
  - Rateio proporcional de desconto/taxas no desmembramento de orçamentos mistos; sincronização de competência na finalização direta; preservação de `id`, status de tapetes e taxas extras ao editar em `NovoOrcamento`; botão **Trocar** limpa `client_id`; mensagem WhatsApp do Recibo completa com dados reais + quebra de página antes das assinaturas + título dinâmico + endereço da empresa na prévia; correção do DDI `55` para DDD 55 (RS), bloqueio sem telefone e validade real no WhatsApp; deslocamento cobrando o maior entre Taxa Fixa e KM excedente sem cache de erro de rede; detecção de formato da logo nos PDFs e timeout seguro na impressão.
- **Agenda e Kanban Tapetes (`AGD-01`–`AGD-10`, `TAP-01`–`TAP-08`)**:
  - Cargo `Técnico` renomeado na interface para **`Técnico/Motorista`** (preservando `role: 'tecnico'` no banco); corrigido WhatsApp do `RotaCard`, consulta booleana de técnicos ativos no modal de entrega, falso-positivo de saldo restante, vazamento de cancelados em Semana/Mês, agrupamento de lotes de coleta, falsos positivos de conflito de horário, botão Finalizar duplicado em retrabalho, rotas órfãs, Fila de Entrega com retornos e remoção do recurso não utilizado de Fotos de Serviços.
  - No Kanban Tapetes: seletor rápido de etapa em cada cartão (touch/mobile), correção de falha parcial na Baixa Coletas e Retorno na Baixa Entregas, chaves compostas na baixa, proteção ao limpar data, exclusão de retrabalhos duplicados, proteção do contador 24h contra datas futuras e sincronização via `BroadcastChannel` + Auditoria.
- **Financeiro, Relatórios, Equipe, Frota, Equipamentos, Estoque, Fornecedores, Configurações e Manual (`FIN-01`–`FIN-07`, `REL-01`–`REL-07`, `EQP-01`–`EQP-05`, `FRO-01`–`FRO-02`, `EQM-01`–`EQM-02`, `EST-01`–`EST-05`, `FOR-01`–`FOR-02`, `CFG-01`–`CFG-06`, `AJD-01`–`AJD-02`)**:
  - Resolvida colisão de IDs entre Fornecedores e Equipe no Financeiro e `ExpenseModal`; corrigido fuso horário UTC-3 nas despesas; incluídos `Pró-labore` e `Fornecedores` nos gráficos ancorados no mês selecionado; velocímetro protegido contra prejuízo; Contas a Pagar pelo vencimento + atrasadas; Fiado separado do caixa recebido; worker do `PdfViewer` empacotado localmente (100% offline); relatórios sem somar orçamentos/cancelados e com validação de datas invertidas; Equipe sem `'Não cadastrado'` travando edição, comissão sem travar Backspace e contadores só de ativos; Custo Médio Ponderado no Estoque; campos completos em Frota, Equipamentos e Fornecedores; Backup validado limpando todas as tabelas, remoção do botão *Simular 1 Mês* e dos campos de *Taxa de Cancelamento*, `Tamanho da Fonte` na raiz `<html>`, tag `{validade_orcamento}` e tags do Manual corrigidas.

---

## [Versão 1.2.75] - 07/12/2026 às 11:55
### Padronização de Todos os Textos na Cor Branca no Modal "Finalizar Retrabalho?"
- **Contraste e Legibilidade no Modal "Finalizar Retrabalho?" ([Agenda.tsx](file:///e:/cleancontrol-fase-2/src/pages/Agenda.tsx), [Dashboard.tsx](file:///e:/cleancontrol-fase-2/src/pages/Dashboard.tsx))**:
  - Todos os textos exibidos ao clicar em **"Fim Retrabalho"** — título, subtítulos (**Técnico Responsável**, **Itens em Retrabalho**, **Motivo do Cliente**), chips dos itens, texto do motivo, bloco informativo **Retrabalho de Garantia (Sem Custos) ✓** e botões (**Voltar** e **Sim, concluir**) — foram padronizados na cor branca (`text-white`), com fundos escuros/contrastados (`bg-slate-800/80`, `bg-red-600`, `bg-emerald-900/40`) garantindo leitura imediata tanto na **Agenda** quanto no **Dashboard**.

---

## [Versão 1.2.74] - 07/12/2026 às 11:28
### Sincronização Completa do Contador 24h em Entregue (Agenda, Orçamentos e Kanban) e Destaque no Cartão do Tapete
- **Contador Regressivo 24h em Destaque no Cartão do Tapete ([Tapetes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Tapetes.tsx))**:
  - Reforçada a exibição do contador regressivo de **24 horas** (`Oculta em HH:MM:SS`) em bloco dedicado de largura total dentro do próprio cartão do tapete na coluna **Entregue**, garantindo leitura imediata até a ocultação automática após 24h e exibição dos itens ocultos dos últimos 7 dias ao clicar em **Mostrar Ocultos (7d)**.
- **Sincronização de `rug_status` e `rug_delivered_at` em Todos os Fluxos de Finalização ([Agenda.tsx](file:///e:/cleancontrol-fase-2/src/pages/Agenda.tsx), [Orcamentos.tsx](file:///e:/cleancontrol-fase-2/src/pages/Orcamentos.tsx))**:
  - Ao finalizar uma entrega de tapetes pela **Agenda** (botão **Entregue** / **Finalizar**) ou finalizar diretamente um orçamento com tapetes em **Orçamentos**, cada tapete entregue passa automaticamente para `entregue` com carimbo `rug_delivered_at`, ativando imediatamente o contador regressivo de 24 horas no **Kanban Tapetes**.

---

## [Versão 1.2.73] - 07/12/2026 às 11:15
### Contador Regressivo de 24h, Ocultação Automática e Exibição de Ocultos (Últimos 7 Dias) na Coluna "Entregue" do Kanban Tapetes
- **Registro de Data/Hora de Entrega por Tapete ([index.ts](file:///e:/cleancontrol-fase-2/src/types/index.ts), [Tapetes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Tapetes.tsx), [BaixaRotasModal.tsx](file:///e:/cleancontrol-fase-2/src/components/BaixaRotasModal.tsx))**:
  - Adicionado o campo `rug_delivered_at` em `ServiceItem`, gravado automaticamente no momento em que o tapete entra na coluna **Entregue** (tanto via arrastar e soltar no **Kanban Tapetes** quanto pela **Baixa Entregas**) e limpo caso o tapete seja retirado da coluna **Entregue**.
- **Contador Regressivo 24h e Auto-ocultação ([Tapetes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Tapetes.tsx))**:
  - Todo tapete colocado em **Entregue** inicia imediatamente um contador regressivo ao vivo de **24 horas** (`Oculta em HH:MM:SS`).
  - Após completar 24 horas na coluna **Entregue**, o tapete é automaticamente ocultado da visualização padrão.
- **Botão para Exibir Itens Ocultos dos Últimos 7 Dias ([Tapetes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Tapetes.tsx))**:
  - Adicionado o botão **`Mostrar Ocultos (7d)`** / **`Ocultar Entregues >24h`** no cabeçalho (com contador de ocultos e atalho direto dentro da coluna **Entregue**), exibindo **exclusivamente** os tapetes movidos para **Entregue** nos **últimos 7 dias** (itens mais antigos que 7 dias permanecem fora da coluna).

---

## [Versão 1.2.72] - 07/12/2026 às 11:02
### Exibição do Status Atual do Tapete Abaixo do Status Principal em Orçamentos
- **Sub-status Ao Vivo do(s) Tapete(s) em Orçamentos ([Orcamentos.tsx](file:///e:/cleancontrol-fase-2/src/pages/Orcamentos.tsx))**:
  - Sempre que um orçamento for de **Tapete** ou incluir **algum tapete** (inclusive em orçamentos mistos após desmembramento), a coluna **Status** (desktop e mobile) agora exibe logo abaixo do status principal o selo do **status atual do tapete** sincronizado em tempo real com o **Kanban Tapetes** (`Aguardando Aprovação` → `Fila de Coleta` → `Já coletado` → `Em Lavagem` → `Pronto / Seco` → `Entrega Agend.` → `Retorno` → `Entregue`).
  - Quando todos os tapetes do orçamento estão na mesma etapa, agrupa em um selo compacto (`Tapete: ...` ou `N Tapetes: ...`); quando tapetes do mesmo orçamento estiverem em etapas distintas, exibe um selo individual para cada tapete.
  - Orçamentos sem tapetes permanecem limpos (sem exibir selo extra), e a busca da tela **Orçamentos** também filtra pelo status atual do tapete.

---

## [Versão 1.2.71] - 07/12/2026 às 10:45
### Exibição de Item e Observações na Aba "Retrabalhos" de Agendar Serviço
- **Cards e Confirmação de Retrabalho Mais Informativos ([AgendaSelectionModal.tsx](file:///e:/cleancontrol-fase-2/src/components/AgendaSelectionModal.tsx))**:
  - Na tela **Agenda → Agendar Serviço → Retrabalhos**, cada cartão agora exibe, além do nome do cliente, os **itens do retrabalho** (em selos destacados) e suas **observações / motivo** (incluindo observações específicas dos itens quando houver).
  - Adicionado contador de pendências na aba **Retrabalhos**, busca expandida por nome do item e motivo/observações, e caixa de resumo de **Item(ns) do Retrabalho** e **Observações / Motivo** na etapa de confirmação de agendamento.

---

## [Versão 1.2.70] - 07/12/2026 às 10:34
### Orçamentos de Lavagem de Tapete Aprovados Direcionados para Coletas e Fila de Coletas na Agenda
- **Regra Centralizada de Coleta para Tapetes Aprovados ([itemRules.ts](file:///e:/cleancontrol-fase-2/src/utils/itemRules.ts))**:
  - Criado o helper `isApprovedRugBudgetForCollection` para identificar orçamentos de **Lavagem de Tapete** com status **`Já Aprovado`** (todos os itens do tipo Tapete ou serviço `lavagem`).
- **Tela `Agendar Serviço` na Agenda ([AgendaSelectionModal.tsx](file:///e:/cleancontrol-fase-2/src/components/AgendaSelectionModal.tsx))**:
  - Orçamentos aprovados de **Lavagem de Tapete** deixam de aparecer na aba **Orçamentos** e passam a aparecer diretamente na aba **Coletas** (com contador na aba, exibição dos itens de tapete, quantidade e valor).
  - Ao agendar pela aba **Coletas**, o orçamento é atualizado automaticamente em **Orçamentos** para **`Agendado`** com data e horário.
- **Agenda Flow → `Fila de Coletas` → `Agendar Lote de Coletas` ([Agenda.tsx](file:///e:/cleancontrol-fase-2/src/pages/Agenda.tsx), [BatchScheduleModal.tsx](file:///e:/cleancontrol-fase-2/src/components/BatchScheduleModal.tsx))**:
  - Orçamentos de **Lavagem de Tapete** aprovados entram automaticamente na **Fila de Coletas** (atualizando o contador do botão no topo da Agenda Flow) e listam claramente cada tapete do cliente dentro do modal **Agendar Lote de Coletas**, sincronizando o status para **`Agendado`** em **Orçamentos** ao confirmar a rota.

---

## [Versão 1.2.69] - 07/12/2026 às 10:13
### Item do Menu "Tapetes" Renomeado para "KANBAN TAPETES"
- **Navegação Lateral ([AppLayout.tsx](file:///e:/cleancontrol-fase-2/src/components/layout/AppLayout.tsx))**:
  - Alterado o rótulo do item de menu `/tapetes` de `Tapetes` para **`Kanban Tapetes`** (exibido em caixa alta como **`KANBAN TAPETES`**), mantendo compatibilidade com a ordenação personalizada do menu lateral salva localmente.

---

## [Versão 1.2.68] - 04/12/2026 às 19:03
### Prefixos `R$` e `%` em Branco Nítido e Tamanho Legível nos Campos de Configurações
- **Cor Branca, Tamanho Maior e Correção de Sobreposição (`z-10`) ([Configuracoes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Configuracoes.tsx), [Input.tsx](file:///e:/cleancontrol-fase-2/src/components/ui/Input.tsx))**:
  - Alterados os prefixos **`R$`** e **`%`** em **Configurações → Regras de Negócio & Taxas** para **branco puro (`text-white`)**, negrito e tamanho legível (`14px` em desktop, antes `10px`).
  - Adicionado `z-10 pointer-events-none` ao container de ícones/prefixos em `Input.tsx` para garantir que os símbolos fiquem sempre **acima** do efeito translúcido `.glass-input` (`backdrop-filter: blur`), eliminando o escurecimento e o desfoque sobre `R$` e `%`.

---

## [Versão 1.2.67] - 04/12/2026 às 18:52
### Campos Compactos Posicionados Abaixo dos Rótulos em "Regras de Negócio & Taxas"
- **Alinhamento Vertical em Cada Cartão ([Configuracoes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Configuracoes.tsx))**:
  - Mantidas a grade simétrica de 2 colunas (5 linhas × 2 colunas) e as larguras justas (`96px` para valores inteiros e `128px` para CEP, moeda e percentual), posicionando cada campo de entrada diretamente **abaixo do seu rótulo correspondente** com alinhamento exato à esquerda (`8px` de espaçamento vertical).

---

## [Versão 1.2.66] - 04/12/2026 às 17:43
### Revisão Profissional das Larguras de Todos os Campos em "Regras de Negócio & Taxas"
- **Grade Simétrica de 2 Colunas com Campos de Largura Justa ([Configuracoes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Configuracoes.tsx))**:
  - Reorganizados todos os 10 campos de **Configurações → Regras de Negócio & Taxas** em 5 linhas simétricas de 2 colunas, com cada rótulo alinhado à esquerda e seu respectivo campo de entrada compacto alinhado à direita dentro do cartão:
    - **Campos inteiros (`96px`, centralizados):** `Raio Grátis (km)`, `Dias Validade Orçamento`, `Cancelamento < X horas`, `Garantia Técnica (dias)` e `Tempo ideal de ventilação (horas)`.
    - **Campos de moeda, percentual e CEP (`128px`, alinhamento justo com prefixo `R$` / `%`):** `CEP Base da Empresa`, `Valor por KM (Deslocamento)`, `Taxa de Deslocamento (R$)`, `Taxa de Estacionamento (R$)` e `Taxa de Cancelamento (%)`.

---

## [Versão 1.2.65] - 04/12/2026 às 17:35
### Renomeação e Alinhamento Próximo de "Tempo ideal de ventilação (horas)" em Configurações
- **Rótulo Conciso e Campo Junto ao Texto ([Configuracoes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Configuracoes.tsx))**:
  - Renomeado o campo em **Configurações → Regras de Negócio & Taxas** para **`Tempo ideal de ventilação (horas)`** e posicionado o campo numérico compacto (`112px`) diretamente ao lado direito do texto (`12px` de espaçamento), mantendo a integração completa com o setor **Garantia Técnica:** dos **Recibos (PDF)**.

---

## [Versão 1.2.64] - 04/12/2026 às 17:14
### Ajuste Visual no Campo de Tempo Ideal de Ventilação em Configurações
- **Layout Horizontal Mais Limpo e Proporcional ([Configuracoes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Configuracoes.tsx))**:
  - Em **Configurações → Regras de Negócio & Taxas**, o campo **`Indicador de tempo ideal de ventilação do ambiente após término do serviço para secagem do Item (horas)`** foi reposicionado em linha horizontal com o texto à esquerda e o campo numérico compacto (`112px`, centralizado) alinhado à direita na mesma linha.

---

## [Versão 1.2.63] - 04/12/2026 às 17:06
### Campos "Garantia Técnica" e "Indicador de Tempo Ideal de Ventilação" em Configurações e no Recibo (PDF)
- **Novos Campos em Configurações → Regras de Negócio & Taxas ([index.ts](file:///e:/cleancontrol-fase-2/src/types/index.ts), [SettingsContext.tsx](file:///e:/cleancontrol-fase-2/src/contexts/SettingsContext.tsx), [Configuracoes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Configuracoes.tsx))**:
  - **`Garantia Técnica (dias)`** (`technicalWarrantyDays`, padrão `7`): define o prazo em dias para contestação dos serviços executados.
  - **`Indicador de tempo ideal de ventilação do ambiente após término do serviço para secagem do Item (horas)`** (`dryingVentilationHours`, padrão `6`): define o tempo ideal em horas de ventilação do ambiente para secagem completa do item após a conclusão.
- **Integração no Setor `Garantia Técnica:` dos Recibos ([receiptGenerator.ts](file:///e:/cleancontrol-fase-2/src/utils/receiptGenerator.ts), [ReciboModal.tsx](file:///e:/cleancontrol-fase-2/src/components/recibo/ReciboModal.tsx))**:
  - Criado o helper compartilhado `getReceiptWarrantyTexts` aplicado tanto na pré-visualização quanto no **PDF do Recibo**, exibindo dinamicamente os dias configurados para contestação e as horas ideais de ventilação para secagem, com ajuste automático de altura das caixas no PDF.

---

## [Versão 1.2.62] - 04/12/2026 às 16:41
### Endereço Separado por Campos nos PDFs e Pré-visualizações de Orçamento e Recibo
- **Helper Centralizado de Campos de Endereço ([formatters.ts](file:///e:/cleancontrol-fase-2/src/utils/formatters.ts))**:
  - Criados `getClientAddressFields` e `groupAddressFieldsIntoRows` para estruturar os campos cadastrais de endereço individualmente: **Rua / Logradouro**, **Número**, **Complemento**, **Bairro**, **Cidade**, **Estado (UF)** e **CEP** (formatado).
- **Orçamento (PDF, Pré-visualização e Texto Compartilhável) ([budgetGenerator.ts](file:///e:/cleancontrol-fase-2/src/utils/budgetGenerator.ts), [OrcamentoPreviewModal.tsx](file:///e:/cleancontrol-fase-2/src/components/orcamento/OrcamentoPreviewModal.tsx))**:
  - Substituída a linha única concatenada `Endereço: ...` por uma grade limpa organizada por campos individuais na caixa **Dados do Cliente**, com altura dinâmica no PDF para evitar qualquer corte ou sobreposição.
- **Recibo (PDF e Pré-visualização) ([receiptGenerator.ts](file:///e:/cleancontrol-fase-2/src/utils/receiptGenerator.ts), [ReciboModal.tsx](file:///e:/cleancontrol-fase-2/src/components/recibo/ReciboModal.tsx))**:
  - Substituído o texto único `Local:` / `Endereço:` pela mesma grade limpa separada por campos individuais dentro de **Dados do Cliente & Detalhes do Atendimento**, com altura dinâmica no PDF.

---

## [Versão 1.2.61] - 04/12/2026 às 16:28
### Remoção da Linha Repetida de Tecido em Tapetes no PDF e Pré-visualização de Orçamento
- **Descrição / Detalhes do Item Mais Limpa para Tapetes ([budgetGenerator.ts](file:///e:/cleancontrol-fase-2/src/utils/budgetGenerator.ts))**:
  - Quando a descrição principal do tapete já contém o nome do tipo de tecido (ex.: `Tapete Pelo Alto / Felpudo - 2x4.5m`), a linha redundante `• Tecido: Pelo Alto / Felpudo` não é mais repetida, exibindo diretamente o título e as medidas/valor por m² (`• 2m × 4,5m (9,00 m²) • R$ 50,00/m²`) tanto na **Pré-visualização** quanto no **PDF** e no **texto de compartilhamento**.

---

## [Versão 1.2.60] - 04/12/2026 às 08:54
### Tipo de Tecido na Pré-visualização e Envio de Orçamento Restrito a Tapetes
- **Detalhes do Item na Proposta de Orçamento ([budgetGenerator.ts](file:///e:/cleancontrol-fase-2/src/utils/budgetGenerator.ts))**:
  - Em **Pré-visualização e Envio de Orçamento** (tela, PDF e texto de compartilhamento), na coluna **Descrição / Detalhes do Item**, o campo `Tecido:` passa a ser exibido **exclusivamente para itens do tipo Tapete** (`isTapeteItem`), deixando a descrição mais limpa para estofados, colchões, carpetes, cadeiras e demais serviços.

---

## [Versão 1.2.59] - 04/12/2026 às 08:33
### Contador de Validade Desabilitado em "Já Aprovado" e Reativado com Validade Máxima ao Editar
- **Desabilitação do Contador ao Aprovar ([Orcamentos.tsx](file:///e:/cleancontrol-fase-2/src/pages/Orcamentos.tsx), [ClientHistoryModal.tsx](file:///e:/cleancontrol-fase-2/src/components/ClientHistoryModal.tsx))**:
  - Assim que o orçamento muda para **`Já Aprovado`** (bem como em **`Agendado`** e **`Finalizado`**), o contador regressivo de validade (`BudgetCountdown`) é automaticamente desabilitado/ocultado tanto na tabela desktop e cards mobile de **Orçamentos** quanto no histórico do cliente.
- **Reativação com Validade Máxima e Reenvio Obrigatório ao Editar ([NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx), [Orcamentos.tsx](file:///e:/cleancontrol-fase-2/src/pages/Orcamentos.tsx))**:
  - Ao editar qualquer orçamento (inclusive um orçamento já enviado ou **`Já Aprovado`**), a validade (`expires_at`) é reiniciada a partir do momento da edição com o **prazo máximo configurado** (ex.: 15 dias), o status retorna automaticamente para **`Orçamento Por Enviar`** acompanhado do selo **`Editado`** abaixo, o contador regressivo é **reativado do zero na validade máxima** e o agendamento volta a aguardar nova aprovação.

---

## [Versão 1.2.58] - 04/12/2026 às 08:24
### Status Inicial de Orçamento Alterado para "Orçamento Por Enviar"
- **Novo Status Inicial ([index.ts](file:///e:/cleancontrol-fase-2/src/types/index.ts), [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx), [Orcamentos.tsx](file:///e:/cleancontrol-fase-2/src/pages/Orcamentos.tsx))**:
  - Alterado o status inicial exibido logo após a criação de um novo orçamento (e para orçamentos ainda não enviados) de `Por aprovar` para **`Orçamento Por Enviar`** (`orcamento_por_enviar`).
  - Mantido o fluxo completo das etapas seguintes (**Orçamento enviado** → **Já Aprovado** → **Agendado** → **Finalizado**) e a trava que libera o agendamento apenas quando o orçamento estiver **Já Aprovado**.

---

## [Versão 1.2.57] - 04/12/2026 às 08:17
### Nova Coluna "Valor do Item" com Selo "Já com desconto" em Orçamentos
- **Coluna `Valor do Item` em Orçamentos ([Orcamentos.tsx](file:///e:/cleancontrol-fase-2/src/pages/Orcamentos.tsx))**:
  - Adicionada a coluna **`Valor do Item`** logo após **Descrição do Tipo de Item** (e antes de **Valor**), alinhada linha a linha com cada serviço e item do orçamento (desktop e mobile).
  - Quando o orçamento **não possui desconto**, exibe o valor individual de cada item (`R$ XX,XX`).
  - Quando o orçamento **possui desconto**, exibe o valor individual já abatido proporcionalmente pelo desconto aplicado aos itens e, ao lado de cada valor, o selo **`Já com desconto`** (com tooltip informando o valor original do item).
  - Ajustado o `colSpan` da barra inferior de ações e da linha vazia para as 7 colunas, com espaçamento horizontal otimizado para manter todas as colunas visíveis sem cortes.

---

## [Versão 1.2.56] - 04/12/2026 às 08:08
### Confirmação de Itens Executados na Finalização, Motivo Obrigatório e Reflexo no Recibo
- **Checklist de Itens Executados em `Finalizar Orçamento / Serviço` ([index.ts](file:///e:/cleancontrol-fase-2/src/types/index.ts), [Orcamentos.tsx](file:///e:/cleancontrol-fase-2/src/pages/Orcamentos.tsx))**:
  - Ao clicar em **Finalizar**, o modal **Finalizar Orçamento / Serviço** agora exibe todos os itens do orçamento com caixas de seleção (todos marcados por padrão) para confirmar o que foi realmente executado.
  - Caso algum item não tenha sido executado, basta desmarcá-lo: o valor final é recalculado automaticamente ao vivo apenas sobre os itens efetivamente feitos (mantendo o desconto percentual aplicado somente sobre os itens executados, preservando Deslocamento e Estacionamento sem desconto).
- **Campo `Observações` Condicionalmente Obrigatório ([Orcamentos.tsx](file:///e:/cleancontrol-fase-2/src/pages/Orcamentos.tsx))**:
  - Quando **todos os itens** permanecem marcados como executados, o campo **Observações** é opcional e a finalização prossegue normalmente sem preenchê-lo.
  - Quando **1 ou mais itens** são desmarcados, o preenchimento do motivo em **Observações** passa a ser **obrigatório** (exibindo alerta claro e impedindo concluir enquanto estiver vazio), além da forma de pagamento já existente.
- **Reflexo Fiel no Recibo Final e Correção de Deslocamento ([ReciboModal.tsx](file:///e:/cleancontrol-fase-2/src/components/recibo/ReciboModal.tsx), [receiptGenerator.ts](file:///e:/cleancontrol-fase-2/src/utils/receiptGenerator.ts))**:
  - O recibo final (em tela e no PDF) lista **exclusivamente os itens efetivamente executados** e o valor total real cobrado, exibindo o bloco **Observações da Execução** com os itens não executados e a justificativa informada quando houver execução parcial.
  - Corrigido o cálculo de **Deslocamento** no recibo para respeitar estritamente a taxa informada no orçamento/serviço (não adicionando taxa automática por CEP quando o Deslocamento não foi cobrado no orçamento).

---

## [Versão 1.2.55] - 04/12/2026 às 07:52
### Sub-status "Editado" em Orçamentos e Paleta Profissional nos Botões de Ações
- **Indicador Menor `Editado` Abaixo do Status Principal ([index.ts](file:///e:/cleancontrol-fase-2/src/types/index.ts), [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx), [Orcamentos.tsx](file:///e:/cleancontrol-fase-2/src/pages/Orcamentos.tsx))**:
  - Adicionados os campos `budget_edited` e `budget_edited_at` ao editar um orçamento existente.
  - Sempre que um orçamento for editado, aparece automaticamente logo abaixo do status principal um selo menor e discreto escrito **`Editado`** (sem alterar o status principal e persistindo no banco local).
- **Botões de Ações com Visual Mais Sóbrio e Profissional ([Orcamentos.tsx](file:///e:/cleancontrol-fase-2/src/pages/Orcamentos.tsx))**:
  - Substituídos os fundos saturados dos 6 botões (**Editar**, **Enviar Orçamento**, **Aprovar**, **Agendar**, **Finalizar**, **Recibo**) por uma paleta escura uniforme e elegante (`slate-800/90`, borda sutil `slate-600/50`, texto limpo `slate-200` e destaque discreto apenas nos ícones e no estado *hover*), tanto no desktop quanto no mobile.

---

## [Versão 1.2.54] - 04/12/2026 às 07:41
### Barra Inferior de Ações Organizada em Cada Orçamento
- **Layout Reorganizado em Orçamentos ([Orcamentos.tsx](file:///e:/cleancontrol-fase-2/src/pages/Orcamentos.tsx))**:
  - Removida a coluna estreita `Ações` da lateral direita da tabela desktop (deixando 6 colunas amplas para **Cliente**, **Serviço**, **Descrição do Tipo de Item**, **Valor**, **Criado em** e **Status**).
  - Movidos os botões de ações para uma **barra inferior dedicada em toda a largura** logo abaixo de cada orçamento, exibindo em linha única os 6 botões na sequência **`Editar` → `Enviar Orçamento` → `Aprovar` → `Agendar` → `Finalizar` → `Recibo`**, com o botão de excluir alinhado à direita e destaque unificado ao passar o mouse sobre cada orçamento.

---

## [Versão 1.2.53] - 04/12/2026 às 07:31
### Agendamento Liberado Somente para Orçamentos com Status "Já Aprovado"
- **Filtro Estrito na Agenda ([AgendaSelectionModal.tsx](file:///e:/cleancontrol-fase-2/src/components/AgendaSelectionModal.tsx))**:
  - Ao clicar em um **Horário Livre** na **Agenda**, a aba **Orçamentos** passa a listar **exclusivamente** orçamentos com status **`Já Aprovado`** (`status === 'orcamento' && budget_stage === 'ja_aprovado'`), ocultando orçamentos ainda em **`Por aprovar`** ou **`Orçamento enviado`**.
  - Adicionada mensagem orientativa quando não houver orçamentos aprovados disponíveis (`"Nenhum orçamento com status Já Aprovado disponível para agendamento."`) e rótulo claro `Já Aprovado` nos cards listados.
- **Proteção no Botão `Agendar` em Orçamentos ([Orcamentos.tsx](file:///e:/cleancontrol-fase-2/src/pages/Orcamentos.tsx))**:
  - Mantida visível a sequência completa dos 6 botões, porém o botão **`Agendar`** fica visualmente desabilitado (`aria-disabled`) e bloqueado com alerta explicativo enquanto o orçamento ainda não estiver **`Já Aprovado`**.

---

## [Versão 1.2.52] - 04/12/2026 às 07:17
### Sequência Completa de 6 Botões e Fluxo de Status Persistente em Orçamentos
- **Nova Sequência de Botões em Orçamentos ([Orcamentos.tsx](file:///e:/cleancontrol-fase-2/src/pages/Orcamentos.tsx))**:
  - Padronizada a ordem exata das ações em cada orçamento (desktop e mobile): **`Editar` → `Enviar Orçamento` → `Aprovar` → `Agendar` → `Finalizar` → `Recibo`**.
  - Separados os modais de **Aprovar Orçamento** (confirmação de itens aprovados), **Agendar Orçamento** (data, horário e técnico) e **Finalizar Orçamento / Serviço** (forma de pagamento e conclusão).
- **Nova Coluna `Status` com Transições Automáticas e Permanência na Lista ([index.ts](file:///e:/cleancontrol-fase-2/src/types/index.ts), [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx), [AgendaSelectionModal.tsx](file:///e:/cleancontrol-fase-2/src/components/AgendaSelectionModal.tsx), [OrcamentoPreviewModal.tsx](file:///e:/cleancontrol-fase-2/src/components/orcamento/OrcamentoPreviewModal.tsx), [ReciboModal.tsx](file:///e:/cleancontrol-fase-2/src/components/recibo/ReciboModal.tsx))**:
  - Os orçamentos permanecem na lista de **Orçamentos** durante todo o ciclo de vida (não somem ao aprovar, agendar ou finalizar), atualizando automaticamente seu status:
    1. **`Por aprovar`** (status inicial)
    2. **`Orçamento enviado`** (ao enviar/compartilhar/baixar/imprimir em **Enviar Orçamento**)
    3. **`Já Aprovado`** (ao confirmar em **Aprovar**)
    4. **`Agendado`** + **`DD/MM/AAAA HH:mm`** ao lado (ao agendar pelo botão **Agendar** ou diretamente pela **Agenda**)
    5. **`Finalizado`** + **`DD/MM/AAAA`** ao lado, sem horário (ao concluir em **Finalizar** ou pela **Agenda**)
  - Abaixo do status principal, ao criar/enviar o recibo pelo botão **Recibo**, é exibido o indicador **`Recibo Enviado/Criado`**.

---

## [Versão 1.2.51] - 04/12/2026 às 06:41
### Botão "Enviar Orçamento" com Pré-visualização Padrão A4, PDF e Compartilhamento Multi-Canal
- **Gerador Padrão de Proposta de Orçamento ([budgetGenerator.ts](file:///e:/cleancontrol-fase-2/src/utils/budgetGenerator.ts))**:
  - Criado o modelo oficial de **Proposta de Orçamento** (`#ORC-XXXXX`) seguindo o padrão visual do sistema (cabeçalho com logo, dados completos da empresa, identificação e validade da proposta, dados completos do cliente, tabela detalhada item por item com Tipo de Serviço, Descrição, Tecido, Dimensões/m², Quantidade, Observações e Valor, além do resumo financeiro completo com Subtotal, Desconto com porcentagem, Deslocamento, Taxa de Estacionamento e Total).
- **Modal de Pré-visualização e Compartilhamento Multi-Canal ([OrcamentoPreviewModal.tsx](file:///e:/cleancontrol-fase-2/src/components/orcamento/OrcamentoPreviewModal.tsx))**:
  - Exibe a pré-visualização fiel da folha A4 com botões de **Imprimir**, **Baixar PDF** e menu **`Compartilhar`** com suporte a múltiplos canais: **WhatsApp (Enviar PDF)**, **WhatsApp (Apenas Mensagem)**, **Enviar por E-mail**, **Instagram / Direct**, **Facebook / Messenger**, **Copiar Texto Completo** e **Compartilhamento via Sistema / Exportar PDF + Texto**.
- **Integração na Tela de Orçamentos ([Orcamentos.tsx](file:///e:/cleancontrol-fase-2/src/pages/Orcamentos.tsx))**:
  - Adicionado o botão **`Enviar Orçamento`** em cada linha da tabela (desktop) e nos cartões mobile da tela **Orçamentos**.

---

## [Versão 1.2.50] - 04/12/2026 às 06:30
### Remoção Individual da Rota de Entrega na Agenda ao Mover Tapete de "Entrega Agend." no Kanban
- **Sincronização Individual de Rotas de Entrega ([rugDeliverySync.ts](file:///e:/cleancontrol-fase-2/src/utils/rugDeliverySync.ts), [Tapetes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Tapetes.tsx))**:
  - Ao arrastar qualquer tapete da coluna **`Entrega Agend.`** para **qualquer outro status** no **Kanban de Tapetes** (ex.: *Em Lavagem* para relavar, *Retorno* por ausência do cliente, *Pronto / Seco*, *Entregue*, etc.), **somente o tapete movimentado** é removido da **Rota de Entregas** ativa na **Agenda**.
  - Caso o mesmo cliente possua outros tapetes agendados na mesma rota de entrega, eles permanecem intactos na rota da Agenda; se o tapete movido for o último da rota, a rota vazia é removida automaticamente da Agenda e o horário volta a ficar livre.
  - O status do pedido original é restaurado automaticamente para **`Na Lavanderia`** (quando movido para etapas ativas como *Em Lavagem*, *Pronto / Seco* ou *Retorno*), permitindo reagendar a entrega futuramente pela **Fila de Entrega**.
- **Vínculo Consistente de Rotas de Entrega ([AgendaSelectionModal.tsx](file:///e:/cleancontrol-fase-2/src/components/AgendaSelectionModal.tsx), [Agenda.tsx](file:///e:/cleancontrol-fase-2/src/pages/Agenda.tsx))**:
  - Garantido o vínculo `original_service_id` também no agendamento de entregas em lote e o tratamento de tapetes em `retorno` ao reagendar entregas pela Agenda.

---

## [Versão 1.2.49] - 03/12/2026 às 12:39
### Exibição da Porcentagem de Desconto no Recibo (Tela e PDF)
- **Porcentagem de Desconto no Recibo ([ReciboModal.tsx](file:///e:/cleancontrol-fase-2/src/components/recibo/ReciboModal.tsx), [receiptGenerator.ts](file:///e:/cleancontrol-fase-2/src/utils/receiptGenerator.ts), [pdfGenerator.ts](file:///e:/cleancontrol-fase-2/src/utils/pdfGenerator.ts))**:
  - Sempre que houver desconto aplicado no orçamento/serviço, o recibo (tanto na visualização em tela quanto no PDF baixado, impresso ou compartilhado e nos relatórios em PDF) exibe a porcentagem concedida junto ao valor abatido (ex.: **`Desconto Aplicado (10%): - R$ 51,00`**).
  - Para registros antigos que possuam apenas o valor do desconto salvo em reais, o percentual é calculado automaticamente em relação ao subtotal dos itens.
- **Alinhamento Completo do Resumo Financeiro do Recibo**:
  - Sincronizada a linha **`Taxa de Estacionamento`** também na visualização em tela do recibo (`ReciboModal.tsx`) e ajustada a altura dinâmica da caixa de resumo no PDF (`receiptGenerator.ts`) para acomodar desconto, deslocamento e estacionamento juntos sem sobreposição.

---

## [Versão 1.2.48] - 03/12/2026 às 12:28
### Desconto Percentual Aplicado Somente Sobre os Itens (Sem Incidir em Deslocamento e Estacionamento)
- **Cálculo de Desconto Exclusivo nos Itens ([NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx))**:
  - Alterada a fórmula de desconto em **Novo Orçamento** e **Editar Orçamento** para aplicar o percentual (`Desconto %`) **exclusivamente sobre o `Subtotal Itens`**, mantendo **Deslocamento** e **Taxa de Estacionamento** intactos no **Total do Pedido** (`(Subtotal Itens − Desconto) + Deslocamento + Taxa de Estacionamento`).
  - Atualizado também o cálculo reverso do percentual de desconto ao abrir orçamentos antigos para considerar apenas o subtotal dos itens.
- **Consistência na Aprovação e Recibo PDF ([Orcamentos.tsx](file:///e:/cleancontrol-fase-2/src/pages/Orcamentos.tsx), [AgendaSelectionModal.tsx](file:///e:/cleancontrol-fase-2/src/components/AgendaSelectionModal.tsx), [receiptGenerator.ts](file:///e:/cleancontrol-fase-2/src/utils/receiptGenerator.ts))**:
  - Garantido que tanto na aprovação total/parcial de orçamentos quanto no **Recibo em PDF**, o desconto nunca abata os valores de **Deslocamento** e **Taxa de Estacionamento**.

---

## [Versão 1.2.47] - 03/12/2026 às 11:29
### Campo Taxa de Estacionamento (Não Editável + Seleção) ao Lado de Deslocamento em Novo Orçamento
- **Taxa de Estacionamento Opcional em Novo Orçamento ([NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx))**:
  - Adicionado o card **`Taxa de Estacionamento`** diretamente ao lado de **`Deslocamento`** na barra de resumo/totais, mantendo os 5 blocos (`Subtotal Itens`, `Deslocamento`, `Taxa de Estacionamento`, `Desconto` e `Total do Pedido`) alinhados na mesma linha horizontal com altura fixa uniforme (`0,00px` de deslocamento visual).
  - Exibe o valor configurado em **Configurações → Regras de Negócio & Taxas (`Taxa de Estacionamento (R$)`)** em modo **somente leitura (não editável)** acompanhado de uma **caixinha de seleção (checkbox)** desmarcada por padrão.
  - Ao marcar a caixa, o valor da taxa é somado imediatamente ao **Total do Pedido** (e incluído na base de cálculo do desconto percentual), sendo salvo em `extra_fees` (`Taxa de Estacionamento`) e restaurado automaticamente ao editar o orçamento/serviço.
- **Detalhamento no Recibo PDF ([receiptGenerator.ts](file:///e:/cleancontrol-fase-2/src/utils/receiptGenerator.ts))**:
  - Quando incluída no pedido, a **`Taxa de Estacionamento`** passa a ser discriminada em linha própria no resumo financeiro do recibo em PDF.

---

## [Versão 1.2.46] - 03/12/2026 às 10:51
### Campo Valor por KM (Deslocamento) em Regras de Negócio & Taxas e Cálculo por KM Excedente
- **Novo Campo em Configurações → Regras de Negócio & Taxas ([Configuracoes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Configuracoes.tsx), [SettingsContext.tsx](file:///e:/cleancontrol-fase-2/src/contexts/SettingsContext.tsx), [index.ts](file:///e:/cleancontrol-fase-2/src/types/index.ts))**:
  - Adicionado o campo monetário **`Valor por KM (Deslocamento)`** (`travelPricePerKm`) posicionado logo após **`Raio Grátis (km)`**, persistido automaticamente no banco local.
- **Multiplicação pelos Quilômetros Excedentes ([calculators.ts](file:///e:/cleancontrol-fase-2/src/utils/calculators.ts), [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx), [receiptGenerator.ts](file:///e:/cleancontrol-fase-2/src/utils/receiptGenerator.ts))**:
  - Quando a distância entre o CEP da empresa e o CEP do cliente ultrapassar o **`Raio Grátis (km)`**, o valor sugerido de deslocamento passa a ser calculado automaticamente por **`(distância − Raio Grátis) × Valor por KM`** (ex.: 15,5 km com raio grátis de 10 km e R$ 4,00/km = `5,5 × 4,00 = R$ 22,00`).
  - Caso **`Valor por KM (Deslocamento)`** esteja zerado (`0,00`), o sistema utiliza a **`Taxa de Deslocamento (R$)`** fixa como alternativa.
  - Em **Novo Orçamento**, a sugestão continua aparecendo imediatamente ao selecionar o cliente no formato limpo (`km • R$ valor`), sem preencher automaticamente o campo **Deslocamento** e sem alterar o layout.

---

## [Versão 1.2.45] - 03/12/2026 às 10:28
### Exibição Imediata, Texto Limpo e Layout Fixo para Sugestão de Deslocamento em Novo Orçamento
- **Cálculo Síncrono Imediato ao Selecionar Cliente ([calculators.ts](file:///e:/cleancontrol-fase-2/src/utils/calculators.ts), [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx))**:
  - Adicionado `calculateTravelEstimateSync` para calcular e exibir imediatamente a sugestão de deslocamento no exato instante em que o cliente é selecionado, refinando em segundo plano caso coordenadas mais precisas estejam disponíveis.
- **Sem Preenchimento Automático do Campo Deslocamento**:
  - Removido o preenchimento automático do campo **Deslocamento** ao selecionar o cliente; o campo permanece em `0,00` para o operador decidir se deseja cobrar a taxa (podendo digitar ou clicar na sugestão para aplicar manualmente).
- **Layout 100% Estável (Zero Deslocamento Visual) e Mensagem Objetiva**:
  - Reservado espaço fixo logo acima do campo **Deslocamento** (`h-4`) para que a exibição ou ocultação da mensagem não altere a altura nem a posição do layout (`0,00px` de deslocamento).
  - Simplificado o texto da mensagem para exibir **somente a distância em km e o valor sugerido** (ex.: `15,5 km • R$ 20,00`), sem textos extras.

---

## [Versão 1.2.44] - 03/12/2026 às 10:12
### Aviso de Distância (km) e Valor Sugerido Acima do Campo Deslocamento em Novo Orçamento
- **Cálculo Real e Offline de Distância entre CEPs ([calculators.ts](file:///e:/cleancontrol-fase-2/src/utils/calculators.ts))**:
  - Implementado `calculateTravelEstimate` comparando o CEP do cliente com o **`CEP Base da Empresa`** frente ao **`Raio Grátis (km)`** e à **`Taxa de Deslocamento (R$)`** definidos em **Configurações**.
  - Resolve coordenadas geográficas via APIs públicas de CEP (BrasilAPI v2 + AwesomeAPI com cache em memória/`localStorage`) aplicando distância viária estimada, com fallback determinístico offline por faixa de CEP.
- **Mensagem Acima do Campo Deslocamento ([NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx))**:
  - Sempre que a distância calculada for maior que o **Raio Grátis (km)**, exibe automaticamente logo acima do campo **Deslocamento** a mensagem destacada com a **distância em km** (`Distância: XX,X km (> Y km)`) e o **valor sugerido** (`Sugerido: R$ XX,XX`), clicável para reaplicar o valor caso tenha sido alterado manualmente.
  - Quando o cliente está dentro do raio gratuito (ou ao trocar de cliente), a mensagem permanece oculta e o deslocamento é zerado automaticamente.

---

## [Versão 1.2.43] - 02/12/2026 às 23:15
### Cabeçalho Fixo e Rolagem Isolada nos Cards em Kanban de Tapetes
- **Cabeçalho 100% Fixo no Kanban de Tapetes**:
  - Em [Tapetes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Tapetes.tsx) e [index.css](file:///e:/cleancontrol-fase-2/src/index.css), o cabeçalho contendo **`Kanban de Tapetes`**, o subtítulo, a busca **`Buscar por cliente ou tapete...`**, **`Baixa Coletas`** e **`Baixa Entregas`** passou a ficar totalmente fixo no topo da área útil (`dx = 0px, dy = 0px`), nunca se movendo durante a rolagem vertical ou horizontal.
- **Rolagem Exclusiva nos Cards e Barra Horizontal Sempre Visível**:
  - Cada coluna do Kanban mantém seu título fixo no topo e rola verticalmente apenas a área dos cards (`overflow-y-auto`), enquanto a barra de rolagem horizontal (`14px`) das colunas permanece sempre visível na base da janela sem precisar rolar a página inteira até o final.

---

## [Versão 1.2.42] - 02/12/2026 às 23:05
### Padronização e Ampliação da Largura das Barras de Rolagem em Todo o Aplicativo
- **Barras de Rolagem Padronizadas (`14px`) e Mais Visíveis**:
  - Em [index.css](file:///e:/cleancontrol-fase-2/src/index.css), ampliada e padronizada globalmente a largura/altura de todas as barras de rolagem (verticais e horizontais, em páginas, tabelas, modais, listas suspensas e Kanban) de `8px` para **`14px`**, com trilho escuro bem definido, thumb arredondado de alto contraste (`min-width`/`min-height: 40px`) e destaque azul (`sky-400`) ao passar o mouse e arrastar.
  - Removidas as sobrescritas microscópicas (`4px`/`6px`) em [CRM.tsx](file:///e:/cleancontrol-fase-2/src/pages/CRM.tsx) e unificada a classe em [Ajuda.tsx](file:///e:/cleancontrol-fase-2/src/pages/Ajuda.tsx), garantindo a mesma largura confortável em 100% do aplicativo.
- **Retenção Automática dos Últimos 5 Instaladores (Original e Backup)**:
  - Atualizados [copy-installer.cjs](file:///e:/cleancontrol-fase-2/scripts/copy-installer.cjs) e [backup-project.cjs](file:///e:/cleancontrol-fase-2/scripts/backup-project.cjs) para que, a cada recompilação (`npm run dist` ou `npm run backup`), sejam mantidos automaticamente **apenas os 5 arquivos de versões mais recentes** (`CleanControl-Setup-*.exe`, ordenados por versão semântica) tanto na pasta original (`Versoescleancontrol/`) quanto na pasta de backup (`C:\copiaseg_clean_control\Versoescleancontrol\`), preservando sempre o `Historicodeversoescleancontrol.txt`.

---

## [Versão 1.2.41] - 02/12/2026 às 22:57
### Atualização Completa da Ajuda Interativa e Manual do Usuário
- **Ajuda / Manual Dentro do Aplicativo ([Ajuda.tsx](file:///e:/cleancontrol-fase-2/src/pages/Ajuda.tsx))**:
  - Reescrito e ampliado para **17 tópicos** (incluindo novos tópicos dedicados para **Tabela de Preços** e **Templates do WhatsApp**), cobrindo todas as evoluções até a versão `1.2.41`: barra lateral compacta, atalhos de teclado (`↓`, `↑`, `Enter`, `Esc`), CRM/Leads com `@` de redes sociais, Tabela de Preços em lista alfabética, Novo Orçamento em janela ampliada com cadastro automático na Tabela de Preços, `Metragem Total`, `Desconto (%)`, colunas `Serviço` e `Descrição do Tipo de Item` em Orçamentos, Fluxo de Tapetes exclusivo para tapetes, 7 colunas do Kanban de Tapetes, WhatsApp para Cliente ou Técnico e limpeza automática de `Conflito de Horário!`.
  - Corrigida a expressão regular de renderização de negrito (`**texto**`), eliminando asteriscos literais na tela, e adicionada busca sem acento com seleção automática do tópico filtrado.
- **Manual Documental ([MANUAL_DO_USUARIO.md](file:///e:/cleancontrol-fase-2/MANUAL_DO_USUARIO.md))**:
  - Sincronizado integralmente com todas as 17 seções atualizadas do aplicativo.

---

## [Versão 1.2.40] - 02/12/2026 às 22:48
### Remoção Automática da Mensagem "Conflito de Horário!" ao Reagendar para Horário Livre na Agenda
- **Recálculo Centralizado de Conflitos ([scheduleConflicts.ts](file:///e:/cleancontrol-fase-2/src/utils/scheduleConflicts.ts))**:
  - Criado motor único de verificação de sobreposição real de horários por técnico (`servicesHaveTimeConflict`, `computeConflictServiceIds` e `recalculateAllServiceConflicts`), normalizando durações e ignorando entregas, orçamentos, cancelados e concluídos.
- **Limpeza Automática em Tempo Real e no Banco**:
  - Em [ServiceCard.tsx](file:///e:/cleancontrol-fase-2/src/components/ServiceCard.tsx) (**Reagendar**), [useServices.ts](file:///e:/cleancontrol-fase-2/src/hooks/useServices.ts) (criação, edição, troca de técnico, cancelamento, conclusão e exclusão), [Agenda.tsx](file:///e:/cleancontrol-fase-2/src/pages/Agenda.tsx) (visões Dia, Semana e Mês), [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx) e [AgendaSelectionModal.tsx](file:///e:/cleancontrol-fase-2/src/components/AgendaSelectionModal.tsx), sempre que um agendamento com conflito é movido para um horário sem conflito (ou tem técnico alterado / é cancelado), a mensagem **`Conflito de Horário!`** desaparece imediatamente de **todos** os cards envolvidos e é limpa permanentemente no IndexedDB.

---

## [Versão 1.2.39] - 02/12/2026 às 21:46
### Fluxo de Tapetes Restrito Exclusivamente a Itens do Tipo Tapete
- **Regra Centralizada (`isTapeteItem`)**:
  - Criado o utilitário [itemRules.ts](file:///e:/cleancontrol-fase-2/src/utils/itemRules.ts) garantindo que **somente Tapetes** (`type === 'tapete'`) entrem no **Fluxo de Tapetes** (coleta, lavanderia, Kanban de Tapetes, baixa de rotas e entrega).
  - **Carpetes**, estofados, colchões, poltronas e demais itens passam a ser tratados exclusivamente como serviços executados no local — nunca coletados nem enviados para a fila de tapetes.
- **Aplicação em Toda a Jornada**:
  - **Cards da Agenda** ([ServiceCard.tsx](file:///e:/cleancontrol-fase-2/src/components/ServiceCard.tsx)): removido `carpete` da detecção de tapetes; cards de Carpete e outros itens não exibem o painel **Fluxo de Tapetes** e exibem o botão **`Finalizar`** (em vez de `Coletado`).
  - **Agenda, Rotas, Orçamentos, Kanban e Recibos**: aplicada a mesma regra em [Agenda.tsx](file:///e:/cleancontrol-fase-2/src/pages/Agenda.tsx), [Tapetes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Tapetes.tsx), [Orcamentos.tsx](file:///e:/cleancontrol-fase-2/src/pages/Orcamentos.tsx), [AgendaSelectionModal.tsx](file:///e:/cleancontrol-fase-2/src/components/AgendaSelectionModal.tsx), [BaixaRotasModal.tsx](file:///e:/cleancontrol-fase-2/src/components/BaixaRotasModal.tsx), [RotaCard.tsx](file:///e:/cleancontrol-fase-2/src/components/RotaCard.tsx) e [receiptGenerator.ts](file:///e:/cleancontrol-fase-2/src/utils/receiptGenerator.ts).

---

## [Versão 1.2.38] - 02/12/2026 às 21:33
### Nova Coluna "Descrição do Tipo de Item" na Tabela de Orçamentos
- **Exibição Alinhada Item a Item em Orçamentos**:
  - Em [Orcamentos.tsx](file:///e:/cleancontrol-fase-2/src/pages/Orcamentos.tsx), adicionada a coluna **`Descrição do Tipo de Item`** logo ao lado da coluna **`Serviço`** na tabela desktop (e também nos cartões mobile), exibindo todos os itens do orçamento empilhados verticalmente **um abaixo do outro**, alinhados linha a linha com seus respectivos **Tipos de Serviço**.
  - Resolve automaticamente o nome do item pela **Tabela de Preços** (para estofados/colchões/carpetes/novos itens cadastrados), o **Tecido** para itens de **Lavagem de Tapete** e nomes compatíveis para registros legados.
  - O campo **"Buscar orçamento..."** também passou a pesquisar pela **Descrição do Tipo de Item**.

---

## [Versão 1.2.37] - 02/12/2026 às 21:24
### Todos os Itens Empilhados Um Abaixo do Outro na Coluna "Serviço" em Orçamentos
- **Exibição Vertical Completa de Todos os Itens**:
  - Em [Orcamentos.tsx](file:///e:/cleancontrol-fase-2/src/pages/Orcamentos.tsx), quando um orçamento possui mais de um item, a coluna **`Serviço`** (tanto na tabela desktop quanto nos cartões mobile) agora exibe **todos** os itens do orçamento empilhados verticalmente **um abaixo do outro** (`flex-col`), sem omitir nem agrupar tipos repetidos.
  - Adicionado fallback automático para itens legados que não possuíam `service_type` salvo individualmente, garantindo correspondência exata entre a quantidade de itens do orçamento e os badges exibidos.

---

## [Versão 1.2.36] - 02/12/2026 às 21:17
### Coluna "Serviço" em Orçamentos Baseada no Campo "Tipo de Serviço *" dos Itens
- **Exibição Fiel na Tabela e Cartões Mobile de Orçamentos**:
  - Em [Orcamentos.tsx](file:///e:/cleancontrol-fase-2/src/pages/Orcamentos.tsx), a coluna **`Serviço`** da tabela de **Orçamentos** (e a visualização mobile) passou a exibir exatamente o(s) **`Tipo de Serviço *`** cadastrados nos itens de cada orçamento (como `Higienização`, `Impermeabilização`, `Lavagem`, `Limpeza`, `Lavagem de Tapete` ou tipos personalizados), em vez do tipo genérico legado do registro.
  - Quando o orçamento possui itens com mais de um **Tipo de Serviço**, todos os tipos distintos são exibidos como badges lado a lado (sem repetição).
  - O campo **"Buscar orçamento..."** também passou a pesquisar pelos nomes exibidos de **Tipo de Serviço** (ignorando acentos e maiúsculas/minúsculas).

---

## [Versão 1.2.35] - 02/12/2026 às 21:00
### Visualização em Lista (Tabela) na Tabela de Preços
- **Substituição de Cards por Lista Ordenada**:
  - Em [Configuracoes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Configuracoes.tsx), substituída a grade de cards pela visualização em **lista (tabela)** nas duas seções da aba **Tabela de Preços**:
    - **Cadastro de Tipos de Serviço e Itens**: exibe colunas **`Tipo de Serviço`**, **`Descrição do Tipo de Item`**, **`Forma de Valor`**, **`Valor`** e **`Ações`** (Editar/Excluir), ordenadas automaticamente em ordem alfabética (por Tipo de Serviço e Descrição do Item).
    - **Preços de Tapetes por Metro Quadrado (m²)**: exibe colunas **`Nome do Tecido`**, **`Forma de Valor`**, **`Valor / m²`** e **`Ações`** (Editar/Excluir), ordenadas em ordem alfabética.
  - A linha atualmente em edição recebe destaque visual azul e as ações permanecem alinhadas à direita para leitura rápida e compacta.

---

## [Versão 1.2.34] - 02/12/2026 às 20:53
### Cadastro Automático na Tabela de Preços ao Digitar Novo Tipo de Serviço ou Item em Novo Orçamento
- **Digitação Livre de Novos Valores no Seletor Buscável**:
  - Em [SearchableSelect.tsx](file:///e:/cleancontrol-fase-2/src/components/ui/SearchableSelect.tsx), adicionada a opção `allowCustomValue` com destaque visual (`+ Novo tipo de serviço`, `+ Novo item`, `+ Novo tecido de tapete`), preservando o texto digitado com `Enter`, `Tab` ou clique fora.
  - Em [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx), aplicada chave estável `_rowId` por item para garantir que a digitação contínua em **`Tipo de Serviço *`** e **`Descrição do Tipo de Item *`** nunca perca foco nem feche o menu suspenso.
- **Confirmação ao Salvar e Gravação Completa na Tabela de Preços**:
  - Ao clicar em **Salvar Novo Orçamento** (ou atualizar/agendar), o sistema detecta automaticamente qualquer **`Tipo de Serviço`**, **`Descrição do Tipo de Item`** ou **`Tecido de Tapete`** que ainda não exista na **Tabela de Preços** e exibe o modal de confirmação **"Cadastrar na Tabela de Preços?"**.
  - Ao confirmar (**"Sim, Cadastrar e Salvar"**), grava automaticamente **todos os campos compatíveis** na **Tabela de Preços** (`settings.serviceTypes` em ordem alfabética, `settings.itemTypePricing` com `serviceType`, `name`, `pricingMode` e `unitPrice` — mantendo Tapetes exclusivamente em `settings.rugPricing` com `name` e `pricePerSqm`), vinculando o item recém-criado ao orçamento salvo.
  - Também permite optar por **"Salvar Só o Orçamento"** (sem alterar a Tabela de Preços) ou **"Voltar"** para continuar editando.

---

## [Versão 1.2.33] - 02/12/2026 às 18:43
### Janela Ampliada em Novo Orçamento com Todos os Campos Iniciais Visíveis Sem Rolagem
- **Novo Tamanho de Modal `size="2xl"`**:
  - Em [Modal.tsx](file:///e:/cleancontrol-fase-2/src/components/ui/Modal.tsx), adicionado o tamanho **`2xl`** (`max-w-7xl` = `1280px` de largura e até `91vh` de altura útil), aplicado aos modais de **Novo Orçamento / Editar Orçamento** em [Orcamentos.tsx](file:///e:/cleancontrol-fase-2/src/pages/Orcamentos.tsx), [Agenda.tsx](file:///e:/cleancontrol-fase-2/src/pages/Agenda.tsx), [Dashboard.tsx](file:///e:/cleancontrol-fase-2/src/pages/Dashboard.tsx) e [Clientes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Clientes.tsx).
- **Distribuição Horizontal Otimizada em Novo Orçamento**:
  - Em [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx), **`Cliente`** e **`Observações (Opcional)`** passaram a ficar lado a lado no topo, e o resumo (**`Subtotal Itens`**, **`Deslocamento`**, **`Desconto (%)`** e **`Total do Pedido`**) foi unificado em uma única barra horizontal — deixando **todos os campos iniciais + totais + botões de ação** 100% visíveis sem rolagem já em telas `1280×720` e `1440×900`.
  - Conforme novos itens são adicionados (`+ Add Item`), apenas a lista **`Itens do Orçamento`** (`max-h-[44vh]`) rola internamente, mantendo topo, totais e botões sempre visíveis.

---

## [Versão 1.2.32] - 02/12/2026 às 18:31
### Campo "Desconto (%)" Sobre o Valor Total em Novo Orçamento
- **Desconto Percentual com Cálculo Ao Vivo**:
  - Em [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx) e [index.ts](file:///e:/cleancontrol-fase-2/src/types/index.ts), adicionado o campo **`Desconto (%)`** no resumo de **Novo Orçamento de Limpeza de Estofados**, aceitando percentuais inteiros ou decimais de `0%` a `100%` (com trava automática em `100%`).
  - Exibe ao lado em tempo real o valor abatido em reais (`- R$ X,XX`) e recalcula automaticamente o **`Total do Pedido`** sobre `(Subtotal Itens + Deslocamento)`.
  - Persiste tanto o valor descontado em reais (`discount`, garantindo total compatibilidade com Recibos, PDFs, Aprovação e Financeiro) quanto o percentual aplicado (`discount_percent`, preservado ao editar o orçamento).

---

## [Versão 1.2.31] - 02/12/2026 às 18:16
### Novo Campo "Metragem Total" em Itens com Forma de Valor por Metro Quadrado (m²)
- **Cálculo Visível de Largura × Comprimento**:
  - Em [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx), sempre que **`Forma de Valor`** estiver em **`Metro Quadrado (m²)`** (tanto em itens do catálogo quanto em **Lavagem de Tapete**), o card do item exibe automaticamente o campo **`Metragem Total`** alinhado na mesma linha ao lado de **`Larg.(m)`** e **`Comp.(m)`**, atualizando ao vivo a multiplicação `Largura × Comprimento` em `m²` (ex.: `2,5 × 3,5 = 8,75 m²`).
  - Quando **`Forma de Valor`** for **`Valor Unitário`**, o campo **`Metragem Total`** permanece oculto.

---

## [Versão 1.2.30] - 02/12/2026 às 17:40
### Campos "Tipo de Serviço *" e "Descrição do Tipo de Item *" Vazios por Padrão com Busca Digitável em Ordem Alfabética
- **Novo Componente `SearchableSelect`**:
  - Criado [SearchableSelect.tsx](file:///e:/cleancontrol-fase-2/src/components/ui/SearchableSelect.tsx), combobox pesquisável com ordenação alfabética automática (`pt-BR`), abertura da lista abaixo ao digitar ou pressionar **Seta para Baixo (`↓`)**, navegação por teclado (`↓`, `↑`, `Enter`, `Esc`), botão rápido de limpar (`×`) e renderização via Portal para nunca ser cortado pela rolagem do modal.
- **Padrão Vazio e Fluxo em Novo Orçamento**:
  - Em [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx), tanto o item inicial quanto novos itens de **`+ Add Item`** agora iniciam com **`Tipo de Serviço *`** e **`Descrição do Tipo de Item *`** vazios (nada pré-selecionado).
  - Ao escolher o **Tipo de Serviço**, o cursor avança automaticamente para **`Descrição do Tipo de Item *`** (mantido vazio para escolha do usuário), com todas as listas (**Tipos de Serviço**, **Itens do Catálogo** e **Tecidos de Tapete**) sempre em **ordem alfabética**.
  - Proteção contra envio acidental do formulário ao pressionar `Enter` dentro dos campos de texto/comboboxes (salvamento ocorre somente ao clicar no botão de salvar).

---

## [Versão 1.2.29] - 02/12/2026 às 17:15
### Texto Limpo no Campo "Descrição do Tipo de Item *" em Novo Orçamento
- **Remoção de Valor e Unidade Repetidos no Seletor**:
  - Em [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx), o seletor **`Descrição do Tipo de Item *`** (tanto para itens do catálogo quanto para tecidos em **Lavagem de Tapete**) agora exibe apenas o nome limpo do item/tecido, sem repetir `R$`, `(m²)`, `(Unitário)`, `/un` ou `/m²`, mantendo essas informações nos campos dedicados **`Forma de Valor`** e **`Valor Unitário` / `Valor / m²`** logo abaixo.

---

## [Versão 1.2.28] - 02/12/2026 às 16:54
### Seleção em Cascata em Novo Orçamento Baseada nos 4 Campos da Tabela de Preços
- **Espelhamento Direto do Cadastro de Tipos de Serviço e Itens**:
  - Em [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx), cada card dentro de **Itens do Orçamento** foi estruturado diretamente sobre os 4 campos da **Tabela de Preços**:
    1. **`Tipo de Serviço *`**: lista os tipos de serviço cadastrados em **Cadastro de Tipos de Serviço e Itens** + **`Lavagem de Tapete (Tapetes m²)`** (com identificador dedicado `lavagem_tapete`, sem colisão com o tipo `"Lavagem"`).
    2. **`Descrição do Tipo de Item *`**: filtrado automaticamente conforme o **Tipo de Serviço** escolhido (exibindo os itens daquela categoria ou os tecidos de **Preços de Tapetes por Metro Quadrado (m²)** quando selecionado **Lavagem de Tapete**).
    3. **`Forma de Valor`**: preenchido automaticamente da Tabela de Preços (`Valor Unitário` ou `Metro Quadrado (m²)`), alternando dinamicamente entre **`Qtd`** e **`Larg.(m)` / `Comp.(m)`**.
    4. **`Valor Unitário`** (ou **`Valor / m²`**): preenchido automaticamente da Tabela de Preços, editável no orçamento e recalculando **`Valor Final`** e **`Total do Pedido`** ao vivo.
- **Foco e Limpeza de Código**:
  - Ao clicar em **`+ Add Item`**, o foco é direcionado automaticamente para **`Tipo de Serviço *`** do novo card inserido no topo.

---

## [Versão 1.2.27] - 02/12/2026 às 14:18
### Correção: Exclusão de Qualquer Tipo de Serviço (Incluindo "Limpeza") na Tabela de Preços
- **Botão de Exclusão (`×`) Liberado para Todos os Tipos de Serviço**:
  - Em [Configuracoes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Configuracoes.tsx), removida a restrição `isUsedByCard` que ocultava o botão de exclusão do item `"Limpeza"` (e de qualquer outro tipo vinculado a cards) na lista suspensa de **`Tipo de Serviço *`**.
  - Corrigida a derivação de `savedServiceTypes` e `rawItemTypePricingList` (também em [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx)) usando `Array.isArray(...)` e sem re-injetar tipos antigos dos cards, garantindo que um **Tipo de Serviço** excluído (como `"Limpeza"`) permaneça removido mesmo após recarregar o aplicativo.

---

## [Versão 1.2.26] - 02/12/2026 às 13:38
### Campo "Tipo de Serviço" Digitável com Seta para Baixo e "Descrição do Tipo de Item" (Sem Tapetes) na Tabela de Preços
- **Novo Campo "Tipo de Serviço" (Digitável + Combobox com Seta para Baixo `↓`)**:
  - Em [Configuracoes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Configuracoes.tsx), [index.ts](file:///e:/cleancontrol-fase-2/src/types/index.ts) e [SettingsContext.tsx](file:///e:/cleancontrol-fase-2/src/contexts/SettingsContext.tsx), o antigo campo `"Tipo"` na aba **Tabela de Preços** foi renomeado para **`Tipo de Serviço`**, agora totalmente digitável (ex.: `Lavagem`, `Impermeabilização`, `Higienização`, `Limpeza` etc.) e com lista selecionável em ordem alfabética ao pressionar **Seta para Baixo (`↓`)** ou ao digitar.
  - Quando um novo **Tipo de Serviço** ainda não existe, ele é automaticamente gravado em `settings.serviceTypes` ao adicionar/salvar, ficando disponível para seleções futuras via `↓` ou digitação (com botão `×` na lista para remover tipos não utilizados).
- **Campo "Descrição do Tipo de Item" ao Lado e Exclusividade de Tapetes**:
  - Adicionado ao lado de **Tipo de Serviço** o campo **`Descrição do Tipo de Item`** (ex.: `Sofá 3 Lugares`, `Poltrona`, `Carpete`, `Colchão`), exibido nos cards junto ao selo do respectivo **Tipo de Serviço**.
  - Removido **Tapete** do cadastro de tipos/itens (inclusive com bloqueio e orientação caso tente cadastrar `Tapete` ali), mantendo **Tapetes** exclusivamente na seção **Preços de Tapetes por Metro Quadrado (m²)**.
- **Sincronização com Novo Orçamento de Limpeza de Estofados**:
  - Em [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx) e [receiptGenerator.ts](file:///e:/cleancontrol-fase-2/src/utils/receiptGenerator.ts), o campo **Item (Tabela de Preços)** exibe `Tipo de Serviço • Descrição do Item` e sincroniza automaticamente o **Tipo de Serviço** (incluindo tipos personalizados gravados) e o **Valor Final**, mantendo a opção **Tapete — Tabela de Tapetes (m²)** alimentada diretamente pela seção de tapetes.

---

## [Versão 1.2.25] - 02/12/2026 às 13:13
### Adição de Itens em Novo Orçamento de Limpeza de Estofados Orientada pela Tabela de Preços
- **Integração Completa com a Tabela de Preços**:
  - Em [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx) e [index.ts](file:///e:/cleancontrol-fase-2/src/types/index.ts), o primeiro item ao abrir o modal e cada novo item inserido via **`+ Add Item`** passam a ser inicializados diretamente a partir da **Tabela de Preços** (com foco automático no campo **Tipo (Tabela de Preços)**).
  - Novo cabeçalho em cada card de item exibindo `Item #N` e selo dinâmico com a forma de cobrança e o cálculo em tempo real (`Valor Unitário • R$ X/un × Qtd`, `Metro Quadrado (m²) • R$ X/m² • Y m²` ou `Tapete (m²) • Tecido • Y m²`).
- **Cálculo Ao Vivo para Unitário (com Quantidade) e Metro Quadrado (m²)**:
  - Campos **Tipo (Tabela de Preços)** e **Tipo de Serviço** ampliados lado a lado (`6 + 6` colunas) para leitura completa dos nomes e preços cadastrados.
  - Itens com **Valor Unitário** ganharam o campo **`Qtd`**, recalculando **`Valor Final = Qtd × Valor Unitário`** ao vivo, além do botão rápido **`Tabela`** para reaplicar o valor base caso editado manualmente.
  - Itens com **Metro Quadrado (m²)** e **Tapete** recalculam o **`Valor Final`** em tempo real durante a digitação de **`Larg.(m)`**, **`Comp.(m)`** ou troca de **Tecido**, limpando valores residuais ao trocar de tipo.
  - A **Descrição / Detalhes** tornou-se opcional no item: se deixada em branco, ao salvar o orçamento o sistema gera automaticamente a descrição a partir do tipo selecionado na Tabela de Preços (incluindo quantidade ou metragem).

---

## [Versão 1.2.24] - 02/12/2026 às 12:56
### Aprimoramento Visual e Distribuição de Espaço na Aba Tabela de Preços
- **Aproveitamento Total da Largura da Tela**:
  - Em [Configuracoes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Configuracoes.tsx), ampliado o container principal de `max-w-4xl` (`896px`) para `w-full max-w-[1600px]`, eliminando as margens vazias nas laterais da interface.
- **Cards Mais Visíveis e Sem Corte de Texto nas Duas Seções**:
  - Reestruturados os cards de **Cadastro de Tipos e Formas de Valor (Itens do Orçamento)** e **Preços de Tapetes por Metro Quadrado (m²)** em grade responsiva de até **3 colunas** (`grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4`) com layout em 2 faixas: título completo sem truncamento (`break-words`) + ações de editar/excluir no topo, e selo de cobrança + valor destacado com alto contraste (`text-sky-300` / `text-pink-400`) na base.
  - Cabeçalhos das seções ajustados para alto contraste no tema escuro com contadores em tempo real (`X tipos cadastrados` / `X tecidos cadastrados`), destaque visual do card em edição e rolagem suave para a própria seção ao editar um tecido de tapete.

---

## [Versão 1.2.23] - 02/12/2026 às 12:44
### Forma de Valor (Unitário ou Metro Quadrado m²) na Tabela de Preços e Orçamentos
- **Substituição de "Descrição" por "Forma de Valor"**:
  - Em [index.ts](file:///e:/cleancontrol-fase-2/src/types/index.ts), [SettingsContext.tsx](file:///e:/cleancontrol-fase-2/src/contexts/SettingsContext.tsx) e [Configuracoes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Configuracoes.tsx), o campo `"Descrição"` do cadastro de tipos na aba **Tabela de Preços** foi substituído pelo seletor **`Forma de Valor`**, com as opções **`Valor Unitário`** (`unitario`) e **`Metro Quadrado (m²)`** (`m2`).
  - O rótulo do campo de preço alterna dinamicamente entre **`Valor Unitário`** e **`Valor / m²`**, e os cartões exibem o selo da forma de cobrança com sufixo `/un` ou `/m²`.
- **Cálculo Automático em Itens do Orçamento**:
  - Em [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx):
    - Tipos com **Valor Unitário** preenchem automaticamente o **Valor Final** ao serem selecionados.
    - Tipos com **Metro Quadrado (m²)** exibem automaticamente os campos **`Larg.(m)`** e **`Comp.(m)`** alinhados ao **Valor Final**, calculando `Largura × Comprimento × Valor/m²` automaticamente.

---

## [Versão 1.2.22] - 02/12/2026 às 12:32
### Nova Aba "Tabela de Preços" e Cadastro de Tipos para Itens do Orçamento
- **Renomeação da Aba em Configurações**:
  - Em [Configuracoes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Configuracoes.tsx), a aba `"Tapetes & Preços"` foi renomeada para **`"Tabela de Preços"`**, mantendo intacta a seção existente de **Preços de Tapetes por Metro Quadrado (m²)**.
- **Cadastro de Tipos com Descrição e Valor Unitário**:
  - Criada a interface `ItemTypePricing` em [index.ts](file:///e:/cleancontrol-fase-2/src/types/index.ts) e o catálogo padrão `DEFAULT_ITEM_TYPE_PRICING` (`Estofado`, `Carpete`, `Tapete`, `Colchão`) em [SettingsContext.tsx](file:///e:/cleancontrol-fase-2/src/contexts/SettingsContext.tsx).
  - Adicionada em **Configurações → Tabela de Preços** a seção **Cadastro de Tipos e Valores Unitários (Itens do Orçamento)**, permitindo adicionar, editar e excluir tipos com **Tipo**, **Descrição** e **Valor Unitário (R$)**.
- **Integração Direta em Itens do Orçamento**:
  - Em [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx), o campo **Tipo** passou a listar dinamicamente os tipos cadastrados na **Tabela de Preços** (exibindo o valor unitário quando configurado).
  - Ao selecionar um tipo cadastrado, a **Descrição** e o **Valor Final** (e o botão **Sugerir**) são preenchidos automaticamente com os valores definidos na Tabela de Preços, mantendo o total do orçamento atualizado em tempo real.

---

## [Versão 1.2.21] - 02/12/2026 às 12:01
### Remoção da Opção "Coleta/Entrega" no Campo "Tipo de Serviço" do Orçamento
- **Lista de Tipos de Serviço Simplificada**:
  - Em [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx), removida a opção `"Coleta/Entrega"` do seletor **Tipo de Serviço** nos itens do orçamento, mantendo apenas **`Limpeza`**, **`Lavagem de Tapete`** e **`Impermeabilização (Blindagem)`** (preservando a compatibilidade interna com rotas logísticas já existentes na Agenda e Relatórios).

---

## [Versão 1.2.20] - 02/12/2026 às 11:54
### Campo "Tipo de Serviço" Sempre Visível ao Selecionar "Tapete" no Orçamento de Estofados
- **Persistência do Campo "Tipo de Serviço"**:
  - Corrigido o comportamento em [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx) onde selecionar `"Tapete"` no campo **Tipo** dentro de **Novo Orçamento de Limpeza de Estofados** ocultava o campo **Tipo de Serviço**.
  - Agora tanto **Tipo** quanto **Tipo de Serviço** permanecem fixos e selecionáveis na mesma posição ao alternar entre `Estofado`, `Carpete`, `Tapete` e `Colchão`.
- **Grade Proporcional em 2 Linhas para Tapete**:
  - Organizados os 6 campos de forma simétrica e alinhada borda a borda: 1ª linha com **Tipo**, **Tipo de Serviço** e **Tecido** (`3 + 4 + 5 = 12` colunas) e 2ª linha com **Larg.(m)**, **Comp.(m)** e **Valor Final** (`4 + 4 + 4 = 12` colunas).

---

## [Versão 1.2.19] - 02/12/2026 às 00:02
### Destaque Dinâmico e Sincronização do Fluxo de Tapetes no Card da Agenda Flow
- **Vínculo de Tapetes com Coleta em Outro Dia/Horário**:
  - Adicionado `linked_upholstery_service_id` na interface `Service` ([index.ts](file:///e:/cleancontrol-fase-2/src/types/index.ts)) e gravado automaticamente ao desmembrar orçamentos mistos em [Orcamentos.tsx](file:///e:/cleancontrol-fase-2/src/pages/Orcamentos.tsx) e [AgendaSelectionModal.tsx](file:///e:/cleancontrol-fase-2/src/components/AgendaSelectionModal.tsx).
  - Em [ServiceCard.tsx](file:///e:/cleancontrol-fase-2/src/components/ServiceCard.tsx), o painel **Fluxo de Tapetes** agora exibe também tapetes vinculados que serão coletados em outro dia ou horário (incluindo detecção compatível com pedidos já desmembrados anteriormente), sinalizados com a etiqueta **`Coleta em outro dia/horário`**.
- **Destaque Exclusivo do Status Atual e Sincronização com o Kanban de Tapetes**:
  - Incluídas todas as 7 etapas do Kanban (`Fila de Coleta`, `Já Coletado`, `Em Lavagem`, `Pronto / Seco`, `Entrega Agend.`, `Retorno`, `Entregue`) no **Fluxo de Tapetes** do card na Agenda Flow.
  - O status atual de cada tapete aparece em destaque visual forte (cor vibrante, brilho, anel e marcador), enquanto todos os demais permanecem desmarcados/opacos.
  - Sempre que um tapete é movido no **Kanban de Tapetes**, o card na Agenda Flow atualiza automaticamente em tempo real (`cleancontrol-db-updated`), destacando o novo status e desmarcando o anterior.

---

## [Versão 1.2.18] - 01/12/2026 às 22:38
### Novo Quadro "Já coletado" e Renomeação para "Fila de Coleta" no Kanban de Tapetes
- **Novas Colunas no Kanban de Tapetes**:
  - Em [Tapetes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Tapetes.tsx), o quadro `"Coletado / Fila"` foi renomeado para **`"Fila de Coleta"`** e foi adicionado o novo quadro **`"Já coletado"`** (`ja_coletado`) logo na sequência, antes de `"Em Lavagem"`.
  - Habilitado o arrastar e soltar entre todos os quadros (incluindo mover tapetes diretamente de `"Fila de Coleta"` para `"Já coletado"` e vice-versa).
- **Integração com o Fluxo de Coleta**:
  - Adicionado o status `'ja_coletado'` ao tipo `RugStatus` ([index.ts](file:///e:/cleancontrol-fase-2/src/types/index.ts)).
  - Atualizados [BaixaRotasModal.tsx](file:///e:/cleancontrol-fase-2/src/components/BaixaRotasModal.tsx), [Agenda.tsx](file:///e:/cleancontrol-fase-2/src/pages/Agenda.tsx) e [ServiceCard.tsx](file:///e:/cleancontrol-fase-2/src/components/ServiceCard.tsx) para refletir as etapas `"Fila de Coleta"` e `"Já Coletado"` ao dar baixa na coleta de tapetes.

---

## [Versão 1.2.17] - 01/12/2026 às 22:27
### Ordenação Alfabética dos Clientes na Seleção do Orçamento
- **Lista de Clientes em Ordem Alfabética (`pt-BR`)**:
  - Em [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx), a lista exibida no campo **Cliente** (tanto ao pressionar **Seta para Baixo (`↓`)** quanto ao filtrar digitando) agora é ordenada em ordem alfabética (`localeCompare(..., 'pt-BR', { sensitivity: 'base', numeric: true })`), respeitando acentuação e sequência numérica natural.

---

## [Versão 1.2.16] - 01/12/2026 às 13:12
### Lista Completa de Clientes com Seta para Baixo (`↓`) no Campo "Cliente" do Orçamento
- **Abertura da Lista Completa via Teclado (`↓`)**:
  - Em [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx), ao pressionar a tecla **Seta para Baixo (`↓`)** no campo **Cliente**, é exibida a lista completa de clientes ativos para seleção imediata.
  - Adicionada navegação completa pelo teclado (`↓` / `↑` para percorrer os clientes com rolagem automática, `Enter` para selecionar o cliente destacado sem enviar o formulário, `Esc` ou clique fora para fechar a lista).
  - Caso o usuário apenas digite sem pressionar `↓`, o filtro instantâneo por nome, telefone ou `@` continua funcionando exatamente como antes.

---

## [Versão 1.2.15] - 01/12/2026 às 13:02
### Foco Automático no Campo "Cliente" ao Abrir Novo Orçamento
- **Foco Imediato na Busca de Cliente**:
  - Em [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx), ao abrir a tela de **Novo Orçamento de Limpeza de Estofados** (ou ao clicar em **Trocar** cliente), o cursor já é posicionado automaticamente no campo **Cliente** (`Buscar cliente por nome ou telefone...`), permitindo iniciar a busca pelo teclado imediatamente sem precisar clicar no campo.
  - Adicionado suporte seguro para buscar clientes também pelo `@` (`social_handle`) e proteção contra telefone vazio na busca de clientes do orçamento.

---

## [Versão 1.2.14] - 01/12/2026 às 12:05
### Ajuste de Largura Compacta da Barra Lateral de Navegação
- **Barra Lateral Ajustada ao Limite Exato dos Itens (`186px`)**:
  - Em [AppLayout.tsx](file:///e:/cleancontrol-fase-2/src/components/layout/AppLayout.tsx), a largura da barra lateral de navegação (de **Dashboard** até **Configurações**) e o recuo correspondente do conteúdo principal (`lg:ml-*`) foram reduzidos de `280px` para **`186px`** (ganho de `94px` de área útil na tela).
  - Ajustado apenas o preenchimento horizontal interno do menu (`p-2`, `px-2`, `gap-1.5`) com `whitespace-nowrap`, mantendo **inalterados** o tamanho da fonte (`text-xs`) e o tamanho dos ícones (`20px`), sem quebra de linha nem cortes mesmo nos itens mais longos (`Ajuda / Manual` e `Configurações`) no estado ativo/hover.

---

## [Versão 1.2.13] - 01/12/2026 às 11:53
### Exibição do Item Selecionado em Retrabalho na Mensagem WhatsApp para Técnico
- **Substituição de `#ID` pelo Nome do Item no Retrabalho**:
  - Em [RetrabalhoModal.tsx](file:///e:/cleancontrol-fase-2/src/components/RetrabalhoModal.tsx), as observações gravadas ao criar um retrabalho passaram a registrar o(s) nome(s) do(s) item(ns) selecionado(s) (ex: `RETRABALHO — Item(ns): Sofá 3 Lugares. Motivo: ...`) em vez do código interno `#1`.
  - Em [whatsapp.ts](file:///e:/cleancontrol-fase-2/src/utils/whatsapp.ts), o formatador de `{observacoes_servico}` agora identifica serviços de retrabalho (inclusive retrabalhos antigos já gravados com `serviço #1`) e substitui automaticamente a referência numérica pela descrição clara `RETRABALHO — Item(ns): <item selecionado> | Motivo: <motivo>`, eliminando `#1` da mensagem enviada ao técnico na Agenda.

---

## [Versão 1.2.12] - 01/12/2026 às 11:28
### Deduplicação de Templates do WhatsApp, Modelos para Técnico e Opção Cliente/Técnico na Agenda
- **Eliminação de Modelos Duplicados no WhatsApp**:
  - Criado o módulo [whatsappTemplates.ts](file:///e:/cleancontrol-fase-2/src/utils/whatsappTemplates.ts) com trava contra execução concorrente (`syncAndDeduplicateWhatsAppTemplates`), corrigindo a causa de duplicação na inicialização em [SettingsContext.tsx](file:///e:/cleancontrol-fase-2/src/contexts/SettingsContext.tsx) e removendo automaticamente quaisquer modelos duplicados já existentes no banco local (IndexedDB).
  - Adicionada validação em [Configuracoes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Configuracoes.tsx) impedindo salvar dois modelos com o mesmo nome para o mesmo destinatário.
- **Templates para Envio de Serviço ao Técnico**:
  - Adicionado o campo `recipient?: 'cliente' | 'tecnico'` em `WhatsAppTemplate` ([index.ts](file:///e:/cleancontrol-fase-2/src/types/index.ts)) e criados 3 modelos padrão dedicados ao técnico: **`Ordem de Serviço (Técnico)`**, **`Lembrete de Atendimento (Técnico)`** e **`Rota de Coleta / Entrega (Técnico)`**.
  - Em **Configurações → Templates do WhatsApp** ([Configuracoes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Configuracoes.tsx)), adicionados filtro (`Todos`, `Cliente`, `Técnico`), badges por destinatário, seletor de destinatário no editor e novas tags inteligentes em [whatsapp.ts](file:///e:/cleancontrol-fase-2/src/utils/whatsapp.ts) (`{telefone_cliente}`, `{link_maps}`, `{forma_pagamento}`, `{observacoes_acesso}`, `{observacoes_servico}`).
- **Agenda — Botão WhatsApp com Opção para Cliente ou Técnico**:
  - No modal de envio [WhatsAppModal.tsx](file:///e:/cleancontrol-fase-2/src/components/WhatsAppModal.tsx) aberto pelo botão WhatsApp/Chat da **Agenda**, adicionado seletor destacado **Enviar Mensagem Para: Cliente / Técnico**.
  - Ao escolher **Cliente**, mantém o fluxo existente com modelos de cliente e envio para o telefone do cliente.
  - Ao escolher **Técnico**, seleciona automaticamente o técnico designado (permitindo trocar entre os membros ativos da equipe), filtra para os modelos de técnico, preenche todos os dados completos do atendimento (data, hora, cliente, contato, endereço, link do Google Maps, itens, valor, forma de pagamento e observações) e envia diretamente para o WhatsApp do técnico.

---

## [Versão 1.2.11] - 01/12/2026 às 10:27
### Inclusão de Novo Item no Topo com Foco Automático em Orçamentos
- **Novo Item Adicionado Acima dos Existentes**:
  - Em [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx), o botão **`+ Add Item`** passou a utilizar `prepend` (em vez de `append`), inserindo o novo item sempre no topo da lista de **Itens do Orçamento** e deslocando os itens já preenchidos para baixo sem perda de dados.
- **Rolagem para o Topo e Foco Automático no Primeiro Campo**:
  - Ao adicionar um novo item, a lista rola automaticamente para o topo e posiciona o cursor diretamente no primeiro campo do novo item (`items.0.description`, ou `items.0.fabric_type` no modo tapetes / `items.0.type` quando aplicável), permitindo iniciar a digitação imediatamente sem cliques extras.
  - Adicionado `type="button"` explícito ao botão de remover item para evitar acionamentos acidentais do formulário.

---

## [Versão 1.2.10] - 01/12/2026 às 09:59
### Correção do Seletor "Tipo" em Itens do Orçamento (Limpeza de Estofados)
- **Seletor "Tipo" Sempre Visível no Modal de Estofados**:
  - Corrigido o comportamento em [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx) onde selecionar `"Tapete"` no campo **Tipo** dentro de **Novo Orçamento de Limpeza de Estofados** ocultava o próprio seletor **Tipo**, impedindo o usuário de alterar novamente o tipo do item.
  - Agora o seletor **Tipo** permanece sempre visível e editável fora do modo exclusivo de lavagem de tapetes (`!isTapeteMode`), permitindo alternar livremente entre `Estofado`, `Carpete`, `Tapete` e `Colchão`.
- **Alinhamento Proporcional da Grade**:
  - Ajustadas as proporções da grade de 12 colunas (`Tipo`, `Tecido`, `Larg.(m)`, `Comp.(m)` e `Valor Final`) para manter todos os campos perfeitamente alinhados na mesma linha sem sobreposição quando `Tapete` está selecionado.

---

## [Versão 1.2.9] - 01/12/2026 às 09:42
### Importação do "@" (Redes Sociais) do Lead no Cadastro de Novo Cliente
- **Campo "@" nos Leads e CRM**:
  - Adicionado o campo `social_handle` (`@ do Lead (Redes Sociais)`) na tipagem `Lead` ([index.ts](file:///e:/cleancontrol-fase-2/src/types/index.ts)), no modal global de cadastro rápido ([NovoLeadModal.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoLeadModal.tsx)) e no modal de criação/edição do CRM ([CRM.tsx](file:///e:/cleancontrol-fase-2/src/pages/CRM.tsx)).
  - Exibição do `@` diretamente nos cards do Kanban do CRM e suporte a busca por `@` no filtro do CRM.
- **Importação Automática do "@" em Novo Cliente**:
  - No seletor `"Importar de Lead"` em [Clientes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Clientes.tsx) e [ClienteFormModal.tsx](file:///e:/cleancontrol-fase-2/src/components/clientes/ClienteModals/ClienteFormModal.tsx), ao selecionar um lead, o sistema agora preenche automaticamente o campo `@ do Cliente (Redes Sociais)` (`social_handle`) com o `@` do lead (incluindo fallback inteligente para detectar `@perfil` na origem ou observações de leads antigos).
  - As opções do seletor `"Importar de Lead"` agora também exibem o `@` do lead junto ao nome/telefone para facilitar a identificação.

---

## [Versão 1.2.8] - 30/11/2026 às 16:05
### Redirecionamento Automático para o CRM após Cadastrar Lead
- **Navegação Imediata para o CRM**:
  - No componente [NovoLeadModal.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoLeadModal.tsx) e em [AppLayout.tsx](file:///e:/cleancontrol-fase-2/src/components/layout/AppLayout.tsx), adicionada a ação de redirecionamento automático para a rota `/crm` logo após o lead ser cadastrado e confirmado com sucesso.
  - O usuário visualiza imediatamente o novo lead posicionado no Kanban do CRM (na coluna `"Novo Contato"`), permitindo dar continuidade ao fluxo de atendimento, negociação ou conversão com máxima agilidade.

---

## [Versão 1.2.7] - 30/11/2026 às 15:45
### Substituição do Botão "Novo Orçamento" por "Novo Lead" no Cabeçalho Fixo
- **Substituição do Botão de Ação Rápida no Cabeçalho**:
  - No cabeçalho fixo superior da aplicação ([AppLayout.tsx](file:///e:/cleancontrol-fase-2/src/components/layout/AppLayout.tsx)), o botão `"Novo Orçamento"` foi substituído pelo botão **`"Novo Lead"`**.
  - O novo botão adota a identidade visual rosa/pink do módulo de CRM (`bg-pink-600 hover:bg-pink-500 shadow-pink-600/30`), com ícone `+` e texto responsivo (`"Novo Lead"` em telas grandes e `"Lead"` em telas compactas).
  - Disponível tanto na versão desktop quanto na versão móvel/tablet do cabeçalho.
- **Criação do Modal Global de Novo Lead**:
  - Criado o componente [NovoLeadModal.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoLeadModal.tsx), permitindo registrar novos leads a partir de qualquer tela do sistema sem sair do contexto atual.
  - Formulário completo com validação de nome, máscara de telefone/WhatsApp, origem, valor estimado, status do funil, observações e aba expansível para dados adicionais (endereço, CEP, preferências, limite de confiança).
  - Integração direta com `useLeads()` e sincronização em tempo real do banco de dados local.

---

## [Versão 1.2.6] - 30/11/2026 às 15:30
### Exibição de Data e Hora em Tempo Real no Cabeçalho Fixo Superior
- **Novo Widget de Data e Hora em Tempo Real no Cabeçalho Fixo**:
  - Implementado widget com relógio em tempo real (atualizado a cada segundo) no cabeçalho fixo superior da aplicação ([AppLayout.tsx](file:///e:/cleancontrol-fase-2/src/components/layout/AppLayout.tsx)).
  - Como o cabeçalho é fixo (`sticky top-0 z-50`), a data e hora atual permanecem visíveis em qualquer tela (Dashboard, Agenda, Clientes, Orçamentos, Financeiro, etc.).
- **Destaque Visual Elegante e Diferenciado para Data e Hora**:
  - **Destaque da Data**: Cartão em pílula azul celeste com degradê suave (`from-sky-500/20 to-blue-600/15 border-sky-400/40 text-sky-200`), ícone de Calendário (`Calendar`) e formatação em português (ex: `"Segunda, 30 de nov"` / `"Segunda, 30 de novembro"`).
  - **Destaque da Hora**: Cartão em pílula âmbar/dourada brilhante (`from-amber-500/20 to-orange-500/15 border-amber-400/50 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.25)]`), ícone de relógio pulsante (`Clock animate-pulse`), tipografia monoespaçada em negrito (`font-mono font-black`) e segundos em tempo real (`HH:mm:ss`).
- **Harmonização Responsiva de Layout**:
  - Adicionado `whitespace-nowrap shrink-0` nos cartões de data e hora para evitar quebras de linha indesejadas.
  - Ajustadas as larguras responsivas dos botões e do campo de pesquisa de cliente para garantir encaixe perfeito sem sobreposições ou cortes em resoluções desde telas compactas até monitores ultrawide.

---

## [Versão 1.2.5] - 30/11/2026 às 15:10
### Inclusão de Campo "@" (Redes Sociais) e Telefone Opcional no Cadastro de Clientes
- **Novo Campo "@ do Cliente (Redes Sociais)"**:
  - Adicionado o campo `"@ do Cliente (Redes Sociais)"` com ícone `@` ([Clientes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Clientes.tsx) e [ClienteFormModal.tsx](file:///e:/cleancontrol-fase-2/src/components/clientes/ClienteModals/ClienteFormModal.tsx)), permitindo cadastrar o usuário do Instagram ou redes sociais do cliente.
  - O campo `"Nome Completo *"` passou a ocupar a linha superior inteira (`md:col-span-2`), permitindo que `"WhatsApp / Telefone"` e `"@ do Cliente (Redes Sociais)"` fiquem lado a lado de forma simétrica e alinhada (`h-[48px]`).
  - O `@` do cliente agora é exibido com destaque nos cards da base de clientes e na tabela avançada de clientes.
- **Tornar "WhatsApp / Telefone" Opcional**:
  - Removida a obrigatoriedade do campo `"WhatsApp / Telefone"` no esquema de validação Zod e removido o asterisco (`*`) do rótulo, permitindo cadastrar clientes cujo primeiro contato se dá exclusivamente por redes sociais.

---

## [Versão 1.2.4] - 30/11/2026 às 11:35
### Integração de Pesquisa de CEP no Google no Cadastro de Clientes
- **Abertura do Google com Pesquisa de CEP**:
  - No modal de Novo Cliente / Edição de Cliente ([Clientes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Clientes.tsx) e [ClienteFormModal.tsx](file:///e:/cleancontrol-fase-2/src/components/clientes/ClienteModals/ClienteFormModal.tsx)):
    - Ao clicar no botão `"Buscar"` no campo de CEP, o sistema abre diretamente o Google em uma nova aba com a pesquisa do CEP na barra de busca (`https://www.google.com/search?q=CEP+...`), permitindo ao usuário localizar o CEP de forma rápida e prática na web.
    - Se o campo de CEP estiver em branco, abre a pesquisa do Google já com o termo `"pesquisa de CEP"` (ou endereço/bairro preenchidos) na barra de busca.
    - Mantido o preenchimento automático em tempo real no formulário via ViaCEP quando 8 dígitos são digitados.

---

## [Versão 1.2.3] - 30/11/2026 às 10:40
### Harmonização e Alinhamento dos Campos de Endereço no Cadastro de Clientes
- **Alinhamento e Proporção do Campo "Tipo de Imóvel" em Relação a "Estado (UF)"**:
  - No modal de Novo Cliente / Edição de Cliente ([Clientes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Clientes.tsx) e [ClienteFormModal.tsx](file:///e:/cleancontrol-fase-2/src/components/clientes/ClienteModals/ClienteFormModal.tsx)):
    - Os campos `"Estado (UF)"` e `"Tipo de Imóvel"` foram organizados em grade simétrica de 2 colunas (`grid-cols-2`), garantindo exata paridade de largura (50/50 na coluna direita do formulário) e eliminando a desproporção onde `"Tipo de Imóvel"` ocupava mais de 3x a largura de `"Estado (UF)"`.
    - `"Cidade"` passou a ocupar a coluna esquerda completa (`w-full`), alinhada com `"CEP"` e `"Observações de Acesso"`.
    - Equalizada a altura dos controles para `48px` (`h-[48px]`), com centralização vertical das opções do `<select>` e alinhamento milimétrico das bordas superior e inferior.
- **Alinhamento do Botão "Google Maps" em Relação ao Campo "Complemento"**:
  - Padronizada a altura do botão `"Google Maps"` para `48px` (`h-[48px]`), removido o deslocamento vertical legado (`sm:mt-1.5`) e unificado o espaçamento do rótulo (`h-5 flex items-center`).
  - O botão agora fica perfeitamente nivelado e alinhado na horizontal e vertical com os campos `"Complemento"`, `"Número"` e `"Rua / Logradouro"`.

---

## [Versão 1.2.2] - 30/11/2026 às 10:25
### Harmonização e Alinhamento do Campo "Limite de Confiança" no Cadastro de Clientes
- **Ajuste de Proporção, Altura e Largura do Campo**:
  - No modal de Novo Cliente / Edição de Cliente ([Clientes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Clientes.tsx) e [ClienteFormModal.tsx](file:///e:/cleancontrol-fase-2/src/components/clientes/ClienteModals/ClienteFormModal.tsx)):
    - Corrigida a desproporção visual do campo `"Limite de Confiança"` em relação a `"Forma de Pagamento Preferida"`.
    - Unificada a altura dos dois campos para `54px` (`h-[54px]`) e tipografia para `text-sm font-bold italic`, garantindo alinhamento e largura equilibrada no grid de 2 colunas.
    - Equalizada a altura dos rótulos (`h-5 flex items-center`) mantendo o ícone de ajuda perfeitamente centralizado sem desalinhar a linha de base dos controles.
    - Padronizados os estilos de fundo, borda e cantos arredondados (`rounded-2xl border-white/20 bg-white dark:bg-slate-800/80`).

---

## [Versão 1.2.1] - 28/11/2026 às 17:18
### Correção de Layout nos Cards da Base de Clientes
- **Eliminação de Sobreposição entre Data "Desde" e Botões de Ação**:
  - Ajustado o rodapé dos cards na tela de Clientes Database ([Clientes.tsx](file:///e:/cleancontrol-fase-2/src/pages/Clientes.tsx)):
    - A informação de cadastro (`"Desde <mês/ano>"`) foi posicionada em uma linha própria com espaçamento dedicado acima dos botões, eliminando completamente a colisão visual onde o texto passava por baixo do botão `"🧾 Gerar Novo Orçamento"`.
    - Os botões `"🧾 Gerar Novo Orçamento"` e `"Histórico"` foram organizados em linha com flexibilidade proporcional e dimensionamento seguro, garantindo que fiquem 100% contidos dentro dos limites do card, sem extravasamentos ou cortes em qualquer largura de tela.

---

## [Versão 1.2.0] - 28/11/2026 às 17:07
### Otimização do Armazenamento de Cópias de Segurança
- **Retenção Exclusiva da Última Versão do Instalador no Backup**:
  - Ajustado o script de cópia de segurança (`scripts/backup-project.cjs`) para manter no diretório `C:\copiaseg_clean_control\Versoescleancontrol` exclusivamente a versão mais recente do instalador e o histórico de auditoria (`Historicodeversoescleancontrol.txt`), descartando instaladores de versões anteriores na pasta de backup para economizar espaço em disco.
  - Excluídas pastas de instaladores redundantes e arquivos pesados na cópia espelho do projeto (`/XD dist-installer release Versoescleancontrol`), evitando duplicações desnecessárias.

---

## [Versão 1.1.9] - 28/11/2026 às 16:56
### Harmonização e Ajustes Visuais no Modal de Novo Orçamento
- **Ajuste no Rótulo do Cliente**:
  - Removido o asterisco do rótulo do cliente no modal de orçamento, passando a exibir estritamente `"Cliente"`.
- **Destaque em "Itens do Orçamento"**:
  - Modificada a cor da fonte do título `"Itens do Orçamento"` para branco puro (`text-white`), garantindo contraste nítido e legibilidade com o tema do sistema.
- **Alinhamento e Proporcionalidade dos Campos de Itens**:
  - Redesenhada a grade dos itens de serviço em uma proporção responsiva de 12 colunas (3-4-2-3):
    - **Tipo** (coluna com largura adequada para tipos de estofados/itens).
    - **Tipo de Serviço** (coluna expandida para comportar nomes longos como Impermeabilização/Blindagem sem quebra ou cortes).
    - **Botão Sugerir** (botão de ação proporcional, compacto e com a mesma altura padrão `h-8`).
    - **Valor Final** (campo monetário perfeitamente alinhado na mesma linha de base).
  - Padronizadas as alturas dos 4 controles para `h-8` (32px) e unificados os cabeçalhos/rótulos (`h-4 leading-4`), eliminando desníveis verticais entre caixas de seleção, botões e campos numéricos.

---

## [Versão 1.1.8] - 28/11/2026 às 16:42
### Ajuste no Campo de Busca da Barra Superior
- **Atualização do Placeholder de Busca Global**:
  - Alterado o texto indicador (*placeholder*) do campo de busca na barra superior fixa de `"Pesquisar..."` para `"Pesquisa de cliente"`, tornando a finalidade do campo mais clara, intuitiva e direta para a equipe.

---

## [Versão 1.1.7] - 28/11/2026 às 01:37
### Correção de Validação de Conflito de Horário na Edição de Pedidos
- **Tratamento Adequado de Alteração de Pedido vs Novo Agendamento**:
  - Ao editar um serviço já agendado, o salvamento destina-se exclusivamente a registrar alterações do pedido (itens, observações, valores, etc.), não se tratando de um novo agendamento concorrente no mesmo horário.
  - O sistema agora verifica se a data/hora permaneceu mantida (`!isChangingDate`): quando a data e hora não são alteradas, o conflito de horário não é reavaliado e permanece desativado (`has_conflict: false`), eliminando o falso alerta de "Conflito de Horário!" no card do cliente.
  - Correção na comparação de identificadores de serviço (`Number(s.id) !== Number(initialService.id)`), impedindo que o próprio serviço em edição seja interpretado como conflitante consigo mesmo.

---

## [Versão 1.1.6] - 28/11/2026 às 01:27
### Correção no Salvamento e Edição de Pedidos / Serviços
- **Resolução da Falha no Botão "Atualizar Serviço" ao Editar Pedido Existente**:
  - Identificada e corrigida a causa raiz pela qual o botão de salvar ("🔄 Atualizar Serviço") não executava o salvamento em pedidos existentes na Agenda: validação nativa de restrição do navegador (HTML5 Constraint Validation) bloqueava silenciosamente campos de data/hora ocultos com valor anterior à data atual (`min=today`), impedindo a submissão do formulário.
  - Adicionado o atributo `noValidate` no elemento `<form>` em [NovoOrcamento.tsx](file:///e:/cleancontrol-fase-2/src/components/NovoOrcamento.tsx) para evitar bloqueios silenciosos nativos do browser.
  - Implementada renderização condicional clara para serviços agendados existentes: exibe o painel visual destacado **"Agendamento Mantido"** com o botão **"Alterar"** para ajuste opcional de data/hora (sem manter inputs ocultos no DOM com regras de data mínima restritivas).
  - Normalizada a tipagem e coerção numérica de `client_id`, valores e dados dos itens no schema do formulário, assegurando submissão ágil, segura e com feedback instantâneo (toast verde de confirmação e persistência imediata no banco).

---

## [Versão 1.1.5] - 28/11/2026 às 01:06
### Otimização da Cópia de Segurança e Backup de Instaladores
- **Backup da Pasta `Versoescleancontrol` em `C:\copiaseg_clean_control`**:
  - A pasta raiz `Versoescleancontrol` (contendo todos os instaladores `.exe` e o histórico de auditoria) agora é sincronizada e mantida em `C:\copiaseg_clean_control\Versoescleancontrol` automaticamente a cada compilação.
- **Substituição da Cópia Existente em Vez de Criação de Novas Pastas**:
  - Em vez de acumular pastas adicionais a cada compilação, o sistema agora atualiza e substitui a pasta existente via espelhamento (`robocopy /MIR`), mantendo sempre a versão mais recente com nome atualizado (`DD-MM-YYYY_HHhMMmSSs_vX.X.X`) e economizando espaço em disco.

---

## [Versão 1.1.4] - 28/11/2026 às 00:58
### Aprimoramento da Nomenclatura das Cópias de Segurança
- **Inclusão da Versão no Nome da Pasta de Backup**:
  - Atualizado o script [backup-project.cjs](file:///e:/cleancontrol-fase-2/scripts/backup-project.cjs) para incluir dinamicamente a versão correspondente da última compilação do instalador no nome da pasta de destino em `C:\copiaseg_clean_control`.
  - Padrão de nomenclatura agora segue: `DD-MM-YYYY_HHhMMmSSs_vX.X.X` (exemplo: `28-11-2026_00h58m12s_v1.1.4`).
  - Identificação imediata e rastreabilidade total de qual versão compilada deu origem àquele snapshot do projeto.

---

## [Versão 1.1.3] - 28/11/2026 às 00:35
### Rotina Automática de Cópia de Segurança (Backup)
- **Backup Automático a Cada Compilação do Instalador**:
  - Implementado o script automatizado [backup-project.cjs](file:///e:/cleancontrol-fase-2/scripts/backup-project.cjs), acionado automaticamente pelo pipeline de compilação (`npm run dist`).
  - Criação da pasta raiz de segurança em `C:\copiaseg_clean_control`.
  - Para cada compilação/atualização, uma nova pasta é gerada contendo o dia, a data e a hora exata da operação (formato `DD-MM-YYYY_HHhMMmSSs`).
  - Cópia integral de todo o conteúdo da pasta principal do projeto (`cleancontrol-fase-2`) para dentro da pasta com carimbo de data e hora, utilizando `robocopy` multi-thread para máxima velocidade e integridade.
  - Disponibilizado o comando independente `npm run backup` para disparar a cópia de segurança a qualquer momento sob demanda.

---

## [Versão 1.1.2] - 28/11/2026 às 00:20
### Simplificação de Recibos
- **Remoção de Texto Redundante em Recibos Prévios**:
  - Removido o bloco "Discriminação dos Serviços" e seu parágrafo explicativo dos recibos não concluídos/prévios (em tela e no PDF).
  - Mantido exclusivamente o quadro de **Garantia Técnica** na lateral esquerda, proporcionando um leiaute mais limpo, direto e profissional.

---

## [Versão 1.1.1] - 28/11/2026 às 00:04
### Correções e Melhorias
- **Soma e Discriminação Efetiva do Deslocamento em Todos os Recibos**:
  - Corrigido o cálculo de deslocamento nos recibos (tanto no modal de visualização em tela quanto no documento PDF vetorial gerado).
  - Integrado o cálculo automático de deslocamento por CEP do cliente vs. CEP base da empresa (`calculateTravelFee`) como fallback dinâmico para serviços e orçamentos onde a taxa não havia sido previamente gravada no array de taxas extras.
  - Assegurado que quando o campo deslocamento for maior que zero, o valor é discriminado como linha adicional (`Deslocamento: + R$ XX,XX`) e **somado rigorosamente ao VALOR TOTAL / VALOR TOTAL PAGO** (`subtotal - desconto + deslocamento + outras_taxas`).
  - Atualizado o fluxo de aprovação de orçamentos na Agenda para preservar integralmente as taxas de deslocamento e extras ao converter em agendamento.
  - Persistência explícita do campo `travel_fee` no modelo de dados do serviço (`Service`) no IndexedDB.
- **Repositório Central de Instaladores (`Versoescleancontrol/`)**:
  - Criada a pasta `Versoescleancontrol/` na raiz do projeto reunindo todos os executáveis de instalação gerados até o momento (da v1.0.0 à v1.1.1).
  - Configurado script automatizado de pós-build (`scripts/copy-installer.cjs`) para copiar automaticamente as novas versões geradas e sincronizar o histórico para esta pasta.

---

## [Versão 1.1.0] - 27/11/2026 às 23:39
### Adições e Melhorias
- **Deslocamento no Recibo**: Se o orçamento ou serviço possuir taxa de deslocamento maior que zero, o valor agora é discriminado no resumo (`Deslocamento: + R$ XX,XX`) e somado ao valor total do documento.
- **Discriminação de Serviços**: Para recibos emitidos antes da conclusão, a caixa de quitação foi substituída por "Discriminação dos Serviços", assegurando que nenhuma declaração de quitação conste indevidamente.

---

## [Versão 1.0.9] - 27/11/2026 às 23:28
### Ajustes de Texto e Layout
- **Rótulo da Forma de Pagamento no Recibo**: O texto do campo foi ajustado de `"Forma:"` para `"Forma de pagamento :"`, seguido pelo traço contínuo para preenchimento manual à caneta quando entregue em mãos ao cliente.

---

## [Versão 1.0.8] - 27/11/2026 às 23:21
### Melhorias de Negócio
- **Emissão de Recibo Prévio (Serviço Não Concluído)**:
  - No campo da forma de pagamento, é exibido um traço para preenchimento manual à mão.
  - Removido o texto `"Não especificado"` quando a forma ainda não foi definida.
  - Removidas todas as menções a `"Quitado"`, `"✓ QUITADO"` e `"PAGO / QUITADO"`.
  - Caixa de destaque alterada de `"VALOR TOTAL PAGO"` para `"VALOR TOTAL"`.
  - Cabeçalho ajustado para `"Recibo de Prestação de Serviço"` e datas para `"Data de Emissão"`.

---

## [Versão 1.0.7] - 27/11/2026 às 23:11
### Segurança e Auditoria
- **Histórico de Auditoria 100% Somente Leitura**:
  - Removido o campo editável de atendente (`Seu Nome de Atendente`) da tela de histórico de auditoria do serviço.
  - Desativados links e cliques que permitiam alterar ou navegar para telas de edição a partir da consulta de auditoria.
  - A tela agora funciona exclusivamente como registro histórico imutável para consulta e conformidade.

---

## [Versão 1.0.6] - 27/11/2026 às 23:00
### Novas Funcionalidades
- **Botão Recibo na Aba de Orçamentos**:
  - Incluído o botão `"Recibo"` posicionado exatamente entre os botões `"Editar"` e `"Aprovar"`, tanto na tabela do computador (desktop) quanto nos cartões para celular (mobile).
  - Permite visualizar, imprimir, baixar em PDF e compartilhar o recibo de prestação do orçamento diretamente da listagem de orçamentos.

---

## [Versão 1.0.5] - 27/11/2026 às 22:44
### Correções e Melhorias de Interface
- **Menu Compartilhar no Recibo**: O botão do WhatsApp no recibo passou a se chamar `"Compartilhar"`, abrindo um menu com múltiplas opções (WhatsApp com PDF, WhatsApp texto, Baixar PDF, Compartilhamento do Sistema, Copiar Mensagem e E-mail).
- **Correção Ortográfica**: Corrigido o texto do botão de `"RETRABA-LHO"` para `"RETRABALHO"`.
- **Contraste em Configurações**: A fonte da "Nota sobre privacidade" em Configurações foi definida para a cor branca, garantindo legibilidade perfeita.
- **Ajuste dos Cards da Dashboard**: Ajustada a tipografia e espaçamento dos cards de métricas (Faturamento, Em Aberto, Orçamentos, Concluídos, Serviços Hoje e Itens em Falta) para que todos os textos caibam perfeitamente sem transbordar para fora.

---

## [Versão 1.0.4] - 27/11/2026 às 22:31
### Simplificação de Fluxo
- **Modal Finalizar Serviço na Agenda**: Removido o bloco redundante `"Visualizar Recibo em PDF / Pré-visualizar, imprimir ou enviar via WhatsApp"`, tornando a finalização do serviço mais direta e limpa.

---

## [Versão 1.0.3] - 27/11/2026 às 22:26
### Ajustes de Apresentação
- **Dia de Conclusão no Recibo**: No campo "Dia de Conclusão", foi removida a exibição de horário, mantendo exclusivamente a data no formato dia/mês/ano (`dd/MM/yyyy`).

---

## [Versão 1.0.2] - 27/11/2026 às 15:35
### Funcionalidade de Simulação
- **Simulação com Dados da Empresa**: A ferramenta "Simular 1 Mês" foi aprimorada para preencher automaticamente as informações cadastrais da própria empresa (Nome, CNPJ, Telefones, Endereço, etc.), permitindo testar o sistema completo com dados realistas.

---

## [Versão 1.0.1] - 27/11/2026 às 13:40
### Cadastro e Configurações
- **Separação de Telefones**: Em Configurações, o campo único de telefone foi desmembrado em dois campos independentes: um para o **Telefone Comercial** e outro para o **WhatsApp Comercial**, com validações e máscaras próprias.

---

## [Versão 1.0.0] - 26/11/2026 às 11:48
### Lançamento Inicial
- Sistema completo CleanControl para gestão de higienização e serviços:
  - Painel Dashboard com indicadores operacionais e financeiros.
  - Agenda interativa com visualização mensal, semanal e diária.
  - Módulo completo de Orçamentos com conversão em agendamento.
  - Módulo de Clientes com histórico completo de atendimentos.
  - Módulo Financeiro (Faturamento, Despesas, Relatórios DRE e Comissões).
  - Controle de Estoque com ponto de pedido e alertas.
  - Controle de Equipe, Gestão de Tapetes e Lavanderia.
  - Registro de Auditoria e Logs de Operações.
  - Armazenamento 100% local no dispositivo (IndexedDB / SQLite no desktop).
  - Pacote de instalação Desktop Windows (instalador executável `.exe`).
