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
  FIRESTORE_BLOG_IMAGES_COLLECTION,
  FIRESTORE_DATABASE_ID,
  PUBLIC_SITE_ORIGIN,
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
const DATA_IMAGE_URL_RE = /^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/i;
const MAX_IMAGE_BASE64_LEN = 900_000;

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

function sanitizeHostedImageUrl(raw: unknown, fallback = DEFAULT_BLOG_COVER_IMAGE): string {
  const url = typeof raw === 'string' ? raw.trim() : '';
  if (
    url.length > 0 &&
    url.length <= 2048 &&
    (/^https:\/\//i.test(url) || /^http:\/\//i.test(url) || url.startsWith('/'))
  ) {
    return url;
  }
  return fallback;
}

function sanitizeTags(raw: unknown, fallbackCategory: string): string[] {
  if (!Array.isArray(raw)) {
    return [fallbackCategory.slice(0, 50)];
  }
  return raw
    .map((t) => (typeof t === 'string' ? t.trim().slice(0, 50) : ''))
    .filter((t) => t.length > 0)
    .slice(0, 16);
}

async function compressDataUrlIfNeeded(dataUrl: string): Promise<string> {
  if (typeof window === 'undefined' || dataUrl.length <= MAX_IMAGE_BASE64_LEN) {
    return dataUrl;
  }
  const isPng = /^data:image\/png;/i.test(dataUrl);
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve(dataUrl);
    img.onload = () => {
      const mimes = isPng ? (['image/png', 'image/jpeg'] as const) : (['image/jpeg'] as const);
      const steps = [
        { maxW: 1100, q: 0.78 },
        { maxW: 960, q: 0.7 },
        { maxW: 800, q: 0.62 },
        { maxW: 680, q: 0.55 },
      ];
      for (const mime of mimes) {
        for (const step of steps) {
          const scale = img.width > step.maxW ? step.maxW / img.width : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) break;
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          try {
            const candidate =
              mime === 'image/png' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', step.q);
            if (candidate.length <= MAX_IMAGE_BASE64_LEN) {
              resolve(candidate);
              return;
            }
          } catch {
            break;
          }
        }
      }
      resolve(dataUrl);
    };
    img.src = dataUrl;
  });
}

function buildHostedImageUrl(imageId: string): string {
  const version = Date.now().toString(36);
  return `${PUBLIC_SITE_ORIGIN}/api/blogs?image=${encodeURIComponent(imageId)}&v=${version}`;
}

function extractHostedBlogImageId(url: string): string | null {
  const trimmed = typeof url === 'string' ? url.trim() : '';
  if (!trimmed) return null;
  const match = /[?&]image=([a-zA-Z0-9_-]{1,128})(?:&|$)/.exec(trimmed);
  return match ? match[1] : null;
}

