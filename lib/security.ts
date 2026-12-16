import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';

let resolvedDataDir: string | null = null;

export function getWritableStudioDataDir(): string {
  if (resolvedDataDir) return resolvedDataDir;
  const preferred = path.resolve(process.cwd(), '.studio-data');
  if (!process.env.VERCEL && !process.env.AWS_LAMBDA_FUNCTION_NAME) {
    try {
      if (!fs.existsSync(preferred)) {
        fs.mkdirSync(preferred, { recursive: true, mode: 0o700 });
      }
      fs.accessSync(preferred, fs.constants.W_OK);
      resolvedDataDir = preferred;
      return resolvedDataDir;
    } catch {
      // Fallback to OS temp dir if workspace root is read-only
    }
  }
  resolvedDataDir = path.join(os.tmpdir(), '.studio-data');
  try {
    if (!fs.existsSync(resolvedDataDir)) {
      fs.mkdirSync(resolvedDataDir, { recursive: true, mode: 0o700 });
    }
  } catch {
    // Ignore if ephemeral FS blocks mkdir
  }
  return resolvedDataDir;
}

function getAdminCredFile(): string {
  return path.join(getWritableStudioDataDir(), 'admin-cred.json');
}

function getCustomersFile(): string {
  return path.join(getWritableStudioDataDir(), 'customers.json');
}

const EPHEMERAL_SESSION_KEY = crypto.randomBytes(32);

function getSessionSigningKey(): Buffer {
  const configured = (process.env.SESSION_SECRET ?? '').trim();
  if (configured.length >= 16) {
    return crypto.createHash('sha256').update(configured).digest();
  }
  return EPHEMERAL_SESSION_KEY;
}

export function sanitizeText(value: unknown, maxLen = 200): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function isValidEmail(email: string): boolean {
  const clean = email.trim();
  if (clean.length < 5 || clean.length > 160) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean);
}

export function sanitizeImageOrAssetUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2_000_000) return '';

  if (
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('/src/assets/')
  ) {
    return trimmed;
  }

  if (
    /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)
  ) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasswordHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function timingSafeCompareSecret(candidate: string, expected: string): boolean {
  const candDigest = crypto.createHash('sha256').update(candidate).digest();
  const expDigest = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(candDigest, expDigest);
}

export interface AuthTokenPayload {
  sub: string;
  role: 'admin' | 'customer';
  iat: number;
  exp: number;
}

