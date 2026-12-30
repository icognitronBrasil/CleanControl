import React, { useState, useRef, useEffect } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import { Loader2, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Maximize, LayoutTemplate } from 'lucide-react';
import { Button } from './ui/Button';

// Setup local bundled worker for 100% offline support
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

interface PdfViewerProps {
  url: string;
}

export default function PdfViewer({ url }: PdfViewerProps) {
  const [numPages, setNumPages] = useState<number>();
  const [pageNumber, setPageNumber] = useState<number>(1);
  const containerRef = useRef<HTMLDivElement>(null);
  const [fitHeight, setFitHeight] = useState<number>(500);
  const [scale, setScale] = useState<number>(1);
  const [showMargins, setShowMargins] = useState(false);
  const [pageDimensions, setPageDimensions] = useState<{width: number, height: number} | null>(null);

  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        // calculate available height for the document, subtracting controls and paddings height
        const height = containerRef.current.clientHeight - 120;
        setFitHeight(height > 200 ? height : 200);
      }
    };
    
    updateDimensions();
    // Use ResizeObserver for accurate sizing
    const observer = new ResizeObserver(() => {
      updateDimensions();
    });
    
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setPageNumber(1);
  }, [url]);

  function onDocumentLoadSuccess({ numPages }: { numPages: number }) {
    setNumPages(numPages);
    setPageNumber(1);
    setScale(1); // Reset zoom on load
  }

  function onPageLoadSuccess(page: any) {
    // page.originalWidth and height are in points (which jsPDF uses as well)
    // they represent the unscaled dimensions
    if (page && page.originalWidth && page.originalHeight) {
      setPageDimensions({ width: page.originalWidth, height: page.originalHeight });
    } else if (page.getViewport) {
      const viewport = page.getViewport({ scale: 1 });
      setPageDimensions({ width: viewport.width, height: viewport.height });
    }
  }

  const zoomIn = () => setScale(s => Math.min(s + 0.25, 3));
  const zoomOut = () => setScale(s => Math.max(s - 0.25, 0.5));
  const resetZoom = () => setScale(1);

  // calculate margin percentages based on standard 40pt jsPDF margin
  const margin40 = 40;
  const xMarginPct = pageDimensions ? (margin40 / pageDimensions.width) * 100 : 0;
  const yMarginPct = pageDimensions ? (margin40 / pageDimensions.height) * 100 : 0;

  return (
    <div ref={containerRef} className="flex flex-col w-full bg-white/10 p-4 rounded-xl overflow-hidden h-full">
      <div className="flex flex-wrap justify-between items-center w-full mb-4 gap-4 shrink-0">
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            onClick={() => setPageNumber(prev => Math.max(prev - 1, 1))}
            disabled={pageNumber <= 1}
            className="bg-white dark:bg-slate-800/80 backdrop-blur-md"
          >
            <ChevronLeft size={16} /> Anterior
          </Button>
          <Button 
            variant="outline" 
            onClick={() => setPageNumber(prev => Math.min(prev + 1, numPages || 1))}
            disabled={pageNumber >= (numPages || 1)}
            className="bg-white dark:bg-slate-800/80 backdrop-blur-md"
          >
            Próxima <ChevronRight size={16} />
          </Button>
        </div>

        <div className="text-sm font-bold text-slate-700 dark:text-slate-300 hidden sm:block">
          Página {pageNumber} de {numPages || '--'}
        </div>

        <div className="flex gap-2">
          <Button 
            variant="outline" 
            onClick={() => setShowMargins(!showMargins)} 
            className={`bg-white dark:bg-slate-800/80 backdrop-blur-md ${showMargins ? 'ring-2 ring-blue-500 text-blue-600' : ''}`}
            title="Simular Margen (40pt)"
          >
            <LayoutTemplate size={16} className="mr-2" />
            Margens
          </Button>
          <Button variant="outline" onClick={zoomOut} disabled={scale <= 0.5} className="bg-white dark:bg-slate-800/80 backdrop-blur-md" title="Reduzir">
            <ZoomOut size={16} />
          </Button>
          <Button variant="outline" onClick={zoomIn} disabled={scale >= 3} className="bg-white dark:bg-slate-800/80 backdrop-blur-md" title="Ampliar">
            <ZoomIn size={16} />
          </Button>
          <Button variant="outline" onClick={resetZoom} disabled={scale === 1} className="bg-white dark:bg-slate-800/80 backdrop-blur-md" title="Ajustar à Tela">
            <Maximize size={16} />
          </Button>
        </div>
      </div>
      
      <div className="flex-1 w-full overflow-auto rounded-lg border border-white/20 bg-white/10 flex items-start justify-center p-4 relative">
        <div className="shadow-xl bg-white dark:bg-slate-800/80 backdrop-blur-md shrink-0 mx-auto transition-transform relative">
          <Document
            file={url}
            onLoadSuccess={onDocumentLoadSuccess}
            loading={
              <div className="flex flex-col items-center p-20 gap-4 text-slate-700 dark:text-slate-300">
                <Loader2 className="animate-spin" size={32} />
                <span className="font-bold uppercase tracking-widest text-sm">Carregando DOC...</span>
              </div>
            }
            error={
              <div className="p-8 text-red-500 font-bold bg-red-900/20 backdrop-blur-md">
                Erro ao carregar o PDF para visualização.
              </div>
            }
          >
            <Page 
              pageNumber={pageNumber} 
              onLoadSuccess={onPageLoadSuccess}
              renderTextLayer={false}
              renderAnnotationLayer={false}
              height={fitHeight * scale}
            />
            
            {showMargins && pageDimensions && (
              <div 
                className="absolute border-2 border-dashed border-red-400/60 pointer-events-none z-10"
                style={{
                  top: `${yMarginPct}%`,
                  bottom: `${yMarginPct}%`,
                  left: `${xMarginPct}%`,
                  right: `${xMarginPct}%`,
                }}
              />
            )}
            {showMargins && pageDimensions && (
              <div className="absolute inset-0 pointer-events-none z-20 flex flex-col items-center justify-center opacity-30">
                <div className="transform -rotate-45 text-red-500 font-black text-2xl tracking-[0.5em] uppercase border-4 border-red-500 rounded-xl p-4">
                  Margens (40pt)
                </div>
              </div>
            )}
          </Document>
        </div>
      </div>
    </div>
  );
}
