import React, { createContext, useContext, useState, useEffect } from 'react';

interface UIState {
 agendaView: 'day' | 'week' | 'month';
 agendaDate: string;
 clientesSearch: string;
 financeiroDate: string;
}

interface UIContextType {
 state: UIState;
 setAgendaView: (view: 'day' | 'week' | 'month') => void;
 setAgendaDate: (date: Date) => void;
 setClientesSearch: (search: string) => void;
 setFinanceiroDate: (date: Date) => void;
}

const UIContext = createContext<UIContextType | undefined>(undefined);

const STORAGE_KEY = 'cleancontrol_ui_state';

const defaultState: UIState = {
 agendaView: 'day',
 agendaDate: new Date().toISOString(),
 clientesSearch: '',
 financeiroDate: new Date().toISOString(),
};

export function UIProvider({ children }: { children: React.ReactNode }) {
 const [state, setState] = useState<UIState>(() => {
 const stored = localStorage.getItem(STORAGE_KEY);
 if (stored) {
 try {
 const parsed = JSON.parse(stored);
 const { isDevMode, ...rest } = parsed;
 const todayStart = new Date();
 todayStart.setHours(0, 0, 0, 0);
 if (rest.agendaDate) {
   const savedDate = new Date(rest.agendaDate);
   if (isNaN(savedDate.getTime()) || savedDate < todayStart) {
     rest.agendaDate = new Date().toISOString();
   }
 }
 return { ...defaultState, ...rest };
 } catch (e) {
 return defaultState;
 }
 }
 return defaultState;
 });

 useEffect(() => {
 localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
 }, [state]);

 const setAgendaView = (view: 'day' | 'week' | 'month') => {
 setState(prev => ({ ...prev, agendaView: view }));
 };

 const setAgendaDate = (date: Date) => {
 setState(prev => ({ ...prev, agendaDate: date.toISOString() }));
 };

 const setClientesSearch = (search: string) => {
 setState(prev => ({ ...prev, clientesSearch: search }));
 };

 const setFinanceiroDate = (date: Date) => {
 setState(prev => ({ ...prev, financeiroDate: date.toISOString() }));
 };

 return (
 <UIContext.Provider value={{ state, setAgendaView, setAgendaDate, setClientesSearch, setFinanceiroDate }}>
 {children}
 </UIContext.Provider>
 );
}

export function useUI() {
 const context = useContext(UIContext);
 if (context === undefined) {
 throw new Error('useUI must be used within a UIProvider');
 }
 return context;
}
