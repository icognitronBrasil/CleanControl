import React, { createContext, useContext, useState, useEffect } from 'react';
import { AppSettings } from '../types';
import { db } from '../lib/db';

interface SettingsContextType {
 settings: AppSettings;
 updateSettings: (newSettings: Partial<AppSettings>) => Promise<void>;
 isLoading: boolean;
}

const defaultSettings: AppSettings = {
 companyName: 'CleanControl',
 theme: 'classic',
 fontSize: 'medium',
 primaryColor: '#1e3a8a',
 secondaryColor: '#6b7280',
 baseCep: '',
 freeRadiusKm: 10,
 travelFee: 20,
 parkingFee: 15,
 cancellationThresholdHours: 24,
 cancellationFeePercent: 10,
 rainThreshold: 70,
 minMarginPercent: 20,
 commissionType: 'percent',
 commissionValue: 10,
 whatsappPrefix: 'https://wa.me/',
 budgetExpirationDays: 15,
 rugPricing: [
   { id: '1', name: 'Pelo Curto', pricePerSqm: 40 },
   { id: '2', name: 'Pelo Alto / Felpudo', pricePerSqm: 50 },
   { id: '3', name: 'Sisal', pricePerSqm: 45 },
   { id: '4', name: 'Couro', pricePerSqm: 60 }
 ]
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
 const [settings, setSettings] = useState<AppSettings>(defaultSettings);
 const [isLoading, setIsLoading] = useState(true);

 useEffect(() => {
 const loadSettings = async () => {
 try {
 const stored = await db.settings.toArray();
 const settingsMap = stored.reduce((acc, curr) => ({ ...acc, [curr.key]: curr.value }), {});
 setSettings({ ...defaultSettings, ...settingsMap });

 // Initialize default WhatsApp templates if none exist
 const templateCount = await db.templates.count();
 if (templateCount === 0) {
 await db.templates.bulkAdd([
 {
 name: 'Confirmação de Agendamento',
 content: 'Olá, {nome_cliente}! Tudo bem? Gostaríamos de confirmar seu agendamento para o dia {data_servico} às {hora_servico}. O técnico responsável pelo serviço será {tecnico_responsavel}. Nos vemos em breve!',
 variables: ['nome_cliente', 'data_servico', 'hora_servico', 'tecnico_responsavel']
 },
 {
 name: 'Envio de Orçamento',
 content: 'Olá, {nome_cliente}! Segue o orçamento para o serviço de {itens_servico}. Valor total: {valor_total}. Ficamos no aguardo de sua confirmação para prosseguirmos com o agendamento! Atenciosamente, {nome_empresa}.',
 variables: ['nome_cliente', 'itens_servico', 'valor_total', 'nome_empresa']
 },
 {
 name: 'Agradecimento & Avaliação',
 content: 'Olá, {nome_cliente}! Gostou do nosso serviço de {itens_servico}? Agradecemos a confiança na {nome_empresa}! Se puder, avalie nosso atendimento. Sua opinião é muito importante para nós!',
 variables: ['nome_cliente', 'itens_servico', 'nome_empresa']
 },
 {
 name: 'Lembrete de Serviço',
 content: 'Olá, {nome_cliente}! Passando para lembrar que seu serviço está agendado para amanhã, {data_servico}, às {hora_servico}. Caso precise reagendar, por favor nos avise com antecedência. Obrigado!',
 variables: ['nome_cliente', 'data_servico', 'hora_servico']
 }
 ]);
 }
 } catch (error) {
 console.error('Error loading settings:', error);
 } finally {
 setIsLoading(false);
 }
 };
 loadSettings();
 }, []);

 const updateSettings = async (newSettings: Partial<AppSettings>) => {
 const updated = { ...settings, ...newSettings };
 setSettings(updated);
 
 // Persist to DB
 const promises = Object.entries(newSettings).map(([key, value]) => 
 db.settings.put({ key, value })
 );
 await Promise.all(promises);
 };

 return (
 <SettingsContext.Provider value={{ settings, updateSettings, isLoading }}>
 {children}
 </SettingsContext.Provider>
 );
};

export const useSettings = () => {
 const context = useContext(SettingsContext);
 if (!context) throw new Error('useSettings must be used within a SettingsProvider');
 return context;
};
