import type { Product, ProductVariant } from '../data/products';

interface VariantSelectorProps {
  product: Product;
  selectedVariantId: string;
  onSelectVariant: (variantId: string) => void;
  compact?: boolean;
}

function getSwatchHex(name: string): string {
  const lower = name.toLowerCase();
  if (/pink|rose|blush|magenta|lotus/i.test(lower)) return '#EC4899';
  if (/brick|burgundy|wine|maroon/i.test(lower)) return '#991B1B';
  if (/red|crimson|ruby|cherry|snowflake/i.test(lower)) return '#EF4444';
  if (/orange|coral|peach/i.test(lower)) return '#F97316';
  if (/yellow|lemon|gold|brass|amber|warm/i.test(lower)) return '#D97706';
  if (/white|ivory|snow|cream|silver|beige/i.test(lower)) return '#E2E8F0';
  if (/smoke|navy|temmoku/i.test(lower)) return '#1E3A8A';
  if (/blue|azure|sky|indigo|cyan/i.test(lower)) return '#3B82F6';
  if (/green|emerald|mint|olive|tree/i.test(lower)) return '#10B981';
  if (/black|charcoal|onyx|dark/i.test(lower)) return '#0F172A';
  if (/gray|grey|slate/i.test(lower)) return '#64748B';
  if (/brown|coffee|khaki|tan|camel/i.test(lower)) return '#92400E';
  if (/purple|violet|plum|lavender/i.test(lower)) return '#8B5CF6';
  return '#0047B3';
}

function findMatchingAttrKey(
  attributes: Record<string, string> | undefined,
  groupName: string
): string | undefined {
  if (!attributes) return undefined;
  const target = groupName.trim().toLowerCase();
  return Object.keys(attributes).find((k) => k.trim().toLowerCase() === target);
}

export function resolveVariantForOptionClick(
  product: Product,
  currentVariant: ProductVariant,
  groupName: string,
  chosenOption: string
): ProductVariant {
  const currentAttrs = currentVariant.attributes ?? {};
  const targetAttrs: Record<string, string> = {
    ...currentAttrs,
    [groupName]: chosenOption,
  };

  // 1. Exact match on all current attribute selections with the newly chosen option
  const exact = product.variants.find((v) => {
    const attrs = v.attributes;
    if (!attrs) return false;
    return Object.entries(targetAttrs).every(([k, val]) => {
      const matchedKey = findMatchingAttrKey(attrs, k);
      return (
        matchedKey !== undefined &&
        attrs[matchedKey].trim().toLowerCase() === val.trim().toLowerCase()
      );
    });
  });
  if (exact) return exact;

  // 2. Fallback: first available variant that matches the newly chosen attribute option
  const partial = product.variants.find((v) => {
    const attrs = v.attributes;
    if (!attrs) return false;
    const matchedKey = findMatchingAttrKey(attrs, groupName);
    return (
      matchedKey !== undefined &&
      attrs[matchedKey].trim().toLowerCase() === chosenOption.trim().toLowerCase()
    );
  });
  if (partial) return partial;

  return currentVariant;
}

export function VariantSelector({
  product,
  selectedVariantId,
  onSelectVariant,
  compact = false,
}: VariantSelectorProps) {
  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ??
    product.variants[0];

  if (!activeVariant) return null;

  const optionGroups = product.optionGroups ?? [];

  if (optionGroups.length > 0) {
    return (
      <div className={compact ? 'space-y-3' : 'space-y-4'}>
        {optionGroups.map((group) => {
          const matchedKey = findMatchingAttrKey(activeVariant.attributes, group.name);
          const currentValue =
            (matchedKey ? activeVariant.attributes?.[matchedKey] : undefined) ??
            group.options[0];
          const isMany = group.options.length > 10;

          return (
            <div key={group.name}>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-900">
                  {group.name}
                  <span className="ml-1.5 font-normal text-slate-600">
                    {currentValue}
                  </span>
                </span>
                {group.options.length > 1 && (
                  <span className="font-mono text-[10px] text-slate-400">
                    {group.options.length} options
                  </span>
                )}
              </div>

              <div
                className={`mt-2 flex flex-wrap items-center gap-2 ${
                  isMany ? 'max-h-32 overflow-y-auto pr-1 shop-filter-scroll' : ''
                }`}
              >
                {group.options.map((opt) => {
                  const isSelected =
                    currentValue.trim().toLowerCase() === opt.trim().toLowerCase();
                  const swatch = group.isColor ? getSwatchHex(opt) : null;

                  if (group.isColor && swatch && !compact) {
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          const next = resolveVariantForOptionClick(
                            product,
                            activeVariant,
                            group.name,
                            opt
                          );
                          onSelectVariant(next.id);
                        }}
                        aria-pressed={isSelected}
                        aria-label={`Select ${group.name} ${opt}`}
                        title={opt}
                        className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition-all ${
                          isSelected
                            ? 'border-[#021B4D] p-0.5 shadow-xs'
                            : 'border-transparent hover:border-slate-300'
                        }`}
                      >
                        <span
                          className="h-full w-full rounded-full border border-black/10"
                          style={{ backgroundColor: swatch }}
                        />
                      </button>
                    );
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        const next = resolveVariantForOptionClick(
                          product,
                          activeVariant,
                          group.name,
                          opt
                        );
                        onSelectVariant(next.id);
                      }}
                      aria-pressed={isSelected}
                      aria-label={`Select ${group.name} ${opt}`}
                      className={`inline-flex min-h-[36px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                        isSelected
                          ? 'border-[#021B4D] bg-[#021B4D] text-white shadow-xs'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-[#021B4D] hover:text-[#021B4D]'
                      }`}
                    >
                      {swatch && (
                        <span
                          className={`h-3 w-3 shrink-0 rounded-full border ${
                            isSelected ? 'border-white/70' : 'border-slate-300'
                          }`}
                          style={{ backgroundColor: swatch }}
                        />
                      )}
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  if (product.variants.length <= 1) {
    return null;
  }

  return (
    <div>
      <p className="text-xs font-semibold text-slate-900">
        Option: <span className="font-normal text-slate-600">{activeVariant.name}</span>
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {product.variants.map((variant) => {
          const selected = variant.id === activeVariant.id;
          return (
            <button
              key={variant.id}
              type="button"
              onClick={() => onSelectVariant(variant.id)}
              aria-pressed={selected}
              aria-label={`Select ${variant.name}`}
              className={`inline-flex min-h-[34px] items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                selected
                  ? 'border-[#0047B3] bg-[#021B4D] text-white shadow-xs'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-[#0047B3]'
              }`}
            >
              <span
                className={`h-3 w-3 shrink-0 rounded-full border ${
                  selected ? 'border-white/70' : 'border-slate-300'
                }`}
                style={{ backgroundColor: variant.swatchHex }}
              />
              <span>{variant.name.split('/')[0].trim()}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
