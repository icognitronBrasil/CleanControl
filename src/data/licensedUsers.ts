// Arquivo de usuários pagantes criptografado (XOR + Base64)
// Para adicionar ou atualizar clientes pagantes, edite scripts/manage-licenses.mjs e execute:
// node scripts/manage-licenses.mjs

const SECRET_KEY = 'CleanControl#2026!Licenca';

// Payload criptografado contendo: [{ email, password, companyName, expiresAt }]
const ENCRYPTED_LICENSES_PAYLOAD = 'GBdHBAMiBgJWSE0BRl5ZQUVAPAAPCgBbVgMLCAAHL0ENGx9NQAFCUUFFViMbB0dUQQwmAAwSHSJdXkZETUABUV9fRkAiEC0EAwZDeU4oBAIqHB0VUENORkpAW0REPygXR1RBU3NeUkxfcUJdRFASQFgQVV9XSCBLWUcPFw4wDhcUAwMIAxUbA0JAXV0QGgM8CBAWGQwTJ05fQw83AB1GQl1aAR4SUVlMPAgNHCACDCZOX0MPNwAdVl5NCVtCWUBTUg0dQV9MUVFxW0hQXG5cXlYPQxcBV11TX01uU0EAGyMGLg0MDUAgAANWXk0cQkFDRVlTKEtZR19RUndZU0NCYQwBGQIOAlp8UV9TA3ZLFwAdFwRhQEcEFjMGHBEBLhgBCBIABhN7RFNUQ1FYYRE4';

function xorDecrypt(encodedBase64: string, key: string): string {
  try {
    const bin = atob(encodedBase64);
    let out = '';
    for (let i = 0; i < bin.length; i++) {
      out += String.fromCharCode(bin.charCodeAt(i) ^ key.charCodeAt(i % key.length));
    }
    return out;
  } catch {
    return '[]';
  }
}

export interface LicensedUser {
  email: string;
  password: string;
  companyName: string;
  expiresAt: string; // YYYY-MM-DD
}

export function getLicensedUsers(): LicensedUser[] {
  try {
    const json = xorDecrypt(ENCRYPTED_LICENSES_PAYLOAD, SECRET_KEY);
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function verifyLicensedUser(
  email: string,
  password: string
): { valid: boolean; reason?: 'not_found' | 'expired'; user?: LicensedUser } {
  const users = getLicensedUsers();
  const normalizedEmail = email.trim().toLowerCase();
  const found = users.find(
    (u) => u.email.trim().toLowerCase() === normalizedEmail && u.password === password
  );

  if (!found) {
    return { valid: false, reason: 'not_found' };
  }

  const expiry = new Date(`${found.expiresAt}T23:59:59`);
  if (isNaN(expiry.getTime()) || Date.now() > expiry.getTime()) {
    return { valid: false, reason: 'expired', user: found };
  }

  return { valid: true, user: found };
}