async function checkPublicBlogImageAccess(
  imageId: string
): Promise<'ok' | 'permission_denied' | 'not_found' | 'network_error'> {
  if (typeof fetch !== 'function') return 'ok';
  const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    FIREBASE_CONFIG.projectId
  )}/databases/${encodeURIComponent(
    FIRESTORE_DATABASE_ID
  )}/documents/${encodeURIComponent(FIRESTORE_BLOG_IMAGES_COLLECTION)}/${encodeURIComponent(
    imageId
  )}?key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}`;
  try {
    const res = await fetch(endpoint, { method: 'GET', cache: 'no-store' });
    if (res.ok) return 'ok';
    if (res.status === 403) return 'permission_denied';
    if (res.status === 404) return 'not_found';
    return 'network_error';
  } catch {
    return 'network_error';
  }
}

/**
 * Stores a data-URL image inside Firestore `blog_images/{imageId}` (no Firebase Storage billing required)
 * and returns a permanent public HTTPS URL served via `/api/blogs?image={imageId}`.
 */
export async function uploadBlogImageToFirestore(
  imageInput: string,
  preferredId: string
): Promise<string> {
  const raw = typeof imageInput === 'string' ? imageInput.trim() : '';
  if (!raw) return '';
  if (!raw.startsWith('data:')) {
    return sanitizeHostedImageUrl(raw, '');
  }

  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with Google to upload blog images to Firebase.');
  }

  const compactUrl = await compressDataUrlIfNeeded(raw);
  const match = DATA_IMAGE_URL_RE.exec(compactUrl);
  if (!match) {
    throw new Error('Unsupported blog image format. Use JPG, PNG, WebP, or GIF.');
  }

  const rawMime = match[1].toLowerCase();
  const contentType = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
  const dataBase64 = match[2].replace(/\s+/g, '');

  if (!dataBase64 || dataBase64.length > MAX_IMAGE_BASE64_LEN) {
    throw new Error(
      'Blog image is still too large after compression (limit ~650 KB). Please resize or export as JPG.'
    );
  }

  const imageId = sanitizeDocId(preferredId, `img-${Date.now()}`);
  const docPath = `${FIRESTORE_BLOG_IMAGES_COLLECTION}/${imageId}`;
  try {
    await setDoc(doc(db, FIRESTORE_BLOG_IMAGES_COLLECTION, imageId), {
      id: imageId,
      contentType,
      dataBase64,
      authorUid: user.uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }

  const publicAccess = await checkPublicBlogImageAccess(imageId);
  if (publicAccess === 'permission_denied') {
    throw new Error(
      `Uploaded blog_images/${imageId}, but public reads returned 403 PERMISSION_DENIED. Publish firestore.rules in Firebase Console (${FIREBASE_CONFIG.projectId}) with "allow get: if isValidId(imageId);" under match /blog_images/{imageId}.`
    );
  }

  return buildHostedImageUrl(imageId);
}

async function resolveHostedContentImages(content: string, slug: string): Promise<string> {
  const regex = /!\[([^\]]*)\]\((data:image\/[^)]+)\)/gi;
  const matches = Array.from(content.matchAll(regex));
  if (matches.length === 0) return content;

  let result = content;
  for (let i = 0; i < matches.length; i++) {
    const full = matches[i][0];
    const alt = matches[i][1];
    const dataUrl = matches[i][2];
    const hosted = await uploadBlogImageToFirestore(dataUrl, `inline-${slug.slice(0, 80)}-${i + 1}`);
    if (hosted) {
      result = result.replace(full, `![${alt}](${hosted})`);
    }
  }
  return result;
}

function buildBlogWritePayload(blog: BlogPost, resolvedId: string) {
  const title = clampStr(blog.title, 220, 'Untitled Article');
  const slug = sanitizeBlogSlug(blog.slug, title);
  const id = sanitizeDocId(resolvedId, slug);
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
  const coverImage = sanitizeHostedImageUrl(blog.coverImage, DEFAULT_BLOG_COVER_IMAGE);
  const imageAlt = clampStr(blog.imageAlt, 220, title);
  const infographicImage = sanitizeHostedImageUrl(blog.infographicImage, '');
  const infographicAlt = infographicImage
    ? clampStr(blog.infographicAlt, 220, `${title} infographic`)
    : '';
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
    ...(infographicImage ? { infographicImage, infographicAlt } : { infographicImage: '', infographicAlt: '' }),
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

  const infographicImage = sanitizeHostedImageUrl(data.infographicImage, '');
  const infographicAlt =
    typeof data.infographicAlt === 'string' && data.infographicAlt.trim()
      ? data.infographicAlt.trim()
      : `${title} infographic`;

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
    coverImage: sanitizeHostedImageUrl(data.coverImage, DEFAULT_BLOG_COVER_IMAGE),
    imageAlt: typeof data.imageAlt === 'string' && data.imageAlt.trim() ? data.imageAlt : title,
    ...(infographicImage ? { infographicImage, infographicAlt } : {}),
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
    return (Number.isNaN(bTime) ? 0 : bTime) - (Number.isNaN(aTime) ? 0 : aTime);
  });
}

async function findExistingBlogIdBySlug(slug: string): Promise<string | null> {
  try {
    const q = query(
      collection(db, FIRESTORE_BLOGS_COLLECTION),
      where('slug', '==', slug),
      where('status', '==', 'published'),
      limit(1)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs[0].id;
    }
  } catch {
    // Ignore lookup failure and fall back to provided ID
  }
  return null;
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

  const slug = sanitizeBlogSlug(blog.slug, blog.title || 'article');
  const existingBySlugId = await findExistingBlogIdBySlug(slug);
  const resolvedId = existingBySlugId || sanitizeDocId(blog.id, slug);

  // Upload any local data-URL images (cover, infographic, inline markdown) as real hosted HTTPS URLs
  const coverUrl = blog.coverImage?.startsWith('data:')
    ? await uploadBlogImageToFirestore(blog.coverImage, `cover-${slug.slice(0, 96)}`)
    : blog.coverImage;
  const infographicUrl = blog.infographicImage?.startsWith('data:')
    ? await uploadBlogImageToFirestore(blog.infographicImage, `info-${slug.slice(0, 96)}`)
    : blog.infographicImage;
  const resolvedContent = await resolveHostedContentImages(blog.content || '', slug);

  const fields = buildBlogWritePayload(
    {
      ...blog,
      slug,
      coverImage: coverUrl || DEFAULT_BLOG_COVER_IMAGE,
      infographicImage: infographicUrl,
      content: resolvedContent,
    },
    resolvedId
  );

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
      ...(fields.infographicImage
        ? { infographicImage: fields.infographicImage, infographicAlt: fields.infographicAlt }
        : {}),
      tags: fields.tags,
      featured: fields.featured,
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function syncBlogsBulkToFirestore(blogs: BlogPost[]): Promise<{
  syncedCount: number;
  savedBlogs: BlogPost[];
}> {
  const savedBlogs: BlogPost[] = [];
  for (const blog of blogs) {
    const saved = await saveBlogToFirestore(blog);
    savedBlogs.push(saved);
  }

  // Verify public Firestore read access for hosted `/api/blogs?image={id}` documents
  const imageIds = new Set<string>();
  for (const post of savedBlogs) {
    const coverId = extractHostedBlogImageId(post.coverImage);
    if (coverId) imageIds.add(coverId);
    if (post.infographicImage) {
      const infoId = extractHostedBlogImageId(post.infographicImage);
      if (infoId) imageIds.add(infoId);
    }
  }

  const missingIds: string[] = [];
  for (const imgId of imageIds) {
    const status = await checkPublicBlogImageAccess(imgId);
    if (status === 'permission_denied') {
      throw new Error(
        `Blogs saved, but public reads on blog_images/${imgId} returned 403 PERMISSION_DENIED. Publish firestore.rules in Firebase Console (${FIREBASE_CONFIG.projectId}) with "allow get: if isValidId(imageId);" under match /blog_images/{imageId}.`
      );
    }
    if (status === 'not_found') {
      missingIds.push(imgId);
    }
  }

  if (missingIds.length > 0) {
    throw new Error(
      `Blogs saved, but ${missingIds.length} blog image document(s) were not found in Firestore blog_images (${missingIds.slice(0, 3).join(', ')}). Re-upload those image files in Admin and sync again.`
    );
  }

  return { syncedCount: savedBlogs.length, savedBlogs };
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

export async function seedDefaultBlogsInFirestore(): Promise<{
  syncedCount: number;
  savedBlogs: BlogPost[];
}> {
  return syncBlogsBulkToFirestore(SEED_BLOGS);
}
