import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Firestore,
  type Timestamp,
} from 'firebase/firestore';
import {
  DEFAULT_BLOG_COVER_IMAGE,
  FIREBASE_CONFIG,
  FIRESTORE_BLOGS_COLLECTION,
  FIRESTORE_DATABASE_ID,
} from './firebaseConfig';
import { SEED_BLOGS, slugifyBlogTitle, type BlogPost } from '../data/blogs';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

let cachedApp: FirebaseApp | null = null;
let cachedDb: Firestore | null = null;
let cachedAuth: Auth | null = null;
let connectionTested = false;

export function getFirebaseApp(): FirebaseApp {
  if (cachedApp) return cachedApp;
  const existing = getApps();
  cachedApp = existing.length > 0 ? existing[0] : initializeApp(FIREBASE_CONFIG);
  return cachedApp;
}

export function getFirebaseDb(): Firestore {
  if (cachedDb) return cachedDb;
  const app = getFirebaseApp();
  cachedDb =
    FIRESTORE_DATABASE_ID === '(default)'
      ? getFirestore(app)
      : getFirestore(app, FIRESTORE_DATABASE_ID);
  return cachedDb;
}

export function getFirebaseAuth(): Auth {
  if (cachedAuth) return cachedAuth;
  cachedAuth = getAuth(getFirebaseApp());
  return cachedAuth;
}

export const db = getFirebaseDb();
export const auth = getFirebaseAuth();

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const user = auth.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: user?.uid ?? null,
      email: user?.email ?? null,
      emailVerified: user?.emailVerified ?? null,
      isAnonymous: user?.isAnonymous ?? null,
      tenantId: user?.tenantId ?? null,
      providerInfo:
        user?.providerData?.map((provider) => ({
          providerId: provider.providerId ?? null,
          email: provider.email ?? null,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  if (connectionTested || typeof window === 'undefined') return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration for fifty-dollar-shop.');
    }
  }
}

