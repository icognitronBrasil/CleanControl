import React, { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import PdfViewer from '../PdfViewer';
import { Loader2, FileText } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { shareOrSaveFile } from '../../utils/fileUtils';

export interface PdfConfig {
  fontSize: number;
  alignment: 'left' | 'center' | 'right';
  orientation: 'p' | 'l';
}

interface PdfLayoutConfiguratorProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  filename: string;
  generateDoc: (config: PdfConfig) => Promise<jsPDF> | jsPDF;
}

export default function PdfLayoutConfigurator({ 
  isOpen, 
  onClose, 
  title, 
  filename, 
  generateDoc 
}: PdfLayoutConfiguratorProps) {
  const [fontSize, setFontSize] = useState<number>(10);
  const [alignment, setAlignment] = useState<'left' | 'center' | 'right'>('left');
  const [orientation, setOrientation] = useState<'p' | 'l'>('l');
  
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [docInstance, setDocInstance] = useState<jsPDF | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setPdfPreviewUrl(prev => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setDocInstance(null);
      return;
    }

    let isMounted = true;
    const generatePreview = async () => {
      setIsGenerating(true);
      try {
        const doc = await generateDoc({ fontSize, alignment, orientation });
        if (!isMounted) return;
        
        const blobUrl = URL.createObjectURL(doc.output('blob'));
        setPdfPreviewUrl(prev => {
          if (prev) URL.revokeObjectURL(prev);
          return blobUrl;
        });
        setDocInstance(doc);
      } catch (err) {
        console.error("Erro ao gerar prévia do PDF:", err);
      } finally {
        if (isMounted) setIsGenerating(false);
      }
    };
    
    const timeoutId = setTimeout(generatePreview, 300);
    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, fontSize, alignment, orientation, title, filename]);

  const handleDownload = async () => {
    if (!docInstance) return;
    try {
      const blob = docInstance.output('blob');
      await shareOrSaveFile(blob, filename, title);
    } catch (err) {
      console.error("Erro ao fazer download:", err);
      docInstance.save(filename);
    }
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="xl"
      disableEmergency={true}
    >
      <div className="space-y-6 text-white flex flex-col h-full w-full">
        <div className="flex flex-wrap gap-4 items-center bg-slate-700/60 backdrop-blur-md p-4 rounded-xl border border-white/20">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Tamanho da Fonte</label>
            <select
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              className="h-10 px-3 bg-white dark:bg-slate-800/80 backdrop-blur-md border border-white/20 rounded-lg text-sm font-bold text-slate-800 dark:text-slate-200 outline-none"
            >
              <option value={8}>8 pt</option>
              <option value={9}>9 pt</option>
              <option value={10}>10 pt</option>
              <option value={12}>12 pt</option>
              <option value={14}>14 pt</option>
              <option value={16}>16 pt</option>
            </select>
          </div>
          
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Alinhamento</label>
            <select
              value={alignment}
              onChange={(e) => setAlignment(e.target.value as 'left' | 'center' | 'right')}
              className="h-10 px-3 bg-white dark:bg-slate-800/80 backdrop-blur-md border border-white/20 rounded-lg text-sm font-bold text-slate-800 dark:text-slate-200 outline-none"
            >
              <option value="left">Esquerda</option>
              <option value="center">Centralizado</option>
              <option value="right">Direita</option>
            </select>
          </div>
          
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Orientação da Página</label>
            <select
              value={orientation}
              onChange={(e) => setOrientation(e.target.value as 'l' | 'p')}
              className="h-10 px-3 bg-white dark:bg-slate-800/80 backdrop-blur-md border border-white/20 rounded-lg text-sm font-bold text-slate-800 dark:text-slate-200 outline-none"
            >
              <option value="l">Paisagem (Horizontal)</option>
              <option value="p">Retrato (Vertical)</option>
            </select>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800/80 backdrop-blur-md rounded-xl relative h-[65vh] overflow-hidden flex flex-col border border-white/20">
          {pdfPreviewUrl ? (
            <PdfViewer url={pdfPreviewUrl} />
          ) : (
            <div className="flex flex-col items-center justify-center h-full font-black text-slate-700 dark:text-slate-300 uppercase tracking-widest gap-4">
              <Loader2 className="animate-spin" size={40} />
              <span>Carregando Prévia...</span>
            </div>
          )}

          {isGenerating && (
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm z-10 flex flex-col items-center justify-center font-black text-sky-300 uppercase tracking-widest gap-4">
              <Loader2 className="animate-spin" size={40} />
              <span>Gerando PDF...</span>
            </div>
          )}
        </div>
        <div className="flex justify-end gap-3 pt-4 border-t border-slate-100/10">
          <Button
            variant="ghost"
            onClick={onClose}
            disabled={isGenerating}
            className="text-slate-700 dark:text-slate-300 hover:text-white"
          >
            Cancelar
          </Button>
          <Button
            variant="primary"
            onClick={handleDownload}
            disabled={!pdfPreviewUrl || isGenerating}
            className="bg-red-600 hover:bg-red-700 text-white shadow-lg flex items-center gap-2 font-black uppercase"
          >
            <FileText size={16} /> Confirmar & Baixar PDF
          </Button>
        </div>
      </div>
    </Modal>
  );
}
