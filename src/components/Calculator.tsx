import React, { useState } from 'react';
import { motion } from 'motion/react';
import { X, Delete, Equal, Minus, Plus, Divide, X as Multiply, Hash, Copy, Check } from 'lucide-react';

interface CalculatorProps {
 onClose: () => void;
}

export function Calculator({ onClose }: CalculatorProps) {
 const [display, setDisplay] = useState(() => localStorage.getItem('calc_display') || '0');
 const [equation, setEquation] = useState(() => localStorage.getItem('calc_equation') || '');
 const [shouldReset, setShouldReset] = useState(() => localStorage.getItem('calc_should_reset') === 'true');
 const [copied, setCopied] = useState(false);

 // Persistence helper
 const persistState = (newDisplay: string, newEquation: string, newShouldReset: boolean) => {
 localStorage.setItem('calc_display', newDisplay);
 localStorage.setItem('calc_equation', newEquation);
 localStorage.setItem('calc_should_reset', String(newShouldReset));
 };

 const handleNumber = (num: string) => {
 let nextDisplay = '';
 let nextEquation = '';
 let nextShouldReset = false;

 if (num === '.') {
 if (shouldReset) {
 nextDisplay = '0.';
 if (equation && !equation.endsWith(' ')) {
 nextEquation = '0.';
 } else {
 nextEquation = (equation || '') + '0.';
 }
 } else {
 if (display.includes('.')) return;
 nextDisplay = display + '.';
 nextEquation = (equation || '0') + '.';
 }
 } else {
 if (display === '0' || shouldReset) {
 nextDisplay = num;
 if (shouldReset && equation && !equation.endsWith(' ')) {
 nextEquation = num;
 } else {
 nextEquation = (equation && equation !== '0' ? equation : '') + num;
 }
 } else {
 nextDisplay = display + num;
 nextEquation = (equation && equation !== '0' ? equation : '') + num;
 }
 }

 setDisplay(nextDisplay);
 setEquation(nextEquation);
 setShouldReset(nextShouldReset);
 persistState(nextDisplay, nextEquation, nextShouldReset);
 };

 const evaluateMathExpression = (expr: string): number => {
 const tokens = expr.match(/\d+(?:\.\d+)?|[+\-*/]/g);
 if (!tokens || tokens.length === 0) throw new Error('Invalid expression');
 // Normalize leading negative sign
 const normalized: (number | string)[] = [];
 for (let i = 0; i < tokens.length; i++) {
 const t = tokens[i];
 if (t === '-' && (i === 0 || ['+', '-', '*', '/'].includes(tokens[i - 1]))) {
 const next = tokens[i + 1];
 if (next !== undefined && !isNaN(Number(next))) {
 normalized.push(-Number(next));
 i++;
 continue;
 }
 }
 if (['+', '-', '*', '/'].includes(t)) {
 normalized.push(t);
 } else {
 normalized.push(Number(t));
 }
 }
 // First pass: * and /
 const pass1: (number | string)[] = [];
 for (let i = 0; i < normalized.length; i++) {
 const item = normalized[i];
 if (item === '*' || item === '/') {
 const left = Number(pass1.pop());
 const right = Number(normalized[++i]);
 if (item === '/' && right === 0) throw new Error('Division by zero');
 pass1.push(item === '*' ? left * right : left / right);
 } else {
 pass1.push(item);
 }
 }
 // Second pass: + and -
 let acc = Number(pass1[0]);
 for (let i = 1; i < pass1.length; i += 2) {
 const op = pass1[i];
 const right = Number(pass1[i + 1]);
 acc = op === '+' ? acc + right : acc - right;
 }
 if (!Number.isFinite(acc)) throw new Error('Non-finite result');
 return acc;
 };

 const handleOperator = (opStr: string) => {
 if (display === 'Erro') return;
 let op = opStr;
 if (op === '/') op = '÷';
 if (op === '*') op = '×';
 if (op === '-') op = '−';

 let nextEquation = '';
 let nextDisplay = display;

 if (equation.endsWith(' ')) {
 nextEquation = equation.slice(0, -3) + ' ' + op + ' ';
 } else if (shouldReset) {
 nextEquation = display + ' ' + op + ' ';
 } else {
 nextEquation = (equation || display) + ' ' + op + ' ';
 }

 setDisplay(nextDisplay);
 setEquation(nextEquation);
 setShouldReset(true);
 persistState(nextDisplay, nextEquation, true);
 };

 const calculate = () => {
 if (!equation || equation.endsWith(' ')) {
 return;
 }

 try {
 const mathString = equation
 .replace(/÷/g, '/')
 .replace(/×/g, '*')
 .replace(/−/g, '-');

 const result = evaluateMathExpression(mathString);
 const nextDisplay = String(Number(result.toFixed(8)));

 setDisplay(nextDisplay);
 setEquation(equation);
 setShouldReset(true);
 persistState(nextDisplay, equation, true);
 } catch (e) {
 setDisplay('Erro');
 setEquation('');
 setShouldReset(true);
 persistState('Erro', '', true);
 }
 };

 const clear = () => {
 setDisplay('0');
 setEquation('');
 setShouldReset(false);
 persistState('0', '', false);
 };

 const deleteLast = () => {
 if (shouldReset) return;

 let nextDisplay = '0';
 let nextEquation = '';

 if (display.length > 1) {
 nextDisplay = display.slice(0, -1);
 } else {
 nextDisplay = '0';
 }

 if (equation.length > 1) {
 nextEquation = equation.slice(0, -1);
 } else {
 nextEquation = '';
 }

 setDisplay(nextDisplay);
 setEquation(nextEquation);
 persistState(nextDisplay, nextEquation, false);
 };

 const handleCopy = () => {
 navigator.clipboard.writeText(display);
 setCopied(true);
 setTimeout(() => setCopied(false), 2000);
 };

 const handleSign = () => {
 if (display !== '0' && display !== 'Erro') {
 let nextDisplay = '';
 if (display.startsWith('-')) {
 nextDisplay = display.slice(1);
 } else {
 nextDisplay = '-' + display;
 }

 let nextEquation = equation;
 if (equation.endsWith(display)) {
 nextEquation = equation.slice(0, -display.length) + nextDisplay;
 } else {
 nextEquation = nextDisplay;
 }

 setDisplay(nextDisplay);
 setEquation(nextEquation);
 persistState(nextDisplay, nextEquation, shouldReset);
 }
 };

 const handlePercent = () => {
 try {
 const num = Number(display);
 if (!Number.isFinite(num)) throw new Error('Invalid number');
 const value = num / 100;
 const nextDisplay = String(Number(value.toFixed(8)));

 let nextEquation = equation;
 if (equation.endsWith(display)) {
 nextEquation = equation.slice(0, -display.length) + nextDisplay;
 } else {
 nextEquation = nextDisplay;
 }

 setDisplay(nextDisplay);
 setEquation(nextEquation);
 persistState(nextDisplay, nextEquation, shouldReset);
 } catch (e) {
 setDisplay('Erro');
 setEquation('');
 persistState('Erro', '', true);
 }
 };

 // Keyboard integration refs and effects
 const actionsRef = React.useRef({
 handleNumber,
 handleOperator,
 calculate,
 clear,
 deleteLast,
 });

 React.useEffect(() => {
 actionsRef.current = {
 handleNumber,
 handleOperator,
 calculate,
 clear,
 deleteLast,
 };
 });

 React.useEffect(() => {
 const handleKeyDown = (e: KeyboardEvent) => {
 // Ignore key events if the user is typing in form controls
 const activeEl = document.activeElement;
 if (activeEl) {
 const tagName = activeEl.tagName;
 if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tagName) || activeEl.hasAttribute('contenteditable')) {
 return;
 }
 }

 const key = e.key;

 if (/^[0-9]$/.test(key)) {
 e.preventDefault();
 actionsRef.current.handleNumber(key);
 } else if (key === '.' || key === ',') {
 e.preventDefault();
 actionsRef.current.handleNumber('.');
 } else if (key === '+') {
 e.preventDefault();
 actionsRef.current.handleOperator('+');
 } else if (key === '-') {
 e.preventDefault();
 actionsRef.current.handleOperator('-');
 } else if (key === '*' || key.toLowerCase() === 'x') {
 e.preventDefault();
 actionsRef.current.handleOperator('*');
 } else if (key === '/') {
 e.preventDefault();
 actionsRef.current.handleOperator('/');
 } else if (key === 'Enter' || key === '=') {
 e.preventDefault();
 actionsRef.current.calculate();
 } else if (key === 'Backspace') {
 e.preventDefault();
 actionsRef.current.deleteLast();
 } else if (key === 'Escape') {
 e.preventDefault();
 onClose();
 } else if (key === 'Delete' || key.toLowerCase() === 'c') {
 e.preventDefault();
 actionsRef.current.clear();
 }
 };

 window.addEventListener('keydown', handleKeyDown);
 return () => {
 window.removeEventListener('keydown', handleKeyDown);
 };
 }, []);

 const buttons = [
 { label: 'C', onClick: clear, type: 'clear' },
 { label: '±', onClick: handleSign, type: 'action' },
 { label: '%', onClick: handlePercent, type: 'action' },
 { label: '÷', onClick: () => handleOperator('/'), type: 'operator' },
 { label: '7', onClick: () => handleNumber('7'), type: 'number' },
 { label: '8', onClick: () => handleNumber('8'), type: 'number' },
 { label: '9', onClick: () => handleNumber('9'), type: 'number' },
 { label: '×', onClick: () => handleOperator('*'), type: 'operator' },
 { label: '4', onClick: () => handleNumber('4'), type: 'number' },
 { label: '5', onClick: () => handleNumber('5'), type: 'number' },
 { label: '6', onClick: () => handleNumber('6'), type: 'number' },
 { label: '−', onClick: () => handleOperator('-'), type: 'operator' },
 { label: '1', onClick: () => handleNumber('1'), type: 'number' },
 { label: '2', onClick: () => handleNumber('2'), type: 'number' },
 { label: '3', onClick: () => handleNumber('3'), type: 'number' },
 { label: '+', onClick: () => handleOperator('+'), type: 'operator' },
 { label: '0', onClick: () => handleNumber('0'), type: 'number', colSpan: 2 },
 { label: '.', onClick: () => handleNumber('.'), type: 'number' },
 { label: '=', onClick: calculate, type: 'equals' },
 ];

 return (
 <div className="fixed inset-0 flex items-center justify-center z-[99999] pointer-events-none">
 <motion.div
 drag
 dragMomentum={false}
 initial={{ opacity: 0, scale: 0.95, y: 20 }}
 animate={{ opacity: 1, scale: 1, y: 0 }}
 exit={{ opacity: 0, scale: 0.95, y: 20 }}
 className="calculator-window w-[310px] bg-[#3a4454] rounded-[2.5rem] shadow-[0_25px_65px_rgba(0,0,0,0.6)] border-[6px] border-[#2e3743] p-5 cursor-default select-none relative pointer-events-auto"
 >
 {/* Header bar with Citizen Brand and Close Action */}
 <div className="flex justify-between items-center mb-4 cursor-grab active:cursor-grabbing">
 <span className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-700 dark:text-slate-300 italic select-none">
 CITIZEN_
 </span>
 
 {/* Realistic Solid Glass Solar Cell panel */}
 <div className="flex items-center gap-4">
 <div className="w-14 h-5 bg-[#1b1212] border border-[#2b2424] rounded shadow-[inset_0_1.5px_3px_rgba(0,0,0,0.6)] flex gap-1 p-0.5 relative overflow-hidden select-none">
 <div className="flex-1 bg-[#120a0a] border-r border-[#2b2424]/40 h-full"></div>
 <div className="flex-1 bg-[#120a0a] border-r border-[#2b2424]/40 h-full"></div>
 <div className="flex-1 bg-[#120a0a] border-r border-[#2b2424]/40 h-full"></div>
 <div className="flex-1 bg-[#120a0a] h-full"></div>
 </div>
 <button 
 type="button"
 onClick={onClose}
 className="p-1 hover:bg-black/10 rounded-full text-slate-700 dark:text-slate-300 hover:text-white transition-colors"
 >
 <X size={16} strokeWidth={3} />
 </button>
 </div>
 </div>

 {/* Recessed Passive Matrix Green-Tinted LCD Screen Container */}
 <div className="bg-[#212833] rounded-[1.25rem] p-3 mb-6 shadow-[inset_0_4px_6px_rgba(0,0,0,0.6)] border border-[#485363]/20">
 <div className="bg-[#adc2b1] border-2 border-[#87968a] rounded p-3 shadow-[inset_0_3px_5px_rgba(0,0,0,0.35)] relative overflow-hidden">
 {/* Decorative Liquid Crystal Glare */}
 <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/5 to-white/15 pointer-events-none"></div>
 
 {/* Top segment status lines */}
 <div className="h-4 flex justify-between items-center text-[10px] font-semibold text-slate-800/80 font-mono tracking-wide leading-none mb-1 select-none">
 <span className="truncate max-w-[210px]" title={equation || 'READY'}>
 {equation || 'READY'}
 </span>
 <span className="font-sans text-[8px] opacity-75">M</span>
 </div>

 {/* LCD Character Display & Action button */}
 <div className="flex justify-between items-end">
 <button
 onClick={handleCopy}
 className="p-1 rounded bg-[#97a99b]/40 hover:bg-[#869588]/60 text-slate-800/80 transition-all active:scale-90 flex items-center justify-center mr-2 shadow-sm border border-[#87968a]/20"
 title="Copiar resultado"
 >
 {copied ? <Check size={11} className="text-emerald-800 font-extrabold" /> : <Copy size={11} />}
 </button>
 <div className="text-right text-3xl font-black font-mono tracking-tighter text-slate-950 select-all flex-1 truncate pr-1">
 {display}
 </div>
 </div>
 </div>
 </div>

 {/* Buttons Grid layout */}
 <div className="grid grid-cols-4 gap-3 bg-[#242b35]/20 p-2.5 rounded-3xl border border-[#4a5568]/15 shadow-[inset_0_1px_4px_rgba(0,0,0,0.25)]">
 {buttons.map((btn, idx) => {
 // Define custom realistic Physical key styling based on type
 let keyClass = "";
 if (btn.type === 'clear') {
 // Vibrant physical deep-red key with realistic heavy depth-base
 keyClass = "bg-[#c33a34] text-white border-b-4 border-[#9c2722] hover:bg-[#cf453f] hover:border-b-[3px] active:translate-y-[4px] active:border-b-0 shadow-md";
 } else if (btn.type === 'action') {
 // Clean physical grey key
 keyClass = "bg-[#a4abb4] text-white border-b-4 border-[#7f868d] hover:bg-[#b5bcc5] hover:border-b-[3px] active:translate-y-[4px] active:border-b-0 shadow-md";
 } else if (btn.type === 'operator') {
 // Bold physical steel-blue key
 keyClass = "bg-[#3f76c5] text-white border-b-4 border-[#29599d] hover:bg-[#4d86d6] hover:border-b-[3px] active:translate-y-[4px] active:border-b-0 shadow-md text-xl";
 } else if (btn.type === 'equals') {
 // Highly tactile physical orange key
 keyClass = "bg-[#f08518] text-white border-b-4 border-[#bf6100] hover:bg-[#fb962c] hover:border-b-[3px] active:translate-y-[4px] active:border-b-0 shadow-md text-2xl";
 } else {
 // Perfect stark warm off-white number keys with dark text
 keyClass = "bg-[#f5f5f5] text-slate-800 border-b-4 border-[#d1d1d1] hover:bg-[#fcfcfc] hover:border-b-[3px] active:translate-y-[4px] active:border-b-0 shadow-md";
 }

 return (
 <button
 key={idx}
 onClick={btn.onClick}
 style={{ 
 gridColumn: btn.colSpan ? `span ${btn.colSpan}` : undefined,
 }}
 className={`
 flex items-center justify-center p-3.5 rounded-xl font-bold transition-all select-none outline-none
 ${keyClass}
 `}
 >
 {btn.label}
 </button>
 );
 })}
 </div>

 <div className="mt-4 pt-3 border-t border-[#4a5568]/20 flex items-center justify-center">
 <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300">
 <kbd className="px-1.5 py-0.5 bg-[#212833] border border-[#485363]/30 rounded shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)] text-slate-700 dark:text-slate-300 font-mono text-[8.5px]">Num</kbd>
 Teclado Ativo
 </span>
 </div>
 </motion.div>
 </div>
 );
}
