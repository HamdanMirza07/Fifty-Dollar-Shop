import {
  DEFAULT_BLOG_COVER_IMAGE,
  FIREBASE_CONFIG,
  FIRESTORE_BLOGS_COLLECTION,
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

interface FirestoreRunQueryRow {
  document?: {
    name?: string;
    fields?: Record<string, FirestoreValue>;
    createTime?: string;
    updateTime?: string;
  };
}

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

  const coverCandidate = readString(f, 'coverImage').trim();
  const coverImage =
    coverCandidate &&
    (/^https:\/\//i.test(coverCandidate) ||
      /^http:\/\//i.test(coverCandidate) ||
      coverCandidate.startsWith('/'))
      ? coverCandidate
      : DEFAULT_BLOG_COVER_IMAGE;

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
  )}/databases/${encodeURIComponent(FIRESTORE_DATABASE_ID)}/documents:runQuery`;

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
