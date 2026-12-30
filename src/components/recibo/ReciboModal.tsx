import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Client, Service, TeamMember } from '../../types';
import { useSettings } from '../../contexts/SettingsContext';
import { 
  generateReceiptPDFDoc, 
  formatReceiptWhatsAppMessage, 
  getPaymentMethodLabel,
  getServiceTypeLabel,
  getItemServiceTypeLabel,
  getReceiptWarrantyTexts
} from '../../utils/receiptGenerator';
import { formatCurrency, formatPhone, getClientAddressFields } from '../../utils/formatters';
import { isFiadoPayment } from '../../utils/financialCompetence';
import { getWhatsAppLink } from '../../utils/whatsapp';
import { 
  Printer, 
  Download, 
  MessageSquare, 
  CheckCircle2, 
  ShieldCheck, 
  X,
  FileText,
  Share2,
  ChevronDown,
  Copy,
  Mail,
  Smartphone
} from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from '../../lib/utils';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface ReciboModalProps {
  isOpen: boolean;
  onClose: () => void;
  service: Service | null;
  client: Client | null;
  teamMember?: TeamMember | null;
  onReceiptSent?: (service: Service) => void | Promise<void>;
}

export function ReciboModal({ isOpen, onClose, service, client, teamMember, onReceiptSent }: ReciboModalProps) {
  const { settings } = useSettings();
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [showWhatsAppSentBanner, setShowWhatsAppSentBanner] = useState(false);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);

  if (!isOpen || !service || !client) return null;

  const companyName = (settings?.companyName && settings.companyName.trim()) || 'Nossa Empresa';
  const companySlogan = settings?.companySlogan !== undefined ? settings.companySlogan : 'Higienização e Limpeza Especializada';
  const receiptNumber = `REC-${String(service.id || 0).padStart(5, '0')}`;
  
  const isConcluido = service.status === 'concluido';
  const isFiado = isFiadoPayment(service.payment_method);
  const isPaid = isConcluido && !isFiado;
  const completionDate = service.finished_at || service.payment_date || service.scheduled_at || new Date();
  const dayFormatted = format(new Date(completionDate), "dd/MM/yyyy", { locale: ptBR });
  const timeFormatted = format(new Date(completionDate), "HH:mm", { locale: ptBR });
  const dateFormatted = `${dayFormatted} às ${timeFormatted}`;
  
  const serviceTypeLabel = getServiceTypeLabel(service.type, service.items);
  const paymentLabel = getPaymentMethodLabel(service.payment_method, service.payment_installments);

  const travelFee = Number((service as any).travel_fee || (service as any).deslocamento || 0) ||
    Number((service.extra_fees as any[])?.find(f => f.name?.toLowerCase().includes('deslocamento'))?.value ||
           (service.extra_fees as any[])?.find(f => f.name?.toLowerCase().includes('deslocamento'))?.amount || 0) ||
    0;

  const parkingFee = service.extra_fees
    ?.filter((f: any) => f.name?.toLowerCase().includes('estacionamento'))
    .reduce((sum: number, f: any) => sum + Number((f as any).amount || (f as any).value || 0), 0) || 0;

  const otherExtraFees = service.extra_fees
    ?.filter((f: any) => {
      const n = (f.name || '').toLowerCase();
      return !n.includes('deslocamento') && !n.includes('estacionamento');
    })
    .reduce((sum: number, f: any) => sum + Number((f as any).amount || (f as any).value || 0), 0) || 0;

  const discount = service.discount || 0;

  const subtotal = service.items && service.items.length > 0
    ? service.items.reduce((sum, item) => sum + (item.price || 0), 0)
    : Math.max(0, (service.total_price || 0) - travelFee - parkingFee - otherExtraFees + discount);

  const discountPercent =
    discount > 0
      ? (service.discount_percent !== undefined && service.discount_percent !== null && service.discount_percent > 0
          ? Number(service.discount_percent)
          : subtotal > 0
            ? Number(((discount / subtotal) * 100).toFixed(2))
            : 0)
      : 0;

  const discountPercentLabel = discountPercent > 0
    ? ` (${discountPercent.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}%)`
    : '';

  const receiptTotal = Number((Math.max(0, subtotal - discount) + travelFee + parkingFee + otherExtraFees).toFixed(2));
  const addressFields = getClientAddressFields(client);
  const warrantyTexts = getReceiptWarrantyTexts(settings);

  // Baixar PDF
  const handleDownloadPdf = async () => {
    setIsGeneratingPdf(true);
    try {
      const doc = await generateReceiptPDFDoc(service, client, teamMember, settings);
      const safeClientName = (client.name || 'Cliente').toLowerCase().replace(/[^a-z0-9]/gi, '_');
      const safeCompany = companyName.toLowerCase().replace(/[^a-z0-9]/gi, '_');
      doc.save(`Recibo_${safeCompany}_${receiptNumber}_${safeClientName}.pdf`);
      await onReceiptSent?.(service);
    } catch (err) {
      console.error('Erro ao gerar PDF do recibo:', err);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Imprimir (abre diálogo de impressão com o PDF vetorial)
  const handlePrint = async () => {
    setIsPrinting(true);
    try {
      const doc = await generateReceiptPDFDoc(service, client, teamMember, settings);
      doc.autoPrint();
      await onReceiptSent?.(service);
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
      console.error('Erro ao imprimir recibo:', err);
    } finally {
      setIsPrinting(false);
    }
  };

  // Mensagem padronizada do WhatsApp
  const whatsappMessage = formatReceiptWhatsAppMessage(client, settings, service);

  // Enviar WhatsApp com o Documento PDF
  const handleSendWhatsAppWithPdf = async () => {
    setIsGeneratingPdf(true);
    try {
      const doc = await generateReceiptPDFDoc(service, client, teamMember, settings);
      const safeClientName = (client.name || 'Cliente').toLowerCase().replace(/[^a-z0-9]/gi, '_');
      const safeCompany = companyName.toLowerCase().replace(/[^a-z0-9]/gi, '_');
      const fileName = `Recibo_${safeCompany}_${receiptNumber}_${safeClientName}.pdf`;
      const blob = doc.output('blob');
      const file = new File([blob], fileName, { type: 'application/pdf' });

      // 1. Tenta compartilhamento nativo de arquivo (suportado em mobile/tablets com Web Share)
      if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            title: 'Recibo de execução de serviço',
            text: whatsappMessage,
            files: [file]
          });
          await onReceiptSent?.(service);
          return;
        } catch (shareErr) {
          if ((shareErr as Error)?.name === 'AbortError') {
            return;
          }
          console.warn('navigator.share falhou, utilizando fallback:', shareErr);
        }
      }

      // 2. Fallback no Desktop / Web / Electron:
      doc.save(fileName);

      const link = getWhatsAppLink(client.phone, encodeURIComponent(whatsappMessage));
      if (!link) {
        toast.error('Este cliente não possui telefone/WhatsApp cadastrado.');
        return;
      }
      window.open(link, '_blank');
      await onReceiptSent?.(service);

      setShowWhatsAppSentBanner(true);
    } catch (err) {
      console.error('Erro ao preparar envio do recibo:', err);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const canUseNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  // WhatsApp apenas mensagem de texto
  const handleSendWhatsAppTextOnly = async () => {
    const link = getWhatsAppLink(client.phone, encodeURIComponent(whatsappMessage));
    if (!link) {
      toast.error('Este cliente não possui telefone/WhatsApp cadastrado.');
      return;
    }
    window.open(link, '_blank');
    await onReceiptSent?.(service);
  };

  // Copiar mensagem para área de transferência
  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(whatsappMessage);
      await onReceiptSent?.(service);
      toast.success('Mensagem do recibo copiada com sucesso!');
    } catch {
      toast.error('Erro ao copiar mensagem.');
    }
  };

  // Enviar por e-mail
  const handleSendEmail = async () => {
    const subject = encodeURIComponent(`${isConcluido ? "Recibo de Conclusão de Serviço" : "Recibo de Serviço"} #${receiptNumber} - ${companyName}`);
    const body = encodeURIComponent(whatsappMessage);
    const emailTo = client.email ? encodeURIComponent(client.email) : '';
    window.open(`mailto:${emailTo}?subject=${subject}&body=${body}`, '_blank');
    await onReceiptSent?.(service);
  };

  // Compartilhamento nativo do dispositivo
  const handleNativeShare = async () => {
    setIsGeneratingPdf(true);
    try {
      const doc = await generateReceiptPDFDoc(service, client, teamMember, settings);
      const safeClientName = (client.name || 'Cliente').toLowerCase().replace(/[^a-z0-9]/gi, '_');
      const safeCompany = companyName.toLowerCase().replace(/[^a-z0-9]/gi, '_');
      const fileName = `Recibo_${safeCompany}_${receiptNumber}_${safeClientName}.pdf`;
      const blob = doc.output('blob');
      const file = new File([blob], fileName, { type: 'application/pdf' });

      if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Recibo #${receiptNumber} - ${companyName}`,
          text: whatsappMessage,
          files: [file]
        });
        await onReceiptSent?.(service);
      } else if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: `Recibo #${receiptNumber} - ${companyName}`,
          text: whatsappMessage
        });
        await onReceiptSent?.(service);
      }
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        console.error('Erro ao compartilhar via sistema:', err);
      }
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isConcluido ? "Recibo de Conclusão de Serviço" : "Recibo de Prestação de Serviço"}
      size="xl"
    >
      <div className="flex flex-col space-y-4 max-h-[85vh] overflow-y-auto pr-1">
        
        {/* Barra Superior de Ações */}
        <div className="bg-slate-800/90 backdrop-blur-md p-3.5 sm:p-4 rounded-2xl border border-white/10 flex flex-wrap items-center justify-between gap-3 shadow-md sticky top-0 z-20">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-blue-600/30 text-blue-400 flex items-center justify-center font-bold">
              <FileText size={18} />
            </div>
            <div>
              <p className="text-xs font-black uppercase text-white tracking-wider flex items-center gap-1.5">
                Recibo #{receiptNumber}
                <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.2 rounded-full font-bold">
                  {serviceTypeLabel}
                </span>
              </p>
              <p className="text-[11px] text-slate-400 font-medium">
                {companyName} • {isConcluido ? `Concluído em ${dayFormatted}` : `Emitido em ${dayFormatted}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Imprimir */}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handlePrint}
              disabled={isPrinting}
              className="bg-white/10 hover:bg-white/20 text-white border-white/20 font-bold text-xs h-9 px-3 gap-1.5"
            >
              <Printer size={15} />
              <span>{isPrinting ? 'Preparando...' : 'Imprimir'}</span>
            </Button>

            {/* Baixar PDF */}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownloadPdf}
              disabled={isGeneratingPdf}
              className="bg-white/10 hover:bg-white/20 text-white border-white/20 font-bold text-xs h-9 px-3 gap-1.5"
            >
              <Download size={15} />
              <span>{isGeneratingPdf ? 'Gerando...' : 'Baixar PDF'}</span>
            </Button>

            {/* Botão Compartilhar com Menu de Opções */}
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
                onClick={() => setShareMenuOpen(prev => !prev)}
                disabled={isGeneratingPdf}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs h-9 px-3.5 gap-2 shadow-lg shadow-emerald-600/30 active:scale-95 transition-all z-40 relative"
              >
                <Share2 size={15} />
                <span>Compartilhar</span>
                <ChevronDown size={14} className={cn("transition-transform duration-200", shareMenuOpen && "rotate-180")} />
              </Button>

              {shareMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-72 sm:w-80 bg-slate-900/95 backdrop-blur-xl border border-slate-700/80 rounded-2xl shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-3 py-2 border-b border-white/10 mb-1 flex items-center justify-between">
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Opções de Compartilhamento
                    </p>
                    <span className="text-[10px] text-emerald-400 font-bold">Recibo #{receiptNumber}</span>
                  </div>

                  <div className="space-y-1">
                    {/* WhatsApp com PDF */}
                    <button
                      type="button"
                      onClick={() => {
                        setShareMenuOpen(false);
                        handleSendWhatsAppWithPdf();
                      }}
                      className="w-full text-left p-2.5 rounded-xl hover:bg-white/10 transition-colors flex items-start gap-3 group cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
                        <MessageSquare size={16} />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white flex items-center gap-1.5">
                          WhatsApp (Enviar PDF)
                          <span className="text-[9px] bg-emerald-500/30 text-emerald-300 px-1.5 py-0.2 rounded font-black uppercase">Recomendado</span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                          Gera e anexa o documento PDF do recibo para envio no WhatsApp
                        </p>
                      </div>
                    </button>

                    {/* WhatsApp Somente Texto */}
                    <button
                      type="button"
                      onClick={() => {
                        setShareMenuOpen(false);
                        handleSendWhatsAppTextOnly();
                      }}
                      className="w-full text-left p-2.5 rounded-xl hover:bg-white/10 transition-colors flex items-start gap-3 group cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-lg bg-teal-500/20 text-teal-400 flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
                        <Smartphone size={16} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-white">WhatsApp (Apenas Mensagem)</p>
                        <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                          Abre a conversa no WhatsApp diretamente com o resumo do recibo
                        </p>
                      </div>
                    </button>

                    {/* Copiar Texto da Mensagem */}
                    <button
                      type="button"
                      onClick={() => {
                        setShareMenuOpen(false);
                        handleCopyMessage();
                      }}
                      className="w-full text-left p-2.5 rounded-xl hover:bg-white/10 transition-colors flex items-start gap-3 group cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
                        <Copy size={16} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-white">Copiar Mensagem do Recibo</p>
                        <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                          Copia o texto detalhado do recibo para a área de transferência
                        </p>
                      </div>
                    </button>

                    {/* Enviar por E-mail */}
                    <button
                      type="button"
                      onClick={() => {
                        setShareMenuOpen(false);
                        handleSendEmail();
                      }}
                      className="w-full text-left p-2.5 rounded-xl hover:bg-white/10 transition-colors flex items-start gap-3 group cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
                        <Mail size={16} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-white">Enviar por E-mail</p>
                        <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                          Abre seu cliente de e-mail com os detalhes do recibo preenchidos
                        </p>
                      </div>
                    </button>

                    {/* Outros Aplicativos (Compartilhamento do Sistema) */}
                    {canUseNativeShare && (
                      <button
                        type="button"
                        onClick={() => {
                          setShareMenuOpen(false);
                          handleNativeShare();
                        }}
                        className="w-full text-left p-2.5 rounded-xl hover:bg-white/10 transition-colors flex items-start gap-3 group cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
                          <Share2 size={16} />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white">Outros Aplicativos</p>
                          <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                            Compartilhar via sistema operacional (Telegram, Bluetooth, etc)
                          </p>
                        </div>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Banner de Ajuda ao Enviar WhatsApp no Desktop */}
        {showWhatsAppSentBanner && (
          <div className="bg-emerald-950/80 border border-emerald-500/50 p-4 rounded-xl text-emerald-200 text-xs flex items-start gap-3 shadow-lg animate-in fade-in duration-200">
            <CheckCircle2 size={20} className="text-emerald-400 shrink-0 mt-0.5" />
            <div className="flex-1 space-y-1">
              <p className="font-black text-white text-xs uppercase tracking-wide">
                PDF do Recibo Baixado & Conversa do WhatsApp Aberta!
              </p>
              <p className="text-[11px] text-emerald-300 leading-relaxed">
                A conversa do WhatsApp foi aberta com o texto de confirmação pronto. Como os navegadores de computador não anexam arquivos automaticamente por link externo, o documento em PDF foi baixado na sua máquina.
              </p>
              <p className="text-[11px] font-bold text-white bg-emerald-900/60 p-2 rounded-lg border border-emerald-500/30">
                👉 Basta arrastar o arquivo PDF baixado para a conversa do WhatsApp (ou clicar no clipe de anexo 📎) para enviar o documento ao cliente.
              </p>
            </div>
            <button 
              type="button" 
              onClick={() => setShowWhatsAppSentBanner(false)}
              className="text-emerald-400 hover:text-white p-1"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* ======================================================== */}
        {/* DOCUMENTO: FOLHA DE RECIBO (VISUALIZAÇÃO A4 / IMPRESSÃO) */}
        {/* ======================================================== */}
        <div className="bg-slate-200 dark:bg-slate-900/60 p-2 sm:p-5 rounded-2xl flex justify-center">
          <div 
            id="receipt-sheet"
            className="bg-white text-slate-800 w-full max-w-2xl rounded-xl shadow-2xl p-6 sm:p-9 border border-slate-300 relative select-text"
            style={{ fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}
          >
            
            {/* Faixa decorativa superior */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-blue-900 rounded-t-xl" />

            {/* Cabeçalho com Logo e Nome da Empresa */}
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
                    <p className="text-xs text-slate-500 font-semibold mb-1">
                      {companySlogan}
                    </p>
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
                        {settings.companyWhatsapp ? formatPhone(settings.companyWhatsapp) : (settings.companyPhone ? formatPhone(settings.companyPhone) : 'Não informado')}
                      </span>
                    </p>
                    {settings.companyEmail && (
                      <p className="leading-snug text-slate-500 text-[11px]">
                        <strong className="text-slate-700">E-mail: </strong>
                        <span>{settings.companyEmail}</span>
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Box de Identificação do Recibo com Dia de Conclusão */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-right self-stretch sm:self-auto min-w-[190px] shadow-xs">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">
                  {isPaid ? 'RECIBO DE PAGAMENTO' : 'RECIBO DE SERVIÇO'}
                </span>
                <span className="text-base sm:text-lg font-black text-red-600 block my-0.5 tracking-tight">
                  #{receiptNumber}
                </span>
                <div className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 inline-block mt-0.5">
                  {isConcluido ? 'Concluído em: ' : 'Emissão: '}<strong>{dayFormatted}</strong>
                </div>
              </div>
            </div>

            {/* Dados do Cliente & Detalhes do Atendimento (Tipo de serviço exibido agora nos itens) */}
            <div className="mt-5 bg-slate-50 border border-slate-200/80 rounded-xl p-4 text-xs space-y-2">
              <div className="text-[10px] font-black uppercase text-blue-900 tracking-wider mb-1 border-b border-slate-200 pb-1">
                Dados do Cliente & Detalhes do Atendimento
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700">
                <div>
                  <span className="font-bold text-slate-900">Cliente: </span>
                  <span className="font-semibold">{client.name}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-900">{isConcluido ? 'Dia de Conclusão: ' : 'Data de Emissão: '}</span>
                  <span className="font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 text-[11px]">
                    {dayFormatted}
                  </span>
                </div>
                <div>
                  <span className="font-bold text-slate-900">Telefone: </span>
                  <span>{client.phone ? formatPhone(client.phone) : 'Não informado'}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-900">Técnico: </span>
                  <span>{teamMember?.name || `${companyName} - Equipe Técnica`}</span>
                </div>
                {client.cpf_cnpj && (
                  <div>
                    <span className="font-bold text-slate-900">CPF/CNPJ: </span>
                    <span className="font-mono">{client.cpf_cnpj}</span>
                  </div>
                )}
                <div className="sm:col-span-2 pt-2 mt-1 border-t border-slate-200/80" data-testid="receipt-address-fields">
                  {addressFields.length === 0 ? (
                    <div>
                      <span className="font-bold text-slate-900">Endereço: </span>
                      <span>Conforme cadastro do cliente</span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5">
                      {addressFields.map((field) => (
                        <div key={field.key} data-testid={`receipt-addr-${field.key}`}>
                          <span className="font-bold text-slate-900">{field.label}: </span>
                          <span>{field.value}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Detalhamento dos Serviços Executados (com Tipo de Serviço ao lado de Item / Serviço Executado) */}
            <div className="mt-5">
              <div className="flex justify-between items-center mb-2">
                <h2 className="text-xs font-black uppercase text-blue-900 tracking-wider">
                  Serviços Executados
                </h2>
              </div>
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-blue-900 text-white font-bold text-[11px]">
                      <th className="py-2.5 px-3 w-8 text-center">#</th>
                      <th className="py-2.5 px-3">Item / Serviço Executado</th>
                      <th className="py-2.5 px-3">Tipo de Serviço</th>
                      <th className="py-2.5 px-3 text-right">Valor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-700">
                    {service.items && service.items.length > 0 ? (
                      service.items.map((item, idx) => (
                        <tr key={item.id || idx} className="hover:bg-slate-50/50">
                          <td className="py-2.5 px-3 text-center font-bold text-slate-400">
                            {String(idx + 1).padStart(2, '0')}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="font-bold text-slate-900 block">{item.description}</span>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="inline-block font-bold text-blue-900 bg-blue-50 border border-blue-200/80 px-2.5 py-0.5 rounded text-[11px] uppercase tracking-wide">
                              {getItemServiceTypeLabel(item, service.type)}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right font-black text-slate-900 whitespace-nowrap">
                            R$ {formatCurrency(item.price)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td className="py-2.5 px-3 text-center font-bold text-slate-400">01</td>
                        <td className="py-2.5 px-3 font-bold text-slate-900">Serviço Concluído</td>
                        <td className="py-2.5 px-3">
                          <span className="inline-block font-bold text-blue-900 bg-blue-50 border border-blue-200/80 px-2.5 py-0.5 rounded text-[11px] uppercase tracking-wide">
                            {serviceTypeLabel}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-black text-slate-900">
                          R$ {formatCurrency(service.total_price)}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {((service.not_executed_items && service.not_executed_items.length > 0) || (service.finish_observations && service.finish_observations.trim())) && (
              <div
                data-testid="receipt-execution-observations"
                className="mt-4 bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-slate-700 space-y-1.5"
              >
                <div className="text-[10px] font-black uppercase text-amber-800 tracking-wider">
                  Observações da Execução
                </div>
                {service.not_executed_items && service.not_executed_items.length > 0 && (
                  <p className="text-[11px] leading-snug">
                    <strong className="text-slate-900">Itens não executados (removidos da cobrança): </strong>
                    <span>{service.not_executed_items.map(it => it.description).join(', ')}</span>
                  </p>
                )}
                {service.finish_observations && service.finish_observations.trim() && (
                  <p className="text-[11px] leading-snug">
                    <strong className="text-slate-900">Motivo / Observações: </strong>
                    <span>{service.finish_observations.trim()}</span>
                  </p>
                )}
              </div>
            )}

            {/* Totais Financeiros e Declaração de Quitação */}
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
              
              {/* Declaração de Quitação / Garantia Técnica */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between text-xs">
                {isPaid && (
                  <div>
                    <div className="flex items-center gap-1.5 text-blue-900 font-black text-[11px] uppercase tracking-wide mb-1.5">
                      <CheckCircle2 size={14} className="text-emerald-600" />
                      Declaração de Quitação
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed text-justify">
                      Declaramos para os devidos fins termos recebido de <strong>{client.name}</strong> a importância líquida especificada neste documento referente aos serviços discriminados (<strong>{serviceTypeLabel}</strong>), dando plena e irrevogável quitação.
                    </p>
                  </div>
                )}

                <div className={cn(
                  "text-[10px] text-emerald-800 bg-emerald-50 p-2.5 rounded-lg border border-emerald-100 flex items-start gap-2",
                  isPaid ? "mt-3 pt-2 border-t border-slate-200/80" : "my-auto"
                )}>
                  <ShieldCheck size={16} className="shrink-0 text-emerald-600 mt-0.5" />
                  <div data-testid="receipt-technical-warranty">
                    <span className="font-bold">Garantia Técnica: </span>
                    {warrantyTexts.combinedText}
                  </div>
                </div>
              </div>

              {/* Caixa de Valores e Pagamento */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between space-y-2 text-xs">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-slate-600 font-medium">
                    <span>Subtotal:</span>
                    <span>R$ {formatCurrency(subtotal)}</span>
                  </div>

                  {discount > 0 && (
                    <div data-testid="receipt-discount-row" className="flex justify-between text-red-600 font-medium">
                      <span>Desconto Aplicado{discountPercentLabel}:</span>
                      <span>- R$ {formatCurrency(discount)}</span>
                    </div>
                  )}

                  {travelFee > 0 && (
                    <div className="flex justify-between text-blue-900 font-medium">
                      <span>Deslocamento:</span>
                      <span>+ R$ {formatCurrency(travelFee)}</span>
                    </div>
                  )}

                  {parkingFee > 0 && (
                    <div className="flex justify-between text-blue-900 font-medium">
                      <span>Taxa de Estacionamento:</span>
                      <span>+ R$ {formatCurrency(parkingFee)}</span>
                    </div>
                  )}

                  {otherExtraFees > 0 && (
                    <div className="flex justify-between text-blue-900 font-medium">
                      <span>Outras Taxas Extras:</span>
                      <span>+ R$ {formatCurrency(otherExtraFees)}</span>
                    </div>
                  )}
                </div>

                {/* Box Destaque: VALOR TOTAL */}
                <div className={cn("text-white rounded-xl p-3 shadow-md", isFiado ? "bg-amber-600" : "bg-emerald-600")}>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] uppercase font-black tracking-wider opacity-90">
                      {isPaid ? 'VALOR TOTAL PAGO' : isFiado ? 'VALOR EM ABERTO / A RECEBER' : 'VALOR TOTAL'}
                    </span>
                    <span className="text-xl font-black tracking-tight">
                      R$ {formatCurrency(receiptTotal)}
                    </span>
                  </div>
                </div>

                {/* Informações do Pagamento */}
                <div className="pt-1 text-[11px] text-slate-700 flex justify-between items-center">
                  <div className="flex items-center gap-1.5 w-full">
                    <span className="font-bold text-slate-900 shrink-0">Forma de pagamento : </span>
                    {isConcluido ? (
                      <span className="font-medium text-slate-800">{isFiado ? 'Devendo/em aberto' : paymentLabel}</span>
                    ) : (
                      <div className="flex-1 border-b-2 border-slate-400 border-solid h-3.5 mx-2 min-w-[120px]" title="Risco para preenchimento manual da forma de pagamento" />
                    )}
                  </div>
                  {isPaid && (
                    <div className="bg-emerald-100 text-emerald-800 font-black px-2 py-0.5 rounded text-[10px] border border-emerald-200 shrink-0">
                      ✓ QUITADO
                    </div>
                  )}
                  {isConcluido && isFiado && (
                    <div className="bg-amber-100 text-amber-800 font-black px-2 py-0.5 rounded text-[10px] border border-amber-300 shrink-0">
                      EM ABERTO
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* Linhas de Assinatura */}
            <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-2 gap-8 text-center text-xs">
              <div>
                <div className="border-b border-slate-400 mb-1 w-4/5 mx-auto" />
                <p className="font-bold text-slate-900 text-[11px]">{companyName}</p>
                <p className="text-[10px] text-slate-500">
                  {settings.companyCnpj ? `CNPJ/CPF: ${settings.companyCnpj} • ` : ''}Prestador de Serviços
                </p>
              </div>
              <div>
                <div className="border-b border-slate-400 mb-1 w-4/5 mx-auto" />
                <p className="font-bold text-slate-900 text-[11px]">{client.name}</p>
                <p className="text-[10px] text-slate-500">Tomador dos Serviços</p>
              </div>
            </div>

            {/* Rodapé Informativo */}
            <div className="mt-6 pt-3 border-t border-slate-200 text-[9px] text-slate-400 flex flex-col sm:flex-row justify-between items-center gap-1">
              <span>{companyName} • Gestão Profissional de Serviços</span>
              <span>{isConcluido ? 'Concluído em:' : 'Emitido em:'} <strong>{dayFormatted} às {timeFormatted}</strong></span>
            </div>

          </div>
        </div>

        {/* Botão de Fechar no rodapé */}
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
