import { getEffectiveCatalog } from './woocommerce.ts';
import {
  getServerStoreSettings,
  updateServerStoreSettings,
} from './storeState.ts';
import { sanitizeText } from './security.ts';

function getSafeMetaToken(): string {
  return (process.env.META_ACCESS_TOKEN ?? '').trim();
}

function assertNumericId(raw: string): string | null {
  const clean = raw.trim();
  return /^\d{5,30}$/.test(clean) ? clean : null;
}

function buildCanonicalDomainUrl(domainRaw: string): string {
  const host = (domainRaw || 'fiftydollarshop.com')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//i, '')
    .split('/')[0];
  if (!/^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/.test(host)) {
    return 'https://fiftydollarshop.com';
  }
  return `https://${host}`;
}

function resolvePublicImageUrl(imageRaw: string, baseOrigin: string): string {
  const clean = (imageRaw ?? '').trim();
  if (/^https?:\/\//i.test(clean)) return clean;
  if (clean.startsWith('/')) return `${baseOrigin}${clean}`;
  return `${baseOrigin}/assets/aistudio/image_631217a8.png`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function verifyMetaCatalogConnection(overrideCatalogId?: string): Promise<{
  connected: boolean;
  catalogId?: string;
  catalogName?: string;
  productCount?: number;
  vertical?: string;
  error?: string;
}> {
  const settings = getServerStoreSettings();
  const catalogId = assertNumericId(overrideCatalogId ?? settings.metaShop.catalogId);
  if (!catalogId) {
    return {
      connected: false,
      error: 'A valid numeric Meta Catalog ID is required.',
    };
  }

  const token = getSafeMetaToken();
  if (!token) {
    return {
      connected: false,
      catalogId,
      error: 'META_ACCESS_TOKEN is not configured in server Secrets.',
    };
  }

  try {
    const endpoint = `https://graph.facebook.com/v21.0/${catalogId}?fields=id,name,product_count,vertical`;
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    const data = (await response.json()) as {
      id?: string;
      name?: string;
      product_count?: number;
      vertical?: string;
      error?: { message?: string; code?: number };
    };

    if (!response.ok || data?.error) {
      const baseErr = sanitizeText(
        data?.error?.message ?? `Meta Graph API returned HTTP ${response.status}.`,
        220
      );
      const businessId = assertNumericId(settings.metaShop.businessId);
      let hint = '';
      if (businessId && /does not exist|missing permissions|Unsupported/i.test(baseErr)) {
        try {
          const bizRes = await fetch(
            `https://graph.facebook.com/v21.0/${businessId}/owned_product_catalogs?fields=id,name`,
            { headers: { Authorization: `Bearer ${token}` } }
          );
          const bizData = (await bizRes.json()) as {
            data?: Array<{ id?: string; name?: string }>;
          };
          if (bizRes.ok && Array.isArray(bizData.data) && bizData.data.length > 0) {
            const list = bizData.data
              .slice(0, 5)
              .map((c) => `${c.name ?? 'Catalog'} (${c.id})`)
              .join(', ');
            hint = ` Accessible catalogs for this token: ${list}.`;
          }
        } catch {
          // ignore secondary lookup error
        }
      }
      return {
        connected: false,
        catalogId,
        error: sanitizeText(`${baseErr}${hint}`, 320),
      };
    }

    return {
      connected: true,
      catalogId: data.id ?? catalogId,
      catalogName: sanitizeText(data.name ?? 'Meta Commerce Catalog', 100),
      productCount: typeof data.product_count === 'number' ? data.product_count : undefined,
      vertical: sanitizeText(data.vertical ?? 'commerce', 40),
    };
  } catch {
    return {
      connected: false,
      catalogId,
      error: 'Unable to reach Meta Graph API right now.',
    };
  }
}

export async function syncLiveCatalogToMetaShop(options?: {
  catalogId?: string;
  domain?: string;
}): Promise<{
  ok: boolean;
  syncedCount: number;
  catalogId: string;
  lastSyncedAt?: string;
  syncedProductIds?: string[];
  message: string;
  handles?: string[];
  validationErrors?: string[];
}> {
  const settings = getServerStoreSettings();
  const requestedCatalogId =
    typeof options?.catalogId === 'string' && options.catalogId.trim()
      ? options.catalogId
      : settings.metaShop.catalogId;
  const requestedDomain =
    typeof options?.domain === 'string' && options.domain.trim()
      ? options.domain
      : settings.metaShop.domain;
  const normalizedDomain = buildCanonicalDomainUrl(requestedDomain).replace(/^https?:\/\//i, '');
  const meta = {
    ...settings.metaShop,
    catalogId: assertNumericId(requestedCatalogId) ?? settings.metaShop.catalogId,
    domain: normalizedDomain,
  };
  const catalogId = assertNumericId(meta.catalogId);

  if (!catalogId) {
    return {
      ok: false,
      syncedCount: 0,
      catalogId: '',
      message: 'Please save a valid numeric Meta Catalog ID before syncing.',
    };
  }

  const token = getSafeMetaToken();
  if (!token) {
    return {
      ok: false,
      syncedCount: 0,
      catalogId,
      message:
        'META_ACCESS_TOKEN is missing from Secrets. Add META_ACCESS_TOKEN in AI Studio / Hosting Secrets, or connect the scheduled Feed URL in Meta Commerce Manager.',
    };
  }

  const catalog = await getEffectiveCatalog(true);
  if (!catalog.products || catalog.products.length === 0) {
    return {
      ok: false,
      syncedCount: 0,
      catalogId,
      message: 'No live WooCommerce products found to sync to Meta Shop.',
    };
  }

  const baseOrigin = buildCanonicalDomainUrl(meta.domain);
  const brandName = settings.storeName || 'Fifty Dollar Shop';
  const batchSize = 50;
  const handles: string[] = [];
  const validationErrors: string[] = [];
  let totalProcessed = 0;

  for (let i = 0; i < catalog.products.length; i += batchSize) {
    const chunk = catalog.products.slice(i, i + batchSize);
    const requests = chunk.map((p) => {
      const description =
        sanitizeText(p.description || p.tagline || p.name, 4500) || p.name;
      const imageLink = resolvePublicImageUrl(p.image, baseOrigin);
      const gallery = Array.isArray(p.galleryImages) ? p.galleryImages : [];
      const extraImages = gallery
        .slice(0, 5)
        .map((img: string) => resolvePublicImageUrl(img, baseOrigin))
        .filter((img: string) => img !== imageLink);

      const itemPrice = `${Number(p.price || 50).toFixed(2)} USD`;

      return {
        method: 'UPDATE',
        retailer_id: sanitizeText(p.sku || p.id, 100),
        data: {
          id: sanitizeText(p.sku || p.id, 100),
          title: sanitizeText(p.name, 150),
          description,
          availability: 'in stock',
          condition: 'new',
          price: itemPrice,
          link: `${baseOrigin}/product/${encodeURIComponent(p.slug)}`,
          image_link: imageLink,
          ...(extraImages.length > 0 ? { additional_image_link: extraImages } : {}),
          brand: brandName,
          product_type: sanitizeText(p.category, 100),
          custom_label_0: sanitizeText(p.category, 100),
          custom_label_1: `$${Number(p.price || 50).toFixed(0)} Flat`,
        },
      };
    });

    const response = await fetch(
      `https://graph.facebook.com/v21.0/${catalogId}/items_batch`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          item_type: 'PRODUCT_ITEM',
          allow_upsert: true,
          requests,
        }),
      }
    );

    const payload = (await response.json()) as {
      handles?: string[];
      validation_status?: Array<{
        retailer_id?: string;
        errors?: Array<{ message?: string }>;
      }>;
      error?: { message?: string };
    };

    if (!response.ok || payload?.error) {
      const errMsg = sanitizeText(
        payload?.error?.message ?? `Meta Graph API returned HTTP ${response.status}.`,
        220
      );
      updateServerStoreSettings({
        metaShop: {
          ...meta,
          lastSyncedAt: new Date().toISOString(),
          lastSyncMessage: errMsg,
        },
      });
      return {
        ok: false,
        syncedCount: totalProcessed,
        catalogId,
        message: errMsg,
      };
    }

    if (Array.isArray(payload.handles)) {
      handles.push(...payload.handles);
    }
    if (Array.isArray(payload.validation_status)) {
      for (const entry of payload.validation_status) {
        if (Array.isArray(entry.errors) && entry.errors.length > 0) {
          for (const e of entry.errors) {
            if (e.message) {
              validationErrors.push(
                sanitizeText(`${entry.retailer_id ?? 'item'}: ${e.message}`, 180)
              );
            }
          }
        }
      }
    }
    totalProcessed += chunk.length;
  }

  const nowIso = new Date().toISOString();
  const syncedIds = catalog.products.map((p) => p.id);
  const statusMsg =
    validationErrors.length > 0
      ? `Synced ${totalProcessed} products to Meta Catalog ${catalogId} (${validationErrors.length} catalog warnings).`
      : `Synced ${totalProcessed} live products to Meta Catalog ${catalogId}.`;

  updateServerStoreSettings({
    metaShop: {
      ...meta,
      lastSyncedAt: nowIso,
      lastSyncedCount: totalProcessed,
      lastSyncMessage: statusMsg,
      syncedProductIds: syncedIds,
    },
  });

  return {
    ok: true,
    syncedCount: totalProcessed,
    catalogId,
    lastSyncedAt: nowIso,
    syncedProductIds: syncedIds,
    message: statusMsg,
    handles,
    validationErrors: validationErrors.slice(0, 10),
  };
}

