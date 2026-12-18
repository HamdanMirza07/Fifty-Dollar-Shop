import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

const DEFAULT_UMAMI_SCRIPT_URL = 'https://cloud.umami.is/script.js';
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function cleanEnvValue(raw?: string): string {
  return (raw ?? '').trim().replace(/^['"]|['"]$/g, '').trim();
}

function resolveUmamiTag(websiteIdRaw?: string, scriptUrlRaw?: string): string | null {
  const websiteId = cleanEnvValue(websiteIdRaw);
  if (!UUID_PATTERN.test(websiteId)) return null;

  let scriptUrl = DEFAULT_UMAMI_SCRIPT_URL;
  const candidate = cleanEnvValue(scriptUrlRaw);
  if (candidate) {
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'https:') {
        scriptUrl = parsed.toString();
      }
    } catch {
      scriptUrl = DEFAULT_UMAMI_SCRIPT_URL;
    }
  }

  return `<script id="umami-analytics-script" defer src="${scriptUrl.replace(/"/g, '&quot;')}" data-website-id="${websiteId}" data-do-not-track="true"></script>`;
}

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), '');
  const umamiWebsiteId =
    cleanEnvValue(env.UMAMI_WEBSITE_ID) ||
    cleanEnvValue(env.VITE_UMAMI_WEBSITE_ID) ||
    cleanEnvValue(process.env.UMAMI_WEBSITE_ID) ||
    cleanEnvValue(process.env.VITE_UMAMI_WEBSITE_ID);
  const umamiScriptUrl =
    cleanEnvValue(env.UMAMI_SCRIPT_URL) ||
    cleanEnvValue(env.VITE_UMAMI_SCRIPT_URL) ||
    cleanEnvValue(process.env.UMAMI_SCRIPT_URL) ||
    cleanEnvValue(process.env.VITE_UMAMI_SCRIPT_URL);

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'inject-umami-analytics',
        transformIndexHtml(html: string): string {
          if (html.includes('id="umami-analytics-script"')) {
            return html;
          }
          const tag = resolveUmamiTag(umamiWebsiteId, umamiScriptUrl);
          if (!tag) {
            return html;
          }
          return html.replace(/<\/head>/i, () => `    ${tag}\n  </head>`);
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
