import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Client, Service } from '../../types';
import { useSettings } from '../../contexts/SettingsContext';
import {
  computeBudgetFinancialSummary,
  formatBudgetShareMessage,
  generateBudgetPDFDoc,
  getBudgetItemDetailLines,
} from '../../utils/budgetGenerator';
import { getItemServiceTypeLabel, getServiceTypeLabel } from '../../utils/receiptGenerator';
import { formatCurrency, formatPhone, getClientAddressFields } from '../../utils/formatters';
import { getWhatsAppLink } from '../../utils/whatsapp';
import {
  Printer,
  Download,
  MessageSquare,
  CheckCircle2,
  X,
  FileText,
  Share2,
  ChevronDown,
  Copy,
  Mail,
  Smartphone,
  Send,
  CalendarClock,
  Instagram,
  Globe,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from '../../lib/utils';

interface OrcamentoPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  budget: Service | null;
  client: Client | null;
  onBudgetSent?: (budget: Service) => void | Promise<void>;
}

export function OrcamentoPreviewModal({
  isOpen,
  onClose,
  budget,
  client,
  onBudgetSent,
}: OrcamentoPreviewModalProps) {
  const { settings } = useSettings();
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [shareBanner, setShareBanner] = useState<{ title: string; description: string } | null>(null);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);

  if (!isOpen || !budget || !client) return null;

  const companyName = (settings?.companyName && settings.companyName.trim()) || 'Nossa Empresa';
  const companySlogan =
    settings?.companySlogan !== undefined ? settings.companySlogan : 'Higienização e Limpeza Especializada';
  const summary = computeBudgetFinancialSummary(budget, client, settings);
  const serviceTypeLabel = getServiceTypeLabel(budget.type, budget.items);
  const shareMessage = formatBudgetShareMessage(budget, client, settings);

  const safeClientName = (client.name || 'Cliente').toLowerCase().replace(/[^a-z0-9]/gi, '_');
  const safeCompany = companyName.toLowerCase().replace(/[^a-z0-9]/gi, '_');
  const pdfFileName = `Orcamento_${safeCompany}_${summary.budgetNumber}_${safeClientName}.pdf`;

  const canUseNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const copyTextToClipboard = async (text: string): Promise<boolean> => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      return true;
    } catch {
      return false;
    }
  };

  const handleDownloadPdf = async () => {
    setIsGeneratingPdf(true);
    try {
      const doc = await generateBudgetPDFDoc(budget, client, settings);
      doc.save(pdfFileName);
      await onBudgetSent?.(budget);
      toast.success('PDF do orçamento baixado!');
    } catch (err) {
      console.error('Erro ao gerar PDF do orçamento:', err);
      toast.error('Erro ao gerar o PDF do orçamento.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handlePrint = async () => {
    setIsPrinting(true);
    try {
      const doc = await generateBudgetPDFDoc(budget, client, settings);
      doc.autoPrint();
      await onBudgetSent?.(budget);
      const blobUrl = URL.createObjectURL(doc.output('blob'));
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.src = blobUrl;
      document.body.appendChild(iframe);
      iframe.onload = () => {
        setTimeout(() => {
          iframe.focus();
          iframe.contentWindow?.print();
          setTimeout(() => {
            if (document.body.contains(iframe)) document.body.removeChild(iframe);
            URL.revokeObjectURL(blobUrl);
          }, 60000);
        }, 200);
      };
    } catch (err) {
      console.error('Erro ao imprimir orçamento:', err);
      toast.error('Erro ao preparar impressão.');
    } finally {
      setIsPrinting(false);
    }
  };

  const handleSendWhatsAppWithPdf = async () => {
    setIsGeneratingPdf(true);
    try {
      const doc = await generateBudgetPDFDoc(budget, client, settings);
      const blob = doc.output('blob');
      const file = new File([blob], pdfFileName, { type: 'application/pdf' });

      if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            title: `Orçamento #${summary.budgetNumber} - ${companyName}`,
            text: shareMessage,
            files: [file],
          });
          await onBudgetSent?.(budget);
          return;
        } catch (shareErr) {
          if ((shareErr as Error)?.name === 'AbortError') return;
        }
      }

      doc.save(pdfFileName);
      const link = getWhatsAppLink(client.phone, encodeURIComponent(shareMessage));
      if (!link) {
        toast.error('Este cliente não possui telefone/WhatsApp cadastrado.');
        return;
      }
      window.open(link, '_blank');
      await onBudgetSent?.(budget);
      setShareBanner({
        title: 'PDF do Orçamento Baixado & WhatsApp Aberto!',
        description:
          'A conversa foi aberta com o orçamento detalhado pronto. Se desejar enviar o arquivo em PDF também, basta arrastar o arquivo baixado para a conversa (ou clicar no clipe 📎).',
      });
    } catch (err) {
      console.error('Erro ao preparar envio no WhatsApp:', err);
      toast.error('Erro ao preparar envio do orçamento.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleSendWhatsAppTextOnly = async () => {
    const link = getWhatsAppLink(client.phone, encodeURIComponent(shareMessage));
    if (!link) {
      toast.error('Este cliente não possui telefone/WhatsApp cadastrado.');
      return;
    }
    window.open(link, '_blank');
    await onBudgetSent?.(budget);
  };

  const handleCopyMessage = async () => {
    const ok = await copyTextToClipboard(shareMessage);
    if (ok) {
      await onBudgetSent?.(budget);
      toast.success('Texto completo do orçamento copiado! Cole em qualquer aplicativo.');
    } else {
      toast.error('Não foi possível copiar o texto do orçamento.');
    }
  };

  const handleSendEmail = async () => {
    const subject = encodeURIComponent(`Proposta de Orçamento #${summary.budgetNumber} - ${companyName}`);
    const body = encodeURIComponent(shareMessage);
    const emailTo = client.email ? encodeURIComponent(client.email) : '';
    window.open(`mailto:${emailTo}?subject=${subject}&body=${body}`, '_blank');
    await onBudgetSent?.(budget);
    setShareBanner({
      title: 'Cliente de E-mail Aberto com o Orçamento Detalhado!',
      description:
        'O assunto e o corpo do e-mail foram preenchidos automaticamente. Caso deseje anexar também o arquivo em PDF, clique em "Baixar PDF" acima e anexe-o à mensagem.',
    });
  };

  const handleSendInstagram = async () => {
    await copyTextToClipboard(shareMessage);
    const cleanHandle = (client.social_handle || '').trim().replace(/^@/, '');
    const url = cleanHandle
      ? `https://www.instagram.com/${encodeURIComponent(cleanHandle)}/`
      : 'https://www.instagram.com/direct/inbox/';
    window.open(url, '_blank');
    await onBudgetSent?.(budget);
    toast.success('Orçamento copiado! Cole (Ctrl+V) no Instagram Direct.');
    setShareBanner({
      title: 'Orçamento Copiado & Instagram Aberto!',
      description: cleanHandle
        ? `O orçamento detalhado foi copiado e o perfil @${cleanHandle} foi aberto. Basta clicar em "Enviar mensagem" e colar (Ctrl+V).`
        : 'O orçamento detalhado foi copiado para a área de transferência. Basta escolher o cliente no Instagram Direct e colar (Ctrl+V).',
    });
  };

  const handleSendFacebook = async () => {
    await copyTextToClipboard(shareMessage);
    window.open('https://www.messenger.com/', '_blank');
    await onBudgetSent?.(budget);
    toast.success('Orçamento copiado! Cole (Ctrl+V) no Facebook / Messenger.');
    setShareBanner({
      title: 'Orçamento Copiado & Facebook Messenger Aberto!',
      description:
        'O orçamento detalhado foi copiado para a área de transferência. Basta escolher a conversa no Facebook / Messenger e colar (Ctrl+V).',
    });
  };

  const handleNativeShare = async () => {
    setIsGeneratingPdf(true);
    try {
      const doc = await generateBudgetPDFDoc(budget, client, settings);
      const blob = doc.output('blob');
      const file = new File([blob], pdfFileName, { type: 'application/pdf' });

      if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Orçamento #${summary.budgetNumber} - ${companyName}`,
          text: shareMessage,
          files: [file],
        });
        await onBudgetSent?.(budget);
      } else if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: `Orçamento #${summary.budgetNumber} - ${companyName}`,
          text: shareMessage,
        });
        await onBudgetSent?.(budget);
      } else {
        await copyTextToClipboard(shareMessage);
        doc.save(pdfFileName);
        await onBudgetSent?.(budget);
        toast.success('PDF baixado e texto copiado para compartilhar em qualquer aplicativo!');
      }
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        console.error('Erro ao compartilhar orçamento:', err);
      }
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Pré-visualização e Envio de Orçamento"
      size="xl"
    >
      <div className="flex flex-col space-y-4 max-h-[85vh] overflow-y-auto pr-1 custom-scrollbar">
        {/* Barra Superior de Ações */}
        <div className="bg-slate-800/90 backdrop-blur-md p-3.5 sm:p-4 rounded-2xl border border-white/10 flex flex-wrap items-center justify-between gap-3 shadow-md sticky top-0 z-20">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-600/30 text-sky-400 flex items-center justify-center font-bold">
              <Send size={18} />
            </div>
            <div>
              <p className="text-xs font-black uppercase text-white tracking-wider flex items-center gap-1.5 flex-wrap">
                Orçamento #{summary.budgetNumber}
                <span className="text-[10px] bg-sky-500/20 text-sky-300 border border-sky-500/30 px-2 py-0.5 rounded-full font-bold">
                  {serviceTypeLabel}
                </span>
              </p>
              <p className="text-[11px] text-slate-400 font-medium">
                {companyName} • Emitido em {summary.createdDateStr} • Válido até {summary.expiresDateStr}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handlePrint}
              disabled={isPrinting}
              data-testid="budget-preview-print-btn"
              className="bg-white/10 hover:bg-white/20 text-white border-white/20 font-bold text-xs h-9 px-3 gap-1.5"
            >
              <Printer size={15} />
              <span>{isPrinting ? 'Preparando...' : 'Imprimir'}</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownloadPdf}
              disabled={isGeneratingPdf}
              data-testid="budget-preview-download-pdf-btn"
              className="bg-white/10 hover:bg-white/20 text-white border-white/20 font-bold text-xs h-9 px-3 gap-1.5"
            >
              <Download size={15} />
              <span>{isGeneratingPdf ? 'Gerando...' : 'Baixar PDF'}</span>
            </Button>

            {/* Menu Compartilhar Multi-Canal */}
            <div className="relative inline-block">
              {shareMenuOpen && (
                <div
                  className="fixed inset-0 z-40 cursor-default"
                  onClick={() => setShareMenuOpen(false)}
                />
              )}

              <Button
                type="button"
                size="sm"
                data-testid="budget-share-dropdown-btn"
                onClick={() => setShareMenuOpen((prev) => !prev)}
                disabled={isGeneratingPdf}
                className="bg-sky-600 hover:bg-sky-500 text-white font-black text-xs h-9 px-3.5 gap-2 shadow-lg shadow-sky-600/30 active:scale-95 transition-all z-40 relative"
              >
                <Share2 size={15} />
                <span>Compartilhar</span>
                <ChevronDown
                  size={14}
                  className={cn('transition-transform duration-200', shareMenuOpen && 'rotate-180')}
                />
              </Button>

              {shareMenuOpen && (
                <div
                  data-testid="budget-share-menu"
                  className="absolute right-0 top-full mt-2 w-80 bg-slate-900/95 backdrop-blur-xl border border-slate-700/80 rounded-2xl shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-150"
                >
                  <div className="px-3 py-2 border-b border-white/10 mb-1 flex items-center justify-between">
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Enviar Orçamento Por
                    </p>
                    <span className="text-[10px] text-sky-400 font-bold">#{summary.budgetNumber}</span>
                  </div>

                  <div className="space-y-1 max-h-[60vh] overflow-y-auto custom-scrollbar pr-0.5">
                    {/* WhatsApp com PDF */}
                    <button
                      type="button"
                      data-testid="budget-share-whatsapp-pdf"
                      onClick={() => {
                        setShareMenuOpen(false);
                        handleSendWhatsAppWithPdf();
                      }}
                      className="w-full text-left p-2.5 rounded-xl hover:bg-white/10 transition-colors flex items-start gap-3 group cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                        <MessageSquare size={16} />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white flex items-center gap-1.5">
                          WhatsApp (Enviar PDF)
                          <span className="text-[9px] bg-emerald-500/30 text-emerald-300 px-1.5 py-0.5 rounded font-black uppercase">
                            Recomendado
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                          Baixa o PDF padrão e abre o WhatsApp com o orçamento detalhado
                        </p>
                      </div>
                    </button>

                    {/* WhatsApp Texto */}
                    <button
                      type="button"
                      data-testid="budget-share-whatsapp-text"
                      onClick={() => {
                        setShareMenuOpen(false);
                        handleSendWhatsAppTextOnly();
                      }}
                      className="w-full text-left p-2.5 rounded-xl hover:bg-white/10 transition-colors flex items-start gap-3 group cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-lg bg-teal-500/20 text-teal-400 flex items-center justify-center shrink-0 mt-0.5">
                        <Smartphone size={16} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-white">WhatsApp (Apenas Mensagem)</p>
                        <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                          Abre a conversa diretamente com o resumo detalhado por item
                        </p>
                      </div>
                    </button>

                    {/* Enviar por E-mail */}
                    <button
                      type="button"
                      data-testid="budget-share-email"
                      onClick={() => {
                        setShareMenuOpen(false);
                        handleSendEmail();
                      }}
                      className="w-full text-left p-2.5 rounded-xl hover:bg-white/10 transition-colors flex items-start gap-3 group cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                        <Mail size={16} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-white">Enviar por E-mail</p>
                        <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                          Abre seu aplicativo de e-mail com o orçamento completo preenchido
                        </p>
                      </div>
                    </button>

                    {/* Instagram Direct */}
                    <button
                      type="button"
                      data-testid="budget-share-instagram"
                      onClick={() => {
                        setShareMenuOpen(false);
                        handleSendInstagram();
                      }}
                      className="w-full text-left p-2.5 rounded-xl hover:bg-white/10 transition-colors flex items-start gap-3 group cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-lg bg-pink-500/20 text-pink-400 flex items-center justify-center shrink-0 mt-0.5">
                        <Instagram size={16} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-white">Instagram / Direct</p>
                        <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                          Copia o orçamento detalhado e abre o Instagram para colar na conversa
                        </p>
                      </div>
                    </button>

                    {/* Facebook / Messenger */}
                    <button
                      type="button"
                      data-testid="budget-share-facebook"
                      onClick={() => {
                        setShareMenuOpen(false);
                        handleSendFacebook();
                      }}
                      className="w-full text-left p-2.5 rounded-xl hover:bg-white/10 transition-colors flex items-start gap-3 group cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                        <Globe size={16} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-white">Facebook / Messenger</p>
                        <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                          Copia o orçamento detalhado e abre o Messenger para envio rápido
                        </p>
                      </div>
                    </button>

                    {/* Copiar Texto */}
                    <button
                      type="button"
                      data-testid="budget-share-copy"
                      onClick={() => {
                        setShareMenuOpen(false);
                        handleCopyMessage();
                      }}
                      className="w-full text-left p-2.5 rounded-xl hover:bg-white/10 transition-colors flex items-start gap-3 group cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center shrink-0 mt-0.5">
                        <Copy size={16} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-white">Copiar Texto Completo</p>
                        <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                          Copia todos os itens e valores para colar em qualquer outro canal
                        </p>
                      </div>
                    </button>

                    {/* Compartilhamento do Sistema / Outros Apps */}
                    <button
                      type="button"
                      data-testid="budget-share-system"
                      onClick={() => {
                        setShareMenuOpen(false);
                        handleNativeShare();
                      }}
                      className="w-full text-left p-2.5 rounded-xl hover:bg-white/10 transition-colors flex items-start gap-3 group cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0 mt-0.5">
                        <Share2 size={16} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-white">
                          {canUseNativeShare ? 'Outros Aplicativos (Sistema)' : 'Exportar PDF + Copiar Texto'}
                        </p>
                        <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                          {canUseNativeShare
                            ? 'Compartilhar via menu do sistema (Telegram, E-mail, Redes Sociais, etc.)'
                            : 'Baixa o PDF e copia o texto para compartilhar em qualquer aplicativo'}
                        </p>
                      </div>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Banner de orientação após envio */}
        {shareBanner && (
          <div className="bg-sky-950/80 border border-sky-500/50 p-4 rounded-xl text-sky-200 text-xs flex items-start gap-3 shadow-lg animate-in fade-in duration-200">
            <CheckCircle2 size={20} className="text-sky-400 shrink-0 mt-0.5" />
            <div className="flex-1 space-y-1">
              <p className="font-black text-white text-xs uppercase tracking-wide">{shareBanner.title}</p>
              <p className="text-[11px] text-sky-200 leading-relaxed">{shareBanner.description}</p>
            </div>
            <button
              type="button"
              onClick={() => setShareBanner(null)}
              className="text-sky-400 hover:text-white p-1 cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* ======================================================== */}
        {/* DOCUMENTO: PROPOSTA DE ORÇAMENTO (PADRÃO DO SISTEMA A4)  */}
        {/* ======================================================== */}
        <div className="bg-slate-200 dark:bg-slate-900/60 p-2 sm:p-5 rounded-2xl flex justify-center">
          <div
            id="budget-sheet"
            data-testid="budget-preview-sheet"
            className="bg-white text-slate-800 w-full max-w-2xl rounded-xl shadow-2xl p-6 sm:p-9 border border-slate-300 relative select-text"
            style={{ fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}
          >
            {/* Faixa decorativa superior */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-blue-900 rounded-t-xl" />

            {/* Cabeçalho da Empresa */}
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pb-5 border-b border-slate-200">
              <div className="flex items-center gap-3.5">
                {settings.logoUrl ? (
                  <img
                    src={settings.logoUrl}
                    alt="Logo"
                    className="w-14 h-14 object-contain rounded-lg border border-slate-200 p-1 bg-white"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-blue-900 text-white flex items-center justify-center font-black text-xl shadow-inner">
                    {companyName.substring(0, 2).toUpperCase()}
                  </div>
                )}
                <div>
                  <h1 className="text-xl sm:text-2xl font-black text-blue-900 tracking-tight leading-tight">
                    {companyName}
                  </h1>
                  {companySlogan && (
                    <p className="text-xs text-slate-500 font-semibold mb-1">{companySlogan}</p>
                  )}
                  <div className="space-y-0.5 text-xs text-slate-700">
                    <p className="leading-snug">
                      <strong className="text-slate-900">CNPJ / CPF da Empresa: </strong>
                      <span className="font-mono text-slate-800 font-semibold">
                        {settings.companyCnpj || 'Não informado'}
                      </span>
                    </p>
                    <p className="leading-snug">
                      <strong className="text-slate-900">Telefone Comercial: </strong>
                      <span className="text-slate-800 font-semibold">
                        {settings.companyPhone ? formatPhone(settings.companyPhone) : 'Não informado'}
                      </span>
                    </p>
                    <p className="leading-snug">
                      <strong className="text-slate-900">WhatsApp Comercial: </strong>
                      <span className="text-slate-800 font-semibold">
                        {settings.companyWhatsapp
                          ? formatPhone(settings.companyWhatsapp)
                          : settings.companyPhone
                            ? formatPhone(settings.companyPhone)
                            : 'Não informado'}
                      </span>
                    </p>
                    {settings.companyEmail && (
                      <p className="leading-snug text-slate-500 text-[11px]">
                        <strong className="text-slate-700">E-mail: </strong>
                        <span>{settings.companyEmail}</span>
                      </p>
                    )}
                    {settings.companyAddress && (
                      <p className="leading-snug text-slate-500 text-[11px]">
                        <strong className="text-slate-700">Endereço: </strong>
                        <span>{settings.companyAddress}</span>
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Box de Identificação do Orçamento */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-right self-stretch sm:self-auto min-w-[195px] shadow-xs">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">
                  PROPOSTA DE ORÇAMENTO
                </span>
                <span className="text-base sm:text-lg font-black text-sky-600 block my-0.5 tracking-tight">
                  #{summary.budgetNumber}
                </span>
                <p className="text-[11px] text-slate-600 font-medium">
                  Emissão: <strong>{summary.createdDateStr}</strong> às {summary.createdTimeStr}
                </p>
                <div
                  className={cn(
                    'mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black border',
                    summary.isExpired
                      ? 'bg-red-50 text-red-700 border-red-200'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  )}
                >
                  <CalendarClock size={11} />
                  <span>
                    {summary.isExpired ? `Expirado em ${summary.expiresDateStr}` : `Válido até ${summary.expiresDateStr}`}
                  </span>
                </div>
              </div>
            </div>

            {/* Dados do Cliente */}
            <div className="mt-5 bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs space-y-2">
              <div className="text-[10px] font-black uppercase text-blue-900 tracking-wider mb-1 border-b border-slate-200 pb-1">
                Dados do Cliente
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700">
                <div>
                  <span className="font-bold text-slate-900">Cliente: </span>
                  <span className="font-semibold">{client.name}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-900">Telefone: </span>
                  <span>{client.phone ? formatPhone(client.phone) : 'Não informado'}</span>
                </div>
                {client.cpf_cnpj && (
                  <div>
                    <span className="font-bold text-slate-900">CPF/CNPJ: </span>
                    <span className="font-mono">{client.cpf_cnpj}</span>
                  </div>
                )}
                {client.email && (
                  <div>
                    <span className="font-bold text-slate-900">E-mail: </span>
                    <span>{client.email}</span>
                  </div>
                )}
                {client.social_handle && (
                  <div>
                    <span className="font-bold text-slate-900">Rede Social: </span>
                    <span className="text-sky-700 font-semibold">{client.social_handle}</span>
                  </div>
                )}
                <div className="sm:col-span-2 pt-2 mt-1 border-t border-slate-200/80" data-testid="budget-address-fields">
                  {(() => {
                    const addressFields = getClientAddressFields(client);
                    if (addressFields.length === 0) {
                      return (
                        <div>
                          <span className="font-bold text-slate-900">Endereço: </span>
                          <span>Conforme cadastro do cliente</span>
                        </div>
                      );
                    }
                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5">
                        {addressFields.map((field) => (
                          <div key={field.key} data-testid={`budget-addr-${field.key}`}>
                            <span className="font-bold text-slate-900">{field.label}: </span>
                            <span>{field.value}</span>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
                {client.access_notes && (
                  <div className="sm:col-span-2">
                    <span className="font-bold text-slate-900">Observações de Acesso: </span>
                    <span className="text-slate-600">{client.access_notes}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Detalhamento Completo por Item */}
            <div className="mt-5">
              <div className="flex justify-between items-center mb-2">
                <h2 className="text-xs font-black uppercase text-blue-900 tracking-wider">
                  Detalhamento dos Serviços Orçados
                </h2>
                <span className="text-[11px] font-bold text-slate-500">
                  {budget.items.length} {budget.items.length === 1 ? 'item' : 'itens'}
                </span>
              </div>
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-blue-900 text-white font-bold text-[11px]">
                      <th className="py-2.5 px-3 w-8 text-center">#</th>
                      <th className="py-2.5 px-3">Tipo de Serviço</th>
                      <th className="py-2.5 px-3">Descrição / Detalhes do Item</th>
                      <th className="py-2.5 px-3 text-right">Valor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-700">
                    {budget.items && budget.items.length > 0 ? (
                      budget.items.map((item, idx) => {
                        const detailLines = getBudgetItemDetailLines(item);
                        return (
                          <tr key={item.id || idx} className="hover:bg-slate-50/50">
                            <td className="py-2.5 px-3 text-center font-bold text-slate-400 align-top">
                              {String(idx + 1).padStart(2, '0')}
                            </td>
                            <td className="py-2.5 px-3 align-top">
                              <span className="inline-block font-bold text-blue-900 bg-blue-50 border border-blue-200/80 px-2 py-0.5 rounded text-[10px] uppercase tracking-wide whitespace-nowrap">
                                {getItemServiceTypeLabel(item, budget.type)}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 align-top">
                              <span className="font-bold text-slate-900 block">
                                {item.description || item.type || 'Item'}
                              </span>
                              {detailLines.length > 0 && (
                                <div className="mt-1 space-y-0.5">
                                  {detailLines.map((line, lIdx) => (
                                    <span key={lIdx} className="block text-[11px] text-slate-500 leading-snug">
                                      • {line}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right font-black text-slate-900 whitespace-nowrap align-top">
                              R$ {formatCurrency(item.price)}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td className="py-2.5 px-3 text-center font-bold text-slate-400">01</td>
                        <td className="py-2.5 px-3">
                          <span className="inline-block font-bold text-blue-900 bg-blue-50 border border-blue-200/80 px-2 py-0.5 rounded text-[10px] uppercase tracking-wide">
                            {serviceTypeLabel}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-bold text-slate-900">Serviço Orçado</td>
                        <td className="py-2.5 px-3 text-right font-black text-slate-900">
                          R$ {formatCurrency(summary.subtotal)}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Condições & Resumo Financeiro */}
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between text-xs space-y-2.5">
                <div>
                  <div className="flex items-center gap-1.5 text-blue-900 font-black text-[11px] uppercase tracking-wide mb-1.5">
                    <FileText size={14} className="text-sky-600" />
                    Condições da Proposta
                  </div>
                  <ul className="text-[11px] text-slate-600 leading-relaxed space-y-1">
                    <li>
                      • Proposta válida até <strong className="text-slate-800">{summary.expiresDateStr}</strong>.
                    </li>
                    <li>• Agendamento sujeito à confirmação e disponibilidade de agenda.</li>
                    <li>
                      • Descontos aplicados incidem apenas sobre o valor dos itens (deslocamento e estacionamento não sofrem desconto).
                    </li>
                  </ul>
                </div>

                <div className="text-[10px] text-emerald-800 bg-emerald-50 p-2.5 rounded-lg border border-emerald-100 flex items-start gap-2">
                  <ShieldCheck size={15} className="shrink-0 text-emerald-600 mt-0.5" />
                  <div>
                    <span className="font-bold">Qualidade Garantida: </span>
                    Atendimento profissional com equipamentos e produtos especializados.
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between space-y-2 text-xs">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-slate-600 font-medium">
                    <span>Subtotal dos Itens:</span>
                    <span className="font-bold text-slate-800">R$ {formatCurrency(summary.subtotal)}</span>
                  </div>

                  {summary.discount > 0 && (
                    <div
                      data-testid="budget-preview-discount-row"
                      className="flex justify-between text-red-600 font-medium"
                    >
                      <span>Desconto Aplicado{summary.discountPercentLabel}:</span>
                      <span>- R$ {formatCurrency(summary.discount)}</span>
                    </div>
                  )}

                  {summary.travelFee > 0 && (
                    <div className="flex justify-between text-blue-900 font-medium">
                      <span>Deslocamento:</span>
                      <span>+ R$ {formatCurrency(summary.travelFee)}</span>
                    </div>
                  )}

                  {summary.parkingFee > 0 && (
                    <div className="flex justify-between text-blue-900 font-medium">
                      <span>Taxa de Estacionamento:</span>
                      <span>+ R$ {formatCurrency(summary.parkingFee)}</span>
                    </div>
                  )}

                  {summary.otherExtraFees > 0 && (
                    <div className="flex justify-between text-blue-900 font-medium">
                      <span>Outras Taxas Extras:</span>
                      <span>+ R$ {formatCurrency(summary.otherExtraFees)}</span>
                    </div>
                  )}
                </div>

                {/* Box Destaque: VALOR TOTAL DO ORÇAMENTO */}
                <div className="bg-blue-900 text-white rounded-xl p-3 shadow-md">
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-[10px] uppercase font-black tracking-wider text-blue-100">
                      TOTAL DO ORÇAMENTO
                    </span>
                    <span
                      data-testid="budget-preview-total"
                      className="text-xl font-black tracking-tight text-white whitespace-nowrap"
                    >
                      R$ {formatCurrency(summary.total)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Rodapé Informativo */}
            <div className="mt-6 pt-3 border-t border-slate-200 text-[9px] text-slate-400 flex flex-col sm:flex-row justify-between items-center gap-1">
              <span>{companyName} • Proposta Comercial</span>
              <span>
                Emitido em: <strong>{summary.createdDateStr} às {summary.createdTimeStr}</strong> • #{summary.budgetNumber}
              </span>
            </div>
          </div>
        </div>

        {/* Rodapé do Modal */}
        <div className="flex justify-end pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="px-6 h-11 text-xs font-bold uppercase tracking-wider"
          >
            Fechar
          </Button>
        </div>
      </div>
    </Modal>
  );
}
