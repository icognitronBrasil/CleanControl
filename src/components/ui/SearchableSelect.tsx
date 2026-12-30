import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, X } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface SearchableSelectOption {
  value: string;
  label: string;
}

interface SearchableSelectProps {
  options: SearchableSelectOption[];
  value: string;
  onChange: (value: string, meta?: { committed?: boolean }) => void;
  placeholder?: string;
  name?: string;
  disabled?: boolean;
  emptyMessage?: string;
  accentColor?: 'sky' | 'pink';
  className?: string;
  error?: string;
  inputRef?: React.Ref<HTMLInputElement>;
  dataTestId?: string;
  allowCustomValue?: boolean;
  customOptionLabel?: (text: string) => string;
}

const normalizeForSearch = (str: string) =>
  (str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
  options,
  value,
  onChange,
  placeholder = 'Digite ou pressione ↓ para selecionar...',
  name,
  disabled = false,
  emptyMessage = 'Nenhuma opção encontrada.',
  accentColor = 'sky',
  className,
  error,
  inputRef,
  dataTestId,
  allowCustomValue = false,
  customOptionLabel,
}) => {
  const sortedOptions = useMemo(() => {
    return [...options].sort((a, b) =>
      a.label.localeCompare(b.label, 'pt-BR', { sensitivity: 'base', numeric: true })
    );
  }, [options]);

  const selectedOption = useMemo(
    () => sortedOptions.find(opt => opt.value === value) || null,
    [sortedOptions, value]
  );

  const [inputText, setInputText] = useState(
    selectedOption ? selectedOption.label : (allowCustomValue ? value : '')
  );
  const [isOpen, setIsOpen] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [dropdownRect, setDropdownRect] = useState<{ top: number; left: number; width: number; openUpward: boolean } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const internalInputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const setCombinedRef = useCallback(
    (node: HTMLInputElement | null) => {
      (internalInputRef as React.MutableRefObject<HTMLInputElement | null>).current = node;
      if (typeof inputRef === 'function') {
        inputRef(node);
      } else if (inputRef && typeof inputRef === 'object') {
        (inputRef as React.MutableRefObject<HTMLInputElement | null>).current = node;
      }
    },
    [inputRef]
  );

  useEffect(() => {
    if (!isTyping) {
      setInputText(selectedOption ? selectedOption.label : (allowCustomValue ? value : ''));
    }
  }, [selectedOption, value, allowCustomValue, isTyping]);

  const filteredOptions = useMemo(() => {
    if (!isTyping) return sortedOptions;
    const term = normalizeForSearch(inputText);
    if (!term) return sortedOptions;
    return sortedOptions.filter(opt => normalizeForSearch(opt.label).includes(term));
  }, [sortedOptions, inputText, isTyping]);

  const trimmedInput = inputText.trim();

  const exactOptionMatch = useMemo(() => {
    if (!trimmedInput) return null;
    const norm = normalizeForSearch(trimmedInput);
    return sortedOptions.find(opt => normalizeForSearch(opt.label) === norm) || null;
  }, [sortedOptions, trimmedInput]);

  const isCustomCandidate = Boolean(allowCustomValue && trimmedInput && !exactOptionMatch);

  const updatePosition = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const totalRows = filteredOptions.length + (isCustomCandidate ? 1 : 0);
    const estimatedHeight = Math.min(224, Math.max(44, totalRows * 38 + 8));
    const openUpward = spaceBelow < estimatedHeight + 16 && rect.top > spaceBelow;
    setDropdownRect({
      top: openUpward ? rect.top - 4 : rect.bottom + 4,
      left: rect.left,
      width: rect.width,
      openUpward,
    });
  }, [filteredOptions.length, isCustomCandidate]);

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();
    const handleScrollOrResize = () => updatePosition();
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);
    return () => {
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [isOpen, updatePosition]);

  const finalizeCurrentInput = useCallback(() => {
    setIsOpen(false);
    setIsTyping(false);
    setHighlightedIndex(-1);
    if (allowCustomValue) {
      if (exactOptionMatch) {
        setInputText(exactOptionMatch.label);
        if (value !== exactOptionMatch.value) {
          onChange(exactOptionMatch.value, { committed: false });
        }
      } else {
        setInputText(trimmedInput);
        if (trimmedInput !== value) {
          onChange(trimmedInput, { committed: false });
        }
      }
    } else {
      setInputText(selectedOption?.label || '');
    }
  }, [allowCustomValue, exactOptionMatch, value, onChange, trimmedInput, selectedOption]);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        (!dropdownRef.current || !dropdownRef.current.contains(target))
      ) {
        finalizeCurrentInput();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, finalizeCurrentInput]);

  useEffect(() => {
    if (isOpen && highlightedIndex >= 0 && dropdownRef.current) {
      const el = dropdownRef.current.querySelector<HTMLElement>(
        `[data-searchable-option-index="${highlightedIndex}"]`
      );
      el?.scrollIntoView({ block: 'nearest' });
    }
  }, [isOpen, highlightedIndex]);

  const handleSelectOption = (option: SearchableSelectOption) => {
    setInputText(option.label);
    setIsTyping(false);
    setIsOpen(false);
    setHighlightedIndex(-1);
    onChange(option.value, { committed: true });
  };

  const handleCommitCustom = (rawText: string) => {
    const clean = rawText.trim();
    setInputText(clean);
    setIsTyping(false);
    setIsOpen(false);
    setHighlightedIndex(-1);
    onChange(clean, { committed: true });
  };

  const handleClear = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setInputText('');
    setIsTyping(false);
    setIsOpen(false);
    setHighlightedIndex(-1);
    onChange('', { committed: false });
    internalInputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setHighlightedIndex(filteredOptions.length > 0 ? 0 : -1);
      } else if (filteredOptions.length > 0) {
        setHighlightedIndex(prev => (prev < filteredOptions.length - 1 ? prev + 1 : 0));
      }
    } else if (e.key === 'ArrowUp') {
      if (isOpen && filteredOptions.length > 0) {
        e.preventDefault();
        setHighlightedIndex(prev => (prev > 0 ? prev - 1 : filteredOptions.length - 1));
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (isOpen && filteredOptions.length > 0 && highlightedIndex >= 0 && filteredOptions[highlightedIndex]) {
        handleSelectOption(filteredOptions[highlightedIndex]);
      } else if (exactOptionMatch) {
        handleSelectOption(exactOptionMatch);
      } else if (isCustomCandidate) {
        handleCommitCustom(trimmedInput);
      } else if (isOpen && filteredOptions.length > 0) {
        handleSelectOption(filteredOptions[0]);
      }
    } else if (e.key === 'Escape') {
      if (isOpen) {
        e.preventDefault();
        e.stopPropagation();
        finalizeCurrentInput();
      }
    } else if (e.key === 'Tab') {
      if (isOpen || isTyping) {
        finalizeCurrentInput();
      }
    }
  };

  const focusBorderClass =
    accentColor === 'pink' ? 'focus:border-pink-400' : 'focus:border-sky-400';
  const highlightBgClass =
    accentColor === 'pink'
      ? 'bg-pink-600/35 ring-1 ring-inset ring-pink-400/50'
      : 'bg-sky-600/35 ring-1 ring-inset ring-sky-400/50';

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative">
        <input
          ref={setCombinedRef}
          type="text"
          name={name}
          disabled={disabled}
          value={inputText}
          placeholder={placeholder}
          autoComplete="off"
          data-testid={dataTestId}
          onKeyDown={handleKeyDown}
          onChange={e => {
            const val = e.target.value;
            setInputText(val);
            setIsTyping(true);
            if (val.trim() === '') {
              if (value) onChange('', { committed: false });
              setIsOpen(true);
              setHighlightedIndex(sortedOptions.length > 0 ? 0 : -1);
            } else {
              if (allowCustomValue) {
                onChange(val, { committed: false });
              }
              setIsOpen(true);
              setHighlightedIndex(0);
            }
          }}
          className={cn(
            'w-full text-xs font-bold bg-slate-800/90 border border-white/20 rounded-lg h-9 pl-2.5 text-white placeholder:text-slate-400 placeholder:font-normal outline-none transition-all',
            (value || inputText) && !disabled ? 'pr-14' : 'pr-8',
            focusBorderClass,
            disabled && 'opacity-60 cursor-not-allowed',
            error && 'border-red-500/70 focus:border-red-500',
            className
          )}
        />
        <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
          {(value || inputText) && !disabled && (
            <button
              type="button"
              tabIndex={-1}
              onMouseDown={handleClear}
              title="Limpar seleção"
              className="p-1 text-slate-400 hover:text-white rounded cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            onMouseDown={e => {
              e.preventDefault();
              if (disabled) return;
              internalInputRef.current?.focus();
              setIsTyping(false);
              setIsOpen(prev => {
                const next = !prev;
                setHighlightedIndex(next && sortedOptions.length > 0 ? 0 : -1);
                return next;
              });
            }}
            title="Abrir lista"
            className={cn(
              'p-1 text-slate-300 hover:text-white rounded',
              disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
            )}
          >
            <ChevronDown size={14} className={cn('transition-transform', isOpen && 'rotate-180')} />
          </button>
        </div>
      </div>

      {isOpen && dropdownRect && createPortal(
        <div
          ref={dropdownRef}
          data-searchable-dropdown={dataTestId || name || 'true'}
          style={{
            position: 'fixed',
            top: dropdownRect.openUpward ? undefined : `${dropdownRect.top}px`,
            bottom: dropdownRect.openUpward ? `${window.innerHeight - dropdownRect.top}px` : undefined,
            left: `${dropdownRect.left}px`,
            width: `${Math.max(dropdownRect.width, 200)}px`,
          }}
          className="z-[300] bg-slate-900/95 backdrop-blur-md border border-white/20 rounded-xl shadow-2xl max-h-56 overflow-y-auto"
        >
          {filteredOptions.length > 0 && (
            filteredOptions.map((option, idx) => (
              <button
                key={option.value}
                type="button"
                data-searchable-option-index={idx}
                data-searchable-option-value={option.value}
                onMouseEnter={() => setHighlightedIndex(idx)}
                onMouseDown={e => {
                  e.preventDefault();
                  handleSelectOption(option);
                }}
                className={cn(
                  'w-full text-left px-3 py-2 text-xs font-bold text-white border-b border-white/10 last:border-none transition-colors cursor-pointer block truncate',
                  highlightedIndex === idx ? highlightBgClass : 'hover:bg-white/10',
                  option.value === value && 'text-sky-300'
                )}
              >
                {option.label}
              </button>
            ))
          )}
          {isCustomCandidate && (
            <button
              type="button"
              data-searchable-custom-option="true"
              onMouseDown={e => {
                e.preventDefault();
                handleCommitCustom(trimmedInput);
              }}
              className="w-full text-left px-3 py-2 text-xs font-bold text-emerald-300 bg-emerald-950/50 hover:bg-emerald-900/60 border-t border-emerald-500/30 transition-colors cursor-pointer flex items-center justify-between gap-2"
            >
              <span className="truncate">
                {customOptionLabel ? customOptionLabel(trimmedInput) : `+ Usar novo: "${trimmedInput}"`}
              </span>
              <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 shrink-0">
                Novo
              </span>
            </button>
          )}
          {filteredOptions.length === 0 && !isCustomCandidate && (
            <div className="p-3 text-center text-xs text-slate-400">
              {emptyMessage}
            </div>
          )}
        </div>,
        document.body
      )}
    </div>
  );
};
