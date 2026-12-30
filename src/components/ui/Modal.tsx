import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useEmergencyAlert } from '../../hooks/useEmergencyAlert';

function cn(...inputs: ClassValue[]) {
 return twMerge(clsx(inputs));
}

interface ModalProps {
 isOpen: boolean;
 onClose: () => void;
 title: string;
 children: React.ReactNode;
 size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
 backdropClassName?: string;
 disableEmergency?: boolean;
 emergency?: boolean;
}

let openModalStackCount = 0;

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, size = 'md', backdropClassName, disableEmergency = false, emergency = false }) => {
 const [mounted, setMounted] = React.useState(false);
 const isEmergency = !disableEmergency && emergency;

 useEmergencyAlert(isOpen && isEmergency);

 React.useEffect(() => {
 setMounted(true);
 }, []);

 React.useEffect(() => {
   if (!isOpen) return;
   const handleKeyDown = (e: KeyboardEvent) => {
     if (e.key === 'Escape') {
       onClose();
     }
   };
   window.addEventListener('keydown', handleKeyDown);
   return () => window.removeEventListener('keydown', handleKeyDown);
 }, [isOpen, onClose]);

 const sizes = {
 sm: 'max-w-md',
 md: 'max-w-xl',
 lg: 'max-w-3xl',
 xl: 'max-w-5xl',
 '2xl': 'max-w-7xl'
 };

 React.useEffect(() => {
 if (isOpen) {
 openModalStackCount += 1;
 document.body.style.overflow = 'hidden';
 document.body.classList.add('modal-open');

 // Prevenir rolagem do plano de fundo no celular (Safari/iOS inclusive) via touch events
 const preventDefaultTouch = (e: TouchEvent) => {
 const target = e.target as HTMLElement;
 // Permite rolar apenas se o evento vier de dentro da área com scroll do modal
 if (!target.closest('.modal-content-area')) {
 e.preventDefault();
 }
 };

 document.addEventListener('touchmove', preventDefaultTouch, { passive: false });

 return () => {
 openModalStackCount = Math.max(0, openModalStackCount - 1);
 if (openModalStackCount === 0) {
   document.body.style.overflow = '';
   document.body.classList.remove('modal-open');
 }
 document.removeEventListener('touchmove', preventDefaultTouch);
 };
 }
 }, [isOpen]);

 if (!mounted) return null;

 return createPortal(
 <AnimatePresence>
 {isOpen && (
 <>
 {isEmergency && (
 <motion.div
 initial={{ opacity: 0 }}
 animate={{ opacity: [0.1, 0.4, 0.1] }}
 transition={{ repeat: Infinity, duration: 1 }}
 className="fixed inset-0 z-[9999] pointer-events-none bg-red-600"
 />
 )}
 <motion.div
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 exit={{ opacity: 0 }}
 transition={{ duration: 0.15, ease: "easeInOut" }}
 className={cn("fixed inset-0 z-[190] bg-black/60 backdrop-blur-md", backdropClassName)}
 style={{ willChange: "opacity" }}
 onClick={onClose}
 />
 <div className={cn("fixed inset-0 z-[200] flex items-center justify-center pointer-events-none", size === '2xl' ? "p-2 sm:p-3" : "p-4")}>
 <motion.div
 initial={{ opacity: 0, scale: 0.98, y: 10 }}
 animate={{ opacity: 1, scale: 1, y: 0 }}
 exit={{ opacity: 0, scale: 0.98, y: 10 }}
 transition={{ duration: 0.15, ease: "easeOut" }}
 style={{ willChange: "transform, opacity" }}
 role="dialog"
 aria-modal="true"
 className={cn(
 "modal-window w-full bg-glass border border-white/20 rounded-2xl shadow-[0_0_40px_rgba(0,0,0,0.8)] overflow-hidden pointer-events-auto",
 sizes[size]
 )}
 >
 <div className={cn("modal-header flex items-center justify-center border-b border-white/20 relative", size === '2xl' ? "px-4 py-2.5 sm:py-3" : "p-3 sm:p-4")}>
 <h3 className="text-sm sm:text-lg font-bold text-white uppercase tracking-wider text-center">{title}</h3>
 <button type="button" onClick={onClose} aria-label="Fechar modal" className="absolute right-3 sm:right-4 p-1 rounded-full hover:bg-white/10 text-slate-300 hover:text-white transition-colors">
 <X size={18} className="sm:size-[20px]" />
 </button>
 </div>
 <div className={cn("overflow-y-auto modal-content-area text-slate-700 dark:text-slate-300", size === '2xl' ? "p-3 sm:p-4 lg:px-6 lg:py-4 max-h-[91vh]" : "p-3 sm:p-6 max-h-[85vh]")}>
 {children}
 </div>
 </motion.div>
 </div>
 </>
 )}
 </AnimatePresence>,
 document.body
 );
};
