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
 size?: 'sm' | 'md' | 'lg' | 'xl';
 backdropClassName?: string;
 disableEmergency?: boolean;
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, size = 'md', backdropClassName, disableEmergency = false }) => {
 const [mounted, setMounted] = React.useState(false);
 const isEmergency = !disableEmergency && (title.toLowerCase().includes('retrabalho') || title.toLowerCase().includes('alerta') || title.toLowerCase().includes('urgente') || title.toLowerCase().includes('exclu'));

 useEmergencyAlert(isOpen && isEmergency);

 React.useEffect(() => {
 setMounted(true);
 }, []);

 const sizes = {
 sm: 'max-w-md',
 md: 'max-w-xl',
 lg: 'max-w-3xl',
 xl: 'max-w-5xl'
 };

 React.useEffect(() => {
 if (isOpen) {
 const originalStyle = window.getComputedStyle(document.body).overflow;
 document.body.style.overflow = 'hidden';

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
 document.body.style.overflow = originalStyle;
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
 <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 pointer-events-none">
 <motion.div
 initial={{ opacity: 0, scale: 0.98, y: 10 }}
 animate={{ opacity: 1, scale: 1, y: 0 }}
 exit={{ opacity: 0, scale: 0.98, y: 10 }}
 transition={{ duration: 0.15, ease: "easeOut" }}
 style={{ willChange: "transform, opacity" }}
 role="dialog"
 className={cn(
 "modal-window w-full bg-glass border border-white/10 rounded-2xl shadow-[0_0_40px_rgba(0,0,0,0.8)] overflow-hidden pointer-events-auto",
 sizes[size]
 )}
 >
 <div className="modal-header flex items-center justify-center p-3 sm:p-4 border-b border-white/10 relative">
 <h3 className="text-sm sm:text-lg font-bold text-white uppercase tracking-wider text-center">{title}</h3>
 <button onClick={onClose} className="absolute right-3 sm:right-4 p-1 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition-colors">
 <X size={18} className="sm:size-[20px]" />
 </button>
 </div>
 <div className="p-3 sm:p-6 overflow-y-auto max-h-[85vh] modal-content-area text-slate-300">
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
