import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { AppSettings, ItemTypePricing } from '../types';
import { db } from '../lib/db';
import { triggerDbUpdate } from '../lib/sync';
import { logActivity } from '../utils/activityLogger';
import { syncAndDeduplicateWhatsAppTemplates } from '../utils/whatsappTemplates';

export const DEFAULT_SERVICE_TYPES: string[] = [
  'Higienização',
  'Impermeabilização',
  'Lavagem',
  'Limpeza',
];

export const DEFAULT_ITEM_TYPE_PRICING: ItemTypePricing[] = [
  { id: 'estofado', value: 'estofado', serviceType: 'Limpeza', name: 'Estofado', pricingMode: 'unitario', unitPrice: 0 },
  { id: 'carpete', value: 'carpete', serviceType: 'Limpeza', name: 'Carpete', pricingMode: 'm2', unitPrice: 0 },
  { id: 'colchao', value: 'colchao', serviceType: 'Limpeza', name: 'Colchão', pricingMode: 'unitario', unitPrice: 0 },
];

interface SettingsContextType {
 settings: AppSettings;
 updateSettings: (newSettings: Partial<AppSettings>) => Promise<void>;
 isLoading: boolean;
}

const defaultSettings: AppSettings = {
 companyName: 'CleanControl',
  companySlogan: 'Higienização e Limpeza Especializada',
  companyPhone: '',
  companyWhatsapp: '',
 theme: 'classic',
 fontSize: 'medium',
 primaryColor: '#1e3a8a',
 secondaryColor: '#6b7280',
 baseCep: '',
 freeRadiusKm: 10,
 travelFee: 20,
 travelPricePerKm: 0,
 parkingFee: 15,
 cancellationThresholdHours: 24,
 cancellationFeePercent: 10,
 rainThreshold: 70,
 minMarginPercent: 20,
 commissionType: 'percent',
 commissionValue: 10,
 whatsappPrefix: 'https://wa.me/',
 budgetExpirationDays: 15,
 technicalWarrantyDays: 7,
 dryingVentilationHours: 6,
 rugPricing: [
   { id: '1', name: 'Pelo Curto', pricePerSqm: 40 },
   { id: '2', name: 'Pelo Alto / Felpudo', pricePerSqm: 50 },
   { id: '3', name: 'Sisal', pricePerSqm: 45 },
   { id: '4', name: 'Couro', pricePerSqm: 60 }
 ],
 itemTypePricing: DEFAULT_ITEM_TYPE_PRICING,
 serviceTypes: DEFAULT_SERVICE_TYPES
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

 // Initialize default WhatsApp templates (including technician templates) and remove duplicates
 await syncAndDeduplicateWhatsAppTemplates();
 } catch (error) {
 console.error('Error loading settings:', error);
 } finally {
 setIsLoading(false);
 }
 };
 loadSettings();
 }, []);

 const logTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
 const pendingKeysRef = useRef<Set<string>>(new Set());

 const updateSettings = async (newSettings: Partial<AppSettings>) => {
 setSettings(prev => ({ ...prev, ...newSettings }));
 
 // Persist to DB
 const promises = Object.entries(newSettings).map(([key, value]) => 
 db.settings.put({ key, value })
 );
 await Promise.all(promises);
 triggerDbUpdate();
 Object.keys(newSettings).forEach(k => pendingKeysRef.current.add(k));
 if (logTimerRef.current) clearTimeout(logTimerRef.current);
 logTimerRef.current = setTimeout(() => {
   const keys = Array.from(pendingKeysRef.current).join(', ');
   pendingKeysRef.current.clear();
   if (keys) {
     logActivity('Configuração Atualizada', 'configuracao', 0, `Campos alterados: ${keys}`);
   }
 }, 1200);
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
