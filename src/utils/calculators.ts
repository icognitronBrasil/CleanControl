import { ServiceItem } from '../types';

export interface TravelEstimateResult {
  distanceKm: number;
  freeRadiusKm: number;
  excessKm: number;
  pricePerKm: number;
  exceedsFreeRadius: boolean;
  suggestedFee: number;
  isEstimated: boolean;
}

interface CepCoords {
  lat: number;
  lng: number;
}

const CEP_COORDS_CACHE_KEY = 'cleancontrol_cep_coords_v1';
const memoryCepCache = new Map<string, CepCoords | null>();

function loadPersistedCepCache(): Record<string, CepCoords> {
  try {
    const raw = localStorage.getItem(CEP_COORDS_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function savePersistedCepCoord(cleanCep: string, coords: CepCoords) {
  try {
    const current = loadPersistedCepCache();
    current[cleanCep] = coords;
    const keys = Object.keys(current);
    if (keys.length > 300) {
      delete current[keys[0]];
    }
    localStorage.setItem(CEP_COORDS_CACHE_KEY, JSON.stringify(current));
  } catch {
    // ignore storage errors
  }
}

function cleanCepDigits(cep?: string): string {
  return (cep || '').replace(/\D/g, '');
}

function haversineKm(a: CepCoords, b: CepCoords): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Fallback determinístico caso o CEP não possua coordenadas nas APIs públicas
 * ou o aplicativo esteja offline.
 */
export function estimateDistanceFromCepNumbers(
  clientCep: string,
  baseCep: string
): number | null {
  const c1 = cleanCepDigits(clientCep);
  const c2 = cleanCepDigits(baseCep);
  if (c1.length < 8 || c2.length < 8) return null;
  if (c1 === c2) return 0;

  const p1 = Number(c1.slice(0, 5));
  const p2 = Number(c2.slice(0, 5));
  const diff = Math.abs(p1 - p2);

  if (diff === 0) return 1.5;
  if (c1.slice(0, 3) === c2.slice(0, 3)) {
    return Number(Math.max(2, Math.min(18, diff * 0.25)).toFixed(1));
  }
  if (c1.slice(0, 2) === c2.slice(0, 2)) {
    return Number(Math.max(4, Math.min(38, diff * 0.05)).toFixed(1));
  }
  if (c1[0] === c2[0]) {
    return Number(Math.max(15, Math.min(140, diff * 0.025)).toFixed(1));
  }
  return Number(Math.max(50, Math.min(900, diff * 0.015)).toFixed(1));
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 4000): Promise<any | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function resolveCepCoords(cleanCep: string): Promise<CepCoords | null> {
  if (cleanCep.length !== 8) return null;
  if (memoryCepCache.has(cleanCep)) {
    return memoryCepCache.get(cleanCep) || null;
  }

  const persisted = loadPersistedCepCache();
  if (persisted[cleanCep]) {
    memoryCepCache.set(cleanCep, persisted[cleanCep]);
    return persisted[cleanCep];
  }

  // 1. BrasilAPI CEP v2 (retorna coordenadas geográficas oficiais quando disponíveis)
  const brasilApiData = await fetchJsonWithTimeout(
    `https://brasilapi.com.br/api/cep/v2/${cleanCep}`
  );
  const bLat = Number(brasilApiData?.location?.coordinates?.latitude);
  const bLng = Number(brasilApiData?.location?.coordinates?.longitude);
  if (!isNaN(bLat) && !isNaN(bLng) && (bLat !== 0 || bLng !== 0)) {
    const coords = { lat: bLat, lng: bLng };
    memoryCepCache.set(cleanCep, coords);
    savePersistedCepCoord(cleanCep, coords);
    return coords;
  }

  // 2. Fallback: AwesomeAPI CEP (retorna lat/lng)
  const awesomeData = await fetchJsonWithTimeout(
    `https://cep.awesomeapi.com.br/json/${cleanCep}`
  );
  const aLat = Number(awesomeData?.lat);
  const aLng = Number(awesomeData?.lng);
  if (!isNaN(aLat) && !isNaN(aLng) && (aLat !== 0 || aLng !== 0)) {
    const coords = { lat: aLat, lng: aLng };
    memoryCepCache.set(cleanCep, coords);
    savePersistedCepCoord(cleanCep, coords);
    return coords;
  }

  return null;
}

function computeSuggestedTravelFee(
  distanceKm: number,
  freeRadiusKm: number,
  fixedFee: number,
  pricePerKm = 0
): { exceedsFreeRadius: boolean; excessKm: number; suggestedFee: number; pricePerKm: number } {
  const safeFreeRadius = Math.max(0, Number(freeRadiusKm) || 0);
  const safeFixedFee = Math.max(0, Number(fixedFee) || 0);
  const safePricePerKm = Math.max(0, Number(pricePerKm) || 0);
  const exceedsFreeRadius = distanceKm > safeFreeRadius;
  if (!exceedsFreeRadius) {
    return { exceedsFreeRadius: false, excessKm: 0, suggestedFee: 0, pricePerKm: safePricePerKm };
  }
  const excessKm = Number(Math.max(0, distanceKm - safeFreeRadius).toFixed(2));
  const kmFee = Number((excessKm * safePricePerKm).toFixed(2));
  const suggestedFee =
    safePricePerKm > 0
      ? Number(Math.max(safeFixedFee, kmFee).toFixed(2))
      : safeFixedFee;
  return { exceedsFreeRadius: true, excessKm, suggestedFee, pricePerKm: safePricePerKm };
}

export function calculateTravelEstimateSync(
  clientCep: string,
  baseCep: string,
  freeRadiusKm: number,
  fee: number,
  pricePerKm = 0
): TravelEstimateResult | null {
  const c1 = cleanCepDigits(clientCep);
  const c2 = cleanCepDigits(baseCep);
  if (c1.length < 8 || c2.length < 8) return null;

  const safeFreeRadius = Math.max(0, Number(freeRadiusKm) || 0);
  const safePricePerKm = Math.max(0, Number(pricePerKm) || 0);

  if (c1 === c2) {
    return {
      distanceKm: 0,
      freeRadiusKm: safeFreeRadius,
      excessKm: 0,
      pricePerKm: safePricePerKm,
      exceedsFreeRadius: false,
      suggestedFee: 0,
      isEstimated: false,
    };
  }

  const persisted = loadPersistedCepCache();
  const c1Coords = memoryCepCache.get(c1) || persisted[c1] || null;
  const c2Coords = memoryCepCache.get(c2) || persisted[c2] || null;

  if (c1Coords && c2Coords) {
    const rawKm = haversineKm(c1Coords, c2Coords) * 1.25;
    const distanceKm = Number(rawKm.toFixed(1));
    const calc = computeSuggestedTravelFee(distanceKm, safeFreeRadius, fee, safePricePerKm);
    return {
      distanceKm,
      freeRadiusKm: safeFreeRadius,
      excessKm: calc.excessKm,
      pricePerKm: calc.pricePerKm,
      exceedsFreeRadius: calc.exceedsFreeRadius,
      suggestedFee: calc.suggestedFee,
      isEstimated: false,
    };
  }

  const fallbackKm = estimateDistanceFromCepNumbers(c1, c2);
  if (fallbackKm === null) return null;

  const calc = computeSuggestedTravelFee(fallbackKm, safeFreeRadius, fee, safePricePerKm);
  return {
    distanceKm: fallbackKm,
    freeRadiusKm: safeFreeRadius,
    excessKm: calc.excessKm,
    pricePerKm: calc.pricePerKm,
    exceedsFreeRadius: calc.exceedsFreeRadius,
    suggestedFee: calc.suggestedFee,
    isEstimated: true,
  };
}

export async function calculateTravelEstimate(
  clientCep: string,
  baseCep: string,
  freeRadiusKm: number,
  fee: number,
  pricePerKm = 0
): Promise<TravelEstimateResult | null> {
  const c1 = cleanCepDigits(clientCep);
  const c2 = cleanCepDigits(baseCep);
  if (c1.length < 8 || c2.length < 8) return null;

  const safeFreeRadius = Math.max(0, Number(freeRadiusKm) || 0);
  const safePricePerKm = Math.max(0, Number(pricePerKm) || 0);

  if (c1 === c2) {
    return {
      distanceKm: 0,
      freeRadiusKm: safeFreeRadius,
      excessKm: 0,
      pricePerKm: safePricePerKm,
      exceedsFreeRadius: false,
      suggestedFee: 0,
      isEstimated: false,
    };
  }

  const [clientCoords, baseCoords] = await Promise.all([
    resolveCepCoords(c1),
    resolveCepCoords(c2),
  ]);

  if (clientCoords && baseCoords) {
    // Fator viário urbano (~1.25x sobre a linha reta Haversine) para aproximar a rota real
    const rawKm = haversineKm(clientCoords, baseCoords) * 1.25;
    const distanceKm = Number(rawKm.toFixed(1));
    const calc = computeSuggestedTravelFee(distanceKm, safeFreeRadius, fee, safePricePerKm);
    return {
      distanceKm,
      freeRadiusKm: safeFreeRadius,
      excessKm: calc.excessKm,
      pricePerKm: calc.pricePerKm,
      exceedsFreeRadius: calc.exceedsFreeRadius,
      suggestedFee: calc.suggestedFee,
      isEstimated: false,
    };
  }

  const fallbackKm = estimateDistanceFromCepNumbers(c1, c2);
  if (fallbackKm === null) return null;

  const calc = computeSuggestedTravelFee(fallbackKm, safeFreeRadius, fee, safePricePerKm);
  return {
    distanceKm: fallbackKm,
    freeRadiusKm: safeFreeRadius,
    excessKm: calc.excessKm,
    pricePerKm: calc.pricePerKm,
    exceedsFreeRadius: calc.exceedsFreeRadius,
    suggestedFee: calc.suggestedFee,
    isEstimated: true,
  };
}

export function calculateTravelFee(
  cep: string,
  baseCep: string,
  freeRadius: number,
  fee: number,
  pricePerKm = 0
) {
  const estKm = estimateDistanceFromCepNumbers(cep, baseCep);
  if (estKm === null) return 0;
  return computeSuggestedTravelFee(estKm, freeRadius, fee, pricePerKm).suggestedFee;
}

export function suggestPrice(
  history: ServiceItem[],
  currentType: string,
  dirtLevel?: string,
  serviceType?: string
) {
  let similar = history.filter(h => {
    if (h.type !== currentType) return false;
    if (serviceType && (h.service_type || (h as any).type)) {
      return h.service_type === serviceType;
    }
    if (dirtLevel && h.dirt_level) return h.dirt_level === dirtLevel;
    return true;
  });
  if (similar.length === 0) {
    similar = history.filter(h => h.type === currentType);
  }
  if (similar.length === 0) return { min: 0, max: 0, avg: 0 };

  const prices = similar.map(s => s.price);
  const avg = prices.reduce((a, b) => a + b, 0) / prices.length;
  const min = Math.min(...prices);
  const max = Math.max(...prices);

  return { min, max, avg };
}
