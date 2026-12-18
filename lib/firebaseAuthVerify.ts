import { FIREBASE_CONFIG } from '../src/lib/firebaseConfig.ts';

export const ALLOWED_ADMIN_EMAILS = new Set<string>([
  'hamdan7394@gmail.com',
  'xworkgroup123@gmail.com',
]);

interface IdentityToolkitUser {
  localId?: string;
  email?: string;
  emailVerified?: boolean;
  displayName?: string;
}

interface IdentityToolkitLookupResponse {
  users?: IdentityToolkitUser[];
  error?: { message?: string };
}

/**
 * Verifies a Firebase Auth ID token directly with Google Identity Toolkit
 * (no Admin SDK or service account key required).
 * Grants admin access ONLY when emailVerified is true and email matches ALLOWED_ADMIN_EMAILS.
 */
export async function verifyFirebaseAdminIdToken(
  idToken: string
): Promise<{ ok: true; uid: string; email: string } | { ok: false; error: string }> {
  const cleanToken = typeof idToken === 'string' ? idToken.trim() : '';
  if (!cleanToken || cleanToken.length > 4096) {
    return { ok: false, error: 'Valid Google sign-in token is required.' };
  }

  const endpoint = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
    FIREBASE_CONFIG.apiKey
  )}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: cleanToken }),
      signal: controller.signal,
    });

    if (!res.ok) {
      return { ok: false, error: 'Google sign-in token could not be verified.' };
    }

    const data = (await res.json()) as IdentityToolkitLookupResponse;
    const user = Array.isArray(data.users) && data.users.length === 1 ? data.users[0] : null;
    if (!user || !user.localId || !user.email) {
      return { ok: false, error: 'Invalid Google account response.' };
    }

    if (user.emailVerified !== true) {
      return { ok: false, error: 'Your Google email address must be verified.' };
    }

    const normalizedEmail = user.email.trim().toLowerCase();
    if (!ALLOWED_ADMIN_EMAILS.has(normalizedEmail)) {
      return {
        ok: false,
        error: `Access denied for ${normalizedEmail}. Sign in with an authorized admin email (hamdan7394@gmail.com).`,
      };
    }

    return { ok: true, uid: user.localId, email: normalizedEmail };
  } catch {
    return { ok: false, error: 'Unable to reach Google authentication servers right now.' };
  } finally {
    clearTimeout(timeout);
  }
}
