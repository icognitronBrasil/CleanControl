export function formatPhone(phone?: string | null): string {
  if (!phone) return '';
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 11) {
    return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2, 7)}-${cleaned.slice(7)}`;
  }
  if (cleaned.length === 10) {
    return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2, 6)}-${cleaned.slice(6)}`;
  }
  return phone;
}

export function formatCEP(cep?: string | null): string {
  if (!cep) return '';
  const cleaned = cep.replace(/\D/g, '');
  if (cleaned.length === 8) {
    return `${cleaned.slice(0, 5)}-${cleaned.slice(5)}`;
  }
  return cep;
}

export function formatDocument(doc?: string | null): string {
  if (!doc) return '';
  const cleaned = doc.replace(/\D/g, '');
  if (cleaned.length === 11) {
    return `${cleaned.slice(0, 3)}.${cleaned.slice(3, 6)}.${cleaned.slice(6, 9)}-${cleaned.slice(9)}`;
  }
  if (cleaned.length === 14) {
    return `${cleaned.slice(0, 2)}.${cleaned.slice(2, 5)}.${cleaned.slice(5, 8)}/${cleaned.slice(8, 12)}-${cleaned.slice(12)}`;
  }
  return doc;
}

export function formatCurrency(value?: number | string | null): string {
  if (value === null || value === undefined) return '0,00';
  const numValue = typeof value === 'string' ? parseFloat(value) : value;
  if (isNaN(numValue)) return '0,00';
  return numValue.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export interface ClientAddressField {
  key: 'address' | 'number' | 'complement' | 'bairro' | 'cidade' | 'estado' | 'cep';
  label: string;
  value: string;
}

export function getClientAddressFields(client?: {
  address?: string | null;
  address_number?: string | null;
  address_complement?: string | null;
  bairro?: string | null;
  cidade?: string | null;
  estado?: string | null;
  cep?: string | null;
} | null): ClientAddressField[] {
  if (!client) return [];
  const fields: ClientAddressField[] = [];
  if (client.address && client.address.trim()) {
    fields.push({ key: 'address', label: 'Rua / Logradouro', value: client.address.trim() });
  }
  if (client.address_number && client.address_number.trim()) {
    fields.push({ key: 'number', label: 'Número', value: client.address_number.trim() });
  }
  if (client.address_complement && client.address_complement.trim()) {
    fields.push({ key: 'complement', label: 'Complemento', value: client.address_complement.trim() });
  }
  if (client.bairro && client.bairro.trim()) {
    fields.push({ key: 'bairro', label: 'Bairro', value: client.bairro.trim() });
  }
  if (client.cidade && client.cidade.trim()) {
    fields.push({ key: 'cidade', label: 'Cidade', value: client.cidade.trim() });
  }
  if (client.estado && client.estado.trim()) {
    fields.push({ key: 'estado', label: 'Estado (UF)', value: client.estado.trim().toUpperCase() });
  }
  if (client.cep && client.cep.trim()) {
    fields.push({ key: 'cep', label: 'CEP', value: formatCEP(client.cep.trim()) });
  }
  return fields;
}

export function groupAddressFieldsIntoRows(
  fields: ClientAddressField[]
): Array<[ClientAddressField, ClientAddressField | null]> {
  const rows: Array<[ClientAddressField, ClientAddressField | null]> = [];
  for (let i = 0; i < fields.length; i += 2) {
    rows.push([fields[i], fields[i + 1] || null]);
  }
  return rows;
}