export function signAuthToken(
  sub: string,
  role: 'admin' | 'customer',
  ttlSeconds = 60 * 60 * 12
): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: AuthTokenPayload = {
    sub,
    role,
    iat: now,
    exp: now + ttlSeconds,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSigningKey())
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${sig}`;
}

export function verifyAuthToken(token: string | undefined | null): AuthTokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;

  const encodedPayload = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  if (!encodedPayload || !providedSig) return null;

  try {
    const expectedSig = crypto
      .createHmac('sha256', getSessionSigningKey())
      .update(encodedPayload)
      .digest('base64url');

    const a = Buffer.from(providedSig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }

    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as Partial<AuthTokenPayload>;

    if (
      !parsed ||
      typeof parsed.sub !== 'string' ||
      (parsed.role !== 'admin' && parsed.role !== 'customer') ||
      typeof parsed.exp !== 'number' ||
      parsed.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return parsed as AuthTokenPayload;
  } catch {
    return null;
  }
}

export function extractBearerToken(authHeader: string | undefined): string | null {
  if (!authHeader || typeof authHeader !== 'string') return null;
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  return match ? match[1].trim() : null;
}

// --- Admin Credentials Store ---
interface AdminCredRecord {
  passwordHash: string;
  updatedAt: string;
}

let memoryAdminCred: AdminCredRecord | null = null;

function readAdminCred(): AdminCredRecord | null {
  if (memoryAdminCred) return memoryAdminCred;
  try {
    const file = getAdminCredFile();
    if (fs.existsSync(file)) {
      const raw = JSON.parse(fs.readFileSync(file, 'utf8')) as Partial<AdminCredRecord>;
      if (raw && typeof raw.passwordHash === 'string' && raw.passwordHash.includes(':')) {
        memoryAdminCred = {
          passwordHash: raw.passwordHash,
          updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
        };
        return memoryAdminCred;
      }
    }
  } catch {
    // Ignore read error
  }
  return null;
}

function writeAdminCred(record: AdminCredRecord): void {
  memoryAdminCred = record;
  try {
    fs.writeFileSync(getAdminCredFile(), JSON.stringify(record, null, 2), {
      encoding: 'utf8',
      mode: 0o600,
    });
  } catch {
    // Ignore read-only filesystem error
  }
}

export function getAdminAuthStatus(): {
  needsSetup: boolean;
  envPasswordActive: boolean;
} {
  const envPass = (process.env.ADMIN_PASSWORD ?? '').trim();
  if (envPass.length > 0) {
    return { needsSetup: false, envPasswordActive: true };
  }
  const existing = readAdminCred();
  return {
    needsSetup: !existing,
    envPasswordActive: false,
  };
}

export function claimFirstRunAdminPassword(password: string): {
  ok: boolean;
  error?: string;
} {
  const status = getAdminAuthStatus();
  if (!status.needsSetup) {
    return { ok: false, error: 'Admin access has already been configured.' };
  }
  if (password.length < 8 || password.length > 128) {
    return {
      ok: false,
      error: 'Admin key must be between 8 and 128 characters.',
    };
  }
  writeAdminCred({
    passwordHash: hashPassword(password),
    updatedAt: new Date().toISOString(),
  });
  return { ok: true };
}

export function verifyAdminLoginPassword(password: string): boolean {
  if (!password || password.length > 128) return false;
  const envPass = (process.env.ADMIN_PASSWORD ?? '').trim();
  if (envPass.length > 0) {
    return timingSafeCompareSecret(password, envPass);
  }
  const existing = readAdminCred();
  if (!existing) return false;
  return verifyPasswordHash(password, existing.passwordHash);
}

export function updateClaimedAdminPassword(
  currentPassword: string,
  newPassword: string
): { ok: boolean; error?: string } {
  const envPass = (process.env.ADMIN_PASSWORD ?? '').trim();
  if (envPass.length > 0) {
    return {
      ok: false,
      error:
        'Admin login key is managed by server environment Secret (ADMIN_PASSWORD). Update it in your Secrets settings.',
    };
  }
  if (!verifyAdminLoginPassword(currentPassword)) {
    return { ok: false, error: 'Current key does not match.' };
  }
  if (newPassword.length < 8 || newPassword.length > 128) {
    return {
      ok: false,
      error: 'New key must be between 8 and 128 characters.',
    };
  }
  writeAdminCred({
    passwordHash: hashPassword(newPassword),
    updatedAt: new Date().toISOString(),
  });
  return { ok: true };
}

// --- Customer Credentials Store (least-privilege user accounts) ---
interface CustomerRecord {
  email: string;
  name: string;
  passwordHash: string;
  createdAt: string;
}

let memoryCustomers: Record<string, CustomerRecord> | null = null;

function readCustomers(): Record<string, CustomerRecord> {
  if (memoryCustomers) return memoryCustomers;
  try {
    const file = getCustomersFile();
    if (fs.existsSync(file)) {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        memoryCustomers = parsed as Record<string, CustomerRecord>;
        return memoryCustomers;
      }
    }
  } catch {
    // ignore
  }
  memoryCustomers = {};
  return memoryCustomers;
}

function writeCustomers(map: Record<string, CustomerRecord>): void {
  memoryCustomers = map;
  try {
    fs.writeFileSync(getCustomersFile(), JSON.stringify(map, null, 2), {
      encoding: 'utf8',
      mode: 0o600,
    });
  } catch {
    // ignore
  }
}

export function registerCustomerAccount(
  name: string,
  email: string,
  password: string
): { ok: boolean; error?: string; customer?: { email: string; name: string } } {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = sanitizeText(name, 80);
  if (!isValidEmail(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (cleanName.length < 2) {
    return { ok: false, error: 'Please enter your full name.' };
  }
  if (password.length < 8 || password.length > 128) {
    return { ok: false, error: 'Password must be at least 8 characters.' };
  }

  const customers = readCustomers();
  if (customers[cleanEmail]) {
    return { ok: false, error: 'An account with this email already exists.' };
  }

  customers[cleanEmail] = {
    email: cleanEmail,
    name: cleanName,
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  };
  writeCustomers(customers);
  return { ok: true, customer: { email: cleanEmail, name: cleanName } };
}

export function loginCustomerAccount(
  email: string,
  password: string
): { ok: boolean; error?: string; customer?: { email: string; name: string } } {
  const cleanEmail = email.trim().toLowerCase();
  if (!isValidEmail(cleanEmail) || !password) {
    return { ok: false, error: 'Invalid email or password.' };
  }
  const customers = readCustomers();
  const record = customers[cleanEmail];
  if (!record || !verifyPasswordHash(password, record.passwordHash)) {
    return { ok: false, error: 'Invalid email or password.' };
  }
  return { ok: true, customer: { email: record.email, name: record.name } };
}

// --- Sliding Window Rate Limiter ---
const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): boolean {
  const now = Date.now();
  const cutoff = now - windowMs;
  const timestamps = (rateBuckets.get(bucketKey) ?? []).filter((ts) => ts > cutoff);
  if (timestamps.length >= maxRequests) {
    rateBuckets.set(bucketKey, timestamps);
    return false;
  }
  timestamps.push(now);
  rateBuckets.set(bucketKey, timestamps);

  // Prevent unbounded growth across many keys
  if (rateBuckets.size > 5000) {
    const oldestKey = rateBuckets.keys().next().value;
    if (oldestKey) rateBuckets.delete(oldestKey);
  }
  return true;
}

export function getSafeStripePublishableKey(): string {
  const raw = (process.env.STRIPE_PUBLISHABLE_KEY ?? '').trim();
  return /^pk_(test|live)_[A-Za-z0-9]+$/.test(raw) ? raw : '';
}

export function getEnvSecretStatus() {
  return {
    woocommerceConfigured: Boolean(
      (process.env.WOOCOMMERCE_API_KEY ?? '').trim() &&
        (process.env.WOOCOMMERCE_API_SECRET ?? '').trim()
    ),
    stripeConfigured: Boolean((process.env.STRIPE_SECRET_KEY ?? '').trim()),
    stripePublishableConfigured: Boolean((process.env.STRIPE_PUBLISHABLE_KEY ?? '').trim()),
    stripeWebhookConfigured: Boolean((process.env.STRIPE_WEBHOOK_SECRET ?? '').trim()),
    metaConfigured: Boolean((process.env.META_ACCESS_TOKEN ?? '').trim()),
    adminEnvConfigured: Boolean((process.env.ADMIN_PASSWORD ?? '').trim()),
    sessionSecretConfigured: (process.env.SESSION_SECRET ?? '').trim().length >= 16,
  };
}
