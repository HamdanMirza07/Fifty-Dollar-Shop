import { useEffect } from 'react';

const DEFAULT_UMAMI_SCRIPT_URL = 'https://cloud.umami.is/script.js';
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function resolveSafeScriptUrl(raw?: string): string {
  const candidate = (raw ?? '').trim();
  if (!candidate) return DEFAULT_UMAMI_SCRIPT_URL;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    // Fallback to Umami Cloud default
  }
  return DEFAULT_UMAMI_SCRIPT_URL;
}

export function UmamiTracker() {
  useEffect(() => {
    const websiteId = String(import.meta.env.VITE_UMAMI_WEBSITE_ID ?? '').trim();
    if (!UUID_PATTERN.test(websiteId)) return;
    if (
      document.getElementById('umami-analytics-script') ||
      document.querySelector('script[data-website-id]')
    ) {
      return;
    }

    const scriptUrl = resolveSafeScriptUrl(
      String(import.meta.env.VITE_UMAMI_SCRIPT_URL ?? '')
    );

    const script = document.createElement('script');
    script.id = 'umami-analytics-script';
    script.defer = true;
    script.src = scriptUrl;
    script.setAttribute('data-website-id', websiteId);
    script.setAttribute('data-do-not-track', 'true');
    document.head.appendChild(script);
  }, []);

  return null;
}
