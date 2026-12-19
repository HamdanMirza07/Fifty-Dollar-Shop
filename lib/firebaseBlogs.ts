import {
  DEFAULT_BLOG_COVER_IMAGE,
  FIREBASE_CONFIG,
  FIRESTORE_BLOGS_COLLECTION,
  FIRESTORE_BLOG_IMAGES_COLLECTION,
  FIRESTORE_DATABASE_ID,
} from '../src/lib/firebaseConfig.ts';
import type { BlogPost } from '../src/data/blogs.ts';
import { getServerBlogs } from './storeState.ts';

interface FirestoreValue {
  stringValue?: string;
  booleanValue?: boolean;
  integerValue?: string;
  doubleValue?: number;
  timestampValue?: string;
  arrayValue?: { values?: FirestoreValue[] };
}

interface FirestoreDocPayload {
  name?: string;
  fields?: Record<string, FirestoreValue>;
  createTime?: string;
  updateTime?: string;
}

interface FirestoreRunQueryRow {
  document?: FirestoreDocPayload;
}

const VALID_IMAGE_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

let cachedBlogs: BlogPost[] | null = null;
let cacheExpiresAt = 0;
const CACHE_TTL_MS = 15_000;

export function invalidateFirebaseBlogsCache(): void {
  cachedBlogs = null;
  cacheExpiresAt = 0;
}

function readString(fields: Record<string, FirestoreValue>, key: string): string {
  const val = fields[key];
  if (typeof val?.stringValue === 'string') return val.stringValue;
  if (typeof val?.timestampValue === 'string') return val.timestampValue;
  return '';
}

function readBoolean(fields: Record<string, FirestoreValue>, key: string): boolean {
  return Boolean(fields[key]?.booleanValue);
}

function readStringArray(fields: Record<string, FirestoreValue>, key: string): string[] {
  const values = fields[key]?.arrayValue?.values;
  if (!Array.isArray(values)) return [];
  return values
    .map((v) => (typeof v?.stringValue === 'string' ? v.stringValue.trim() : ''))
    .filter((s) => s.length > 0);
}

function safeImageUrl(raw: string, fallback = ''): string {
  const trimmed = raw.trim();
  if (
    trimmed &&
    (/^https:\/\//i.test(trimmed) || /^http:\/\//i.test(trimmed) || trimmed.startsWith('/'))
  ) {
    return trimmed;
  }
  return fallback;
}

function parseFirestoreDoc(row: FirestoreRunQueryRow): BlogPost | null {
  const doc = row.document;
  if (!doc?.fields) return null;
  const f = doc.fields;
  const docNameId = doc.name?.split('/').pop() ?? '';
  const id = readString(f, 'id').trim() || docNameId;
  const slug = readString(f, 'slug').trim();
  const title = readString(f, 'title').trim();
  if (!id || !slug || !title) return null;

  const rawUpdated = readString(f, 'updatedAt') || doc.updateTime || '';
  const updatedAt =
    rawUpdated && !Number.isNaN(Date.parse(rawUpdated))
      ? new Date(rawUpdated).toISOString()
      : undefined;

  const coverImage = safeImageUrl(readString(f, 'coverImage'), DEFAULT_BLOG_COVER_IMAGE);
  const infographicImage = safeImageUrl(readString(f, 'infographicImage'), '');
  const infographicAlt = readString(f, 'infographicAlt').trim() || `${title} infographic`;

  return {
    id,
    slug,
    title,
    excerpt: readString(f, 'excerpt') || title,
    content: readString(f, 'content') || readString(f, 'excerpt') || title,
    category: readString(f, 'category') || 'Gift Guides',
    author: readString(f, 'author') || 'Fifty Dollar Shop Editorial',
    publishedAt: readString(f, 'publishedAt') || 'Dec 18, 2026',
    ...(updatedAt ? { updatedAt } : {}),
    readTime: readString(f, 'readTime') || '3 min read',
    coverImage,
    imageAlt: readString(f, 'imageAlt') || title,
    ...(infographicImage ? { infographicImage, infographicAlt } : {}),
    tags: readStringArray(f, 'tags'),
    featured: readBoolean(f, 'featured'),
  };
}

function sortBlogsNewestFirst(posts: BlogPost[]): BlogPost[] {
  return [...posts].sort((a, b) => {
    const aTime = Date.parse(a.publishedAt || a.updatedAt || '');
    const bTime = Date.parse(b.publishedAt || b.updatedAt || '');
    return (Number.isNaN(bTime) ? 0 : bTime) - (Number.isNaN(aTime) ? 0 : aTime);
  });
}

/**
 * Fetches published blog posts from Firestore project `fifty-dollar-shop` using the
 * public Firestore REST API (no Admin SDK / no IAM service account required).
 * Falls back cleanly to local server store/seed if Firestore is empty or rules are not published yet.
 */
export async function getPublishedBlogsAsync(options?: {
  bypassCache?: boolean;
}): Promise<{ blogs: BlogPost[]; source: 'firestore' | 'fallback' }> {
  const bypassCache = Boolean(options?.bypassCache);
  if (!bypassCache && cachedBlogs && Date.now() < cacheExpiresAt) {
    return { blogs: cachedBlogs, source: 'firestore' };
  }

  const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    FIREBASE_CONFIG.projectId
  )}/databases/${encodeURIComponent(FIRESTORE_DATABASE_ID)}/documents:runQuery?key=${encodeURIComponent(
    FIREBASE_CONFIG.apiKey
  )}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: FIRESTORE_BLOGS_COLLECTION }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'status' },
              op: 'EQUAL',
              value: { stringValue: 'published' },
            },
          },
          limit: 200,
        },
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      return { blogs: getServerBlogs(), source: 'fallback' };
    }

    const rows = (await res.json()) as FirestoreRunQueryRow[];
    if (!Array.isArray(rows)) {
      return { blogs: getServerBlogs(), source: 'fallback' };
    }

    const parsed = rows
      .map(parseFirestoreDoc)
      .filter((b): b is BlogPost => b !== null);

    if (parsed.length === 0) {
      return { blogs: getServerBlogs(), source: 'fallback' };
    }

    const sorted = sortBlogsNewestFirst(parsed);
    cachedBlogs = sorted;
    cacheExpiresAt = Date.now() + CACHE_TTL_MS;
    return { blogs: sorted, source: 'firestore' };
  } catch {
    return { blogs: getServerBlogs(), source: 'fallback' };
  } finally {
    clearTimeout(timeout);
  }
}