export async function signInWithGoogleFirebase(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

// --- Blueprint-Synchronized Sanitization ---
const VALID_ID_RE = /^[a-zA-Z0-9_-]+$/;
const VALID_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function clampStr(value: unknown, maxLen: number, fallback: string): string {
  const cleaned = typeof value === 'string' ? value.trim() : '';
  const finalStr = cleaned.length > 0 ? cleaned : fallback;
  return finalStr.slice(0, maxLen);
}

function sanitizeDocId(rawId: unknown, slugFallback: string): string {
  const raw = typeof rawId === 'string' ? rawId.trim() : '';
  const normalized = raw.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
  if (normalized && VALID_ID_RE.test(normalized)) {
    return normalized.slice(0, 128);
  }
  const slugSafe = slugFallback.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
  return (slugSafe || `blog-${Date.now()}`).slice(0, 128);
}

function sanitizeBlogSlug(rawSlug: unknown, title: string): string {
  const base =
    typeof rawSlug === 'string' && rawSlug.trim().length > 0 ? rawSlug.trim() : title;
  const slug = slugifyBlogTitle(base).slice(0, 180).replace(/^-+|-+$/g, '');
  if (slug && VALID_SLUG_RE.test(slug)) {
    return slug;
  }
  return `article-${Date.now()}`;
}

function sanitizeCoverImageUrl(raw: unknown): string {
  const url = typeof raw === 'string' ? raw.trim() : '';
  if (
    url.length > 0 &&
    url.length <= 2048 &&
    (/^https:\/\//i.test(url) || /^http:\/\//i.test(url) || url.startsWith('/'))
  ) {
    return url;
  }
  return DEFAULT_BLOG_COVER_IMAGE;
}

function sanitizeTags(raw: unknown, fallbackCategory: string): string[] {
  if (!Array.isArray(raw)) {
    return [fallbackCategory.slice(0, 50)];
  }
  const cleaned = raw
    .map((t) => (typeof t === 'string' ? t.trim().slice(0, 50) : ''))
    .filter((t) => t.length > 0)
    .slice(0, 16);
  return cleaned;
}

function buildBlogWritePayload(blog: BlogPost) {
  const title = clampStr(blog.title, 220, 'Untitled Article');
  const slug = sanitizeBlogSlug(blog.slug, title);
  const id = sanitizeDocId(blog.id, slug);
  const content = clampStr(blog.content, 40000, blog.excerpt || title);
  const excerpt = clampStr(blog.excerpt, 600, content.replace(/#+\s*/g, '').slice(0, 180));
  const category = clampStr(blog.category, 60, 'Gift Guides');
  const author = clampStr(blog.author, 80, 'Fifty Dollar Shop Editorial');
  const publishedAt = clampStr(
    blog.publishedAt,
    40,
    new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
    })
  );
  const words = content.split(/\s+/).filter(Boolean).length;
  const computedReadTime = `${Math.max(1, Math.ceil(words / 180))} min read`;
  const readTime = clampStr(blog.readTime, 30, computedReadTime);
  const coverImage = sanitizeCoverImageUrl(blog.coverImage);
  const imageAlt = clampStr(blog.imageAlt, 220, title);
  const tags = sanitizeTags(blog.tags, category);
  const featured = Boolean(blog.featured);

  return {
    id,
    slug,
    title,
    excerpt,
    content,
    category,
    author,
    publishedAt,
    readTime,
    coverImage,
    imageAlt,
    tags,
    featured,
    status: 'published' as const,
  };
}

function mapFirestoreDocToBlog(docId: string, data: Record<string, unknown>): BlogPost | null {
  const title = typeof data.title === 'string' ? data.title.trim() : '';
  const slug = typeof data.slug === 'string' ? data.slug.trim() : '';
  if (!title || !slug) return null;

  let updatedAt: string | undefined;
  const rawUpdated = data.updatedAt as Timestamp | string | undefined;
  if (rawUpdated && typeof rawUpdated === 'object' && typeof rawUpdated.toDate === 'function') {
    updatedAt = rawUpdated.toDate().toISOString();
  } else if (typeof rawUpdated === 'string' && !Number.isNaN(Date.parse(rawUpdated))) {
    updatedAt = new Date(rawUpdated).toISOString();
  }

  return {
    id: typeof data.id === 'string' && data.id.trim() ? data.id.trim() : docId,
    slug,
    title,
    excerpt: typeof data.excerpt === 'string' ? data.excerpt : '',
    content: typeof data.content === 'string' ? data.content : '',
    category: typeof data.category === 'string' ? data.category : 'Gift Guides',
    author: typeof data.author === 'string' ? data.author : 'Fifty Dollar Shop Editorial',
    publishedAt: typeof data.publishedAt === 'string' ? data.publishedAt : '',
    ...(updatedAt ? { updatedAt } : {}),
    readTime: typeof data.readTime === 'string' ? data.readTime : '3 min read',
    coverImage: sanitizeCoverImageUrl(data.coverImage),
    imageAlt: typeof data.imageAlt === 'string' && data.imageAlt.trim() ? data.imageAlt : title,
    tags: Array.isArray(data.tags)
      ? data.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
      : [],
    featured: Boolean(data.featured),
  };
}

function sortBlogsNewestFirst(posts: BlogPost[]): BlogPost[] {
  return [...posts].sort((a, b) => {
    const aTime = Date.parse(a.publishedAt || a.updatedAt || '');
    const bTime = Date.parse(b.publishedAt || b.updatedAt || '');
    const aVal = Number.isNaN(aTime) ? 0 : aTime;
    const bVal = Number.isNaN(bTime) ? 0 : bTime;
    return bVal - aVal;
  });
}

export async function fetchPublishedBlogsFromFirestore(): Promise<BlogPost[]> {
  try {
    const q = query(
      collection(db, FIRESTORE_BLOGS_COLLECTION),
      where('status', '==', 'published'),
      limit(200)
    );
    const snap = await getDocs(q);
    const posts: BlogPost[] = [];
    snap.forEach((docSnap) => {
      const mapped = mapFirestoreDocToBlog(docSnap.id, docSnap.data() as Record<string, unknown>);
      if (mapped) posts.push(mapped);
    });
    return sortBlogsNewestFirst(posts);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, FIRESTORE_BLOGS_COLLECTION);
  }
}

export async function saveBlogToFirestore(blog: BlogPost): Promise<BlogPost> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with Google to save blogs to Firebase.');
  }
  const fields = buildBlogWritePayload(blog);
  const docPath = `${FIRESTORE_BLOGS_COLLECTION}/${fields.id}`;
  const ref = doc(db, FIRESTORE_BLOGS_COLLECTION, fields.id);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const { id: _id, ...updatable } = fields;
      await updateDoc(ref, {
        ...updatable,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...fields,
        authorUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return {
      ...blog,
      id: fields.id,
      slug: fields.slug,
      title: fields.title,
      excerpt: fields.excerpt,
      content: fields.content,
      category: fields.category,
      author: fields.author,
      publishedAt: fields.publishedAt,
      readTime: fields.readTime,
      coverImage: fields.coverImage,
      imageAlt: fields.imageAlt,
      tags: fields.tags,
      featured: fields.featured,
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function syncBlogsBulkToFirestore(blogs: BlogPost[]): Promise<number> {
  let synced = 0;
  for (const blog of blogs) {
    await saveBlogToFirestore(blog);
    synced += 1;
  }
  return synced;
}

export async function deleteBlogFromFirestore(blogId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with Google to delete blogs from Firebase.');
  }
  const cleanId = sanitizeDocId(blogId, blogId);
  const docPath = `${FIRESTORE_BLOGS_COLLECTION}/${cleanId}`;
  try {
    await deleteDoc(doc(db, FIRESTORE_BLOGS_COLLECTION, cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function seedDefaultBlogsInFirestore(): Promise<number> {
  return syncBlogsBulkToFirestore(SEED_BLOGS);
}
