import type { CategoryDefinition, Product } from '../data/products.ts';

export interface CatalogOverrides {
  updatedAt: number;
  addedProducts: Product[];
  updatedProducts: Record<string, Product>;
  deletedProductIds: string[];
  addedCategories: CategoryDefinition[];
  updatedCategories: Record<string, CategoryDefinition>;
  deletedCategoryIds: string[];
}

export const EMPTY_CATALOG_OVERRIDES: CatalogOverrides = {
  updatedAt: 0,
  addedProducts: [],
  updatedProducts: {},
  deletedProductIds: [],
  addedCategories: [],
  updatedCategories: {},
  deletedCategoryIds: [],
};

export function createEmptyCatalogOverrides(): CatalogOverrides {
  return {
    updatedAt: 0,
    addedProducts: [],
    updatedProducts: {},
    deletedProductIds: [],
    addedCategories: [],
    updatedCategories: {},
    deletedCategoryIds: [],
  };
}

export function normalizeCatalogOverrides(raw: unknown): CatalogOverrides {
  if (!raw || typeof raw !== 'object') return createEmptyCatalogOverrides();
  const obj = raw as Partial<CatalogOverrides>;
  return {
    updatedAt:
      typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt) && obj.updatedAt >= 0
        ? obj.updatedAt
        : 0,
    addedProducts: Array.isArray(obj.addedProducts) ? obj.addedProducts : [],
    updatedProducts:
      obj.updatedProducts && typeof obj.updatedProducts === 'object' && !Array.isArray(obj.updatedProducts)
        ? obj.updatedProducts
        : {},
    deletedProductIds: Array.isArray(obj.deletedProductIds)
      ? Array.from(new Set(obj.deletedProductIds.map((id) => String(id).trim()).filter(Boolean)))
      : [],
    addedCategories: Array.isArray(obj.addedCategories) ? obj.addedCategories : [],
    updatedCategories:
      obj.updatedCategories &&
      typeof obj.updatedCategories === 'object' &&
      !Array.isArray(obj.updatedCategories)
        ? obj.updatedCategories
        : {},
    deletedCategoryIds: Array.isArray(obj.deletedCategoryIds)
      ? Array.from(new Set(obj.deletedCategoryIds.map((id) => String(id).trim()).filter(Boolean)))
      : [],
  };
}

export function hasCatalogOverrides(overrides: CatalogOverrides): boolean {
  return (
    overrides.addedProducts.length > 0 ||
    Object.keys(overrides.updatedProducts).length > 0 ||
    overrides.deletedProductIds.length > 0 ||
    overrides.addedCategories.length > 0 ||
    Object.keys(overrides.updatedCategories).length > 0 ||
    overrides.deletedCategoryIds.length > 0
  );
}

export function applyCatalogOverrides(
  baseProducts: Product[],
  baseCategories: CategoryDefinition[],
  rawOverrides: CatalogOverrides | null | undefined
): { products: Product[]; categories: CategoryDefinition[] } {
  const overrides = normalizeCatalogOverrides(rawOverrides);
  const deletedProdSet = new Set(overrides.deletedProductIds);
  const deletedCatSet = new Set(overrides.deletedCategoryIds);

  // Merge categories: filter deleted, apply updates, append custom additions
  const catMap = new Map<string, CategoryDefinition>();
  for (const cat of baseCategories) {
    if (deletedCatSet.has(cat.id)) continue;
    const updated = overrides.updatedCategories[cat.id];
    const resolved = updated ?? cat;
    if (!deletedCatSet.has(resolved.id)) {
      catMap.set(resolved.id, resolved);
    }
  }
  for (const added of overrides.addedCategories) {
    if (deletedCatSet.has(added.id)) continue;
    const updated = overrides.updatedCategories[added.id] ?? added;
    catMap.set(updated.id, updated);
  }

  // Merge products: prepend custom additions, filter deleted, apply updates
  const mergedProducts: Product[] = [];
  const seenProdIds = new Set<string>();

  for (const added of overrides.addedProducts) {
    if (deletedProdSet.has(added.id) || seenProdIds.has(added.id)) continue;
    const resolved = overrides.updatedProducts[added.id] ?? added;
    mergedProducts.push(resolved);
    seenProdIds.add(resolved.id);
  }

  for (const base of baseProducts) {
    if (deletedProdSet.has(base.id) || seenProdIds.has(base.id)) continue;
    const resolved = overrides.updatedProducts[base.id] ?? base;
    mergedProducts.push(resolved);
    seenProdIds.add(resolved.id);
  }

  return {
    products: mergedProducts,
    categories: Array.from(catMap.values()),
  };
}
