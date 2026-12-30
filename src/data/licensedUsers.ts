// Arquivo de usuários pagantes criptografado (XOR + Base64)
// Para adicionar ou atualizar clientes pagantes, edite scripts/manage-licenses.mjs e execute:
// node scripts/manage-licenses.mjs

const SECRET_KEY = 'CleanControl#2026!Licenca';

// Payload criptografado contendo: [{ email, password, companyName, expiresAt }]
const ENCRYPTED_LICENSES_PAYLOAD = 'GBdHBAMiBgJWSE0BRl5ZQUVAPAAPCgBbVgMLCAAHL0ENGx9NQAFCUUFFViMbB0dUQQwmAAwSHSJdXkZETUABUV9fRkAiEC0EAwZDeU4oBAIqHB0VUENORkpAW0REPygXR1RBU3NeUkxfcUJdRFBDTkdXRltVRAUNQV9MQRxvF0cEAyIGAlZITQ1XXUNQRFQhKQQIDwoNbQ8KDExvTR4VARwbTEBUEAwDLR0MFlxTU3VOSUMNLAIeFRwWIkJfVRAMAy0dDBZMT0MmFBUIHCYcLwBQVU4RAgIFGxB+RFBVTE9DJwkTCA0mJgpWSE0vYB9kegFpYVAxMEweTThOAAwPKgNMTlAKGWNVXVNfTWIKDAhMT0MzDRYSGSwdClZITV0RAQQHAANgSwAKAxMALRUrAAMmTVRWBgofV1cSHhRENBkKFwsQIDdOX0Ncc11ZWUJeQRELEh4URSkfCgYLKgVhVkdDEx4=';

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
  deviceId?: string;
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
  password: string,
  currentDeviceId?: string
): { valid: boolean; reason?: 'not_found' | 'expired' | 'wrong_device'; user?: LicensedUser } {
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

  if (found.deviceId && currentDeviceId && found.deviceId.trim() !== currentDeviceId.trim()) {
    return { valid: false, reason: 'wrong_device', user: found };
  }

  return { valid: true, user: found };
}

const GITHUB_LICENSES_URL =
  'https://raw.githubusercontent.com/icognitronBrasil/CleanControl/main/src/data/licensedUsers.ts';

export async function fetchAndVerifyLicensedUser(
  email: string,
  password: string,
  currentDeviceId?: string
): Promise<{ valid: boolean; reason?: 'not_found' | 'expired' | 'wrong_device'; user?: LicensedUser }> {
  try {
    const res = await fetch(`${GITHUB_LICENSES_URL}?t=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) {
      const text = await res.text();
      const match = text.match(/const ENCRYPTED_LICENSES_PAYLOAD = '(.*?)';/);
      if (match && match[1]) {
        const json = xorDecrypt(match[1], SECRET_KEY);
        const remoteUsers: LicensedUser[] = JSON.parse(json);
        if (Array.isArray(remoteUsers)) {
          const normalizedEmail = email.trim().toLowerCase();
          const found = remoteUsers.find(
            (u) => u.email.trim().toLowerCase() === normalizedEmail && u.password === password
          );
          if (!found) return { valid: false, reason: 'not_found' };
          const expiry = new Date(`${found.expiresAt}T23:59:59`);
          if (isNaN(expiry.getTime()) || Date.now() > expiry.getTime()) {
            return { valid: false, reason: 'expired', user: found };
          }
          if (found.deviceId && currentDeviceId && found.deviceId.trim() !== currentDeviceId.trim()) {
            return { valid: false, reason: 'wrong_device', user: found };
          }
          return { valid: true, user: found };
        }
      }
    }
  } catch {
    // Offline fallback para a lista local embutida
  }
  return verifyLicensedUser(email, password, currentDeviceId);
}
