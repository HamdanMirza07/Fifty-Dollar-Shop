/**
 * Public client-side Firebase Web App configuration for fifty-dollar-shop.
 * These identifiers are intentionally public per Firebase web security design;
 * access control is enforced by Firestore Security Rules (firestore.rules).
 */
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDZlQydwJz0af_CCrmGjPmoDI-WPkxcl7U',
  authDomain: 'fifty-dollar-shop.firebaseapp.com',
  projectId: 'fifty-dollar-shop',
  storageBucket: 'fifty-dollar-shop.firebasestorage.app',
  messagingSenderId: '897918796045',
  appId: '1:897918796045:web:18fb4654db194583077044',
} as const;

export const FIRESTORE_DATABASE_ID = '(default)';
export const FIRESTORE_BLOGS_COLLECTION = 'blogs';
export const FIRESTORE_BLOG_IMAGES_COLLECTION = 'blog_images';
export const PUBLIC_SITE_ORIGIN = 'https://www.fiftydollarshop.com';
export const DEFAULT_BLOG_COVER_IMAGE =
  'https://www.fiftydollarshop.com/assets/aistudio/image_631217a8.png';