export async function buildMetaProductXmlFeed(): Promise<string> {
  const settings = getServerStoreSettings();
  const meta = settings.metaShop;
  const baseOrigin = buildCanonicalDomainUrl(meta.domain);
  const brandName = settings.storeName || 'Fifty Dollar Shop';
  const catalog = await getEffectiveCatalog(false);

  const itemsXml = catalog.products
    .map((p) => {
      const id = escapeXml(sanitizeText(p.sku || p.id, 100));
      const title = escapeXml(sanitizeText(p.name, 150));
      const description = escapeXml(
        sanitizeText(p.description || p.tagline || p.name, 4500) || p.name
      );
      const link = escapeXml(`${baseOrigin}/product/${encodeURIComponent(p.slug)}`);
      const imageLink = escapeXml(resolvePublicImageUrl(p.image, baseOrigin));
      const category = escapeXml(sanitizeText(p.category, 100));
      const availability = 'in stock';
      const gallery = Array.isArray(p.galleryImages) ? p.galleryImages : [];
      const extraXml = gallery
        .slice(0, 5)
        .map((img: string) => resolvePublicImageUrl(img, baseOrigin))
        .filter((img: string) => img !== resolvePublicImageUrl(p.image, baseOrigin))
        .map(
          (img: string) =>
            `      <g:additional_image_link>${escapeXml(img)}</g:additional_image_link>`
        )
        .join('\n');

      return `    <item>
      <g:id>${id}</g:id>
      <g:title>${title}</g:title>
      <g:description>${description}</g:description>
      <g:link>${link}</g:link>
      <g:image_link>${imageLink}</g:image_link>
${extraXml ? `${extraXml}\n` : ''}      <g:brand>${escapeXml(brandName)}</g:brand>
      <g:condition>new</g:condition>
      <g:availability>${availability}</g:availability>
      <g:price>${Number(p.price || 50).toFixed(2)} USD</g:price>
      <g:product_type>${category}</g:product_type>
      <g:custom_label_0>${category}</g:custom_label_0>
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>${escapeXml(brandName)} – Meta Shop Catalog</title>
    <link>${escapeXml(baseOrigin)}</link>
    <description>Live WooCommerce catalog priced flat at $50.00 USD for Meta Commerce Catalog ${escapeXml(meta.catalogId)}.</description>
${itemsXml}
  </channel>
</rss>`;
}
