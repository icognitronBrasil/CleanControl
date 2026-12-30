import { ServiceItem } from '../types';

export function calculateTravelFee(cep: string, baseCep: string, freeRadius: number, fee: number) {
 // In a real app, this would use a distance matrix API
 // For now, we simulate based on the first digits of the CEP for simplicity
 if (!cep || !baseCep) return 0;
 
 const cepPrefix = cep.substring(0, 5);
 const basePrefix = baseCep.substring(0, 5);
 
 if (cepPrefix === basePrefix) return 0;
 return fee;
}

export function suggestPrice(history: ServiceItem[], currentType: string, dirtLevel: string) {
 const similar = history.filter(h => h.type === currentType && h.dirt_level === dirtLevel);
 if (similar.length === 0) return { min: 0, max: 0, avg: 0 };
 
 const prices = similar.map(s => s.price);
 const avg = prices.reduce((a, b) => a + b, 0) / prices.length;
 const min = Math.min(...prices);
 const max = Math.max(...prices);
 
 return { min, max, avg };
}