export type BlogImageFetchResult =
  | { ok: true; contentType: string; buffer: Buffer }
  | { ok: false; reason: 'invalid_id' | 'permission_denied' | 'not_found' | 'invalid_payload' | 'upstream_error' };

/**
 * Fetches a hosted blog cover or infographic image stored in Firestore `blog_images/{imageId}`.
 * Distinguishes public rule denial (`permission_denied`) vs missing document (`not_found`).
 */
export async function getBlogImageFetchResult(
  rawImageId: string
): Promise<BlogImageFetchResult> {
  const imageId = rawImageId.trim();
  if (!VALID_IMAGE_ID_RE.test(imageId)) {
    return { ok: false, reason: 'invalid_id' };
  }

  const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    FIREBASE_CONFIG.projectId
  )}/databases/${encodeURIComponent(
    FIRESTORE_DATABASE_ID
  )}/documents/${encodeURIComponent(FIRESTORE_BLOG_IMAGES_COLLECTION)}/${encodeURIComponent(
    imageId
  )}?key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(endpoint, { signal: controller.signal });
    if (!res.ok) {
      if (res.status === 403) {
        return { ok: false, reason: 'permission_denied' };
      }
      if (res.status === 404) {
        return { ok: false, reason: 'not_found' };
      }
      return { ok: false, reason: 'upstream_error' };
    }
    const doc = (await res.json()) as FirestoreDocPayload;
    if (!doc?.fields) {
      return { ok: false, reason: 'not_found' };
    }
    let contentType = readString(doc.fields, 'contentType').trim().toLowerCase();
    if (contentType === 'image/jpg') {
      contentType = 'image/jpeg';
    }
    let rawBase64 = readString(doc.fields, 'dataBase64').trim();
    const dataPrefixMatch = /^data:(image\/[a-z0-9.+-]+);base64,/i.exec(rawBase64);
    if (dataPrefixMatch) {
      if (!contentType) {
        contentType = dataPrefixMatch[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : dataPrefixMatch[1].toLowerCase();
      }
      rawBase64 = rawBase64.slice(dataPrefixMatch[0].length);
    }
    const cleanedBase64 = rawBase64.replace(/\s+/g, '');
    if (!ALLOWED_IMAGE_MIMES.has(contentType) || !cleanedBase64) {
      return { ok: false, reason: 'invalid_payload' };
    }
    const buffer = Buffer.from(cleanedBase64, 'base64');
    if (buffer.length === 0) {
      return { ok: false, reason: 'invalid_payload' };
    }
    return {
      ok: true,
      contentType,
      buffer,
    };
  } catch {
    return { ok: false, reason: 'upstream_error' };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Serves a hosted blog cover or infographic image stored in Firestore `blog_images/{imageId}`.
 * Returns binary buffer + validated MIME type for `GET /api/blogs?image={imageId}`.
 */
export async function getBlogImageBinaryAsync(
  rawImageId: string
): Promise<{ contentType: string; buffer: Buffer } | null> {
  const result = await getBlogImageFetchResult(rawImageId);
  if (!result.ok) {
    return null;
  }
  return {
    contentType: result.contentType,
    buffer: result.buffer,
  };
}
