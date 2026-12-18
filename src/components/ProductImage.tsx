import { useEffect, useState } from 'react';
import { BookOpen, Package } from 'lucide-react';

interface ProductImageProps {
  src: string;
  alt: string;
  title: string;
  className?: string;
  width?: number;
  height?: number;
  priority?: boolean;
  fallbackVariant?: 'product' | 'editorial';
}

export function ProductImage({
  src,
  alt,
  title,
  className = '',
  width = 800,
  height = 600,
  priority = false,
  fallbackVariant = 'product',
}: ProductImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    if (fallbackVariant === 'editorial') {
      return (
        <div
          className={`flex items-center justify-center bg-gradient-to-br from-[#0B2252] via-[#06173B] to-[#020B20] p-4 ${className}`}
          role="img"
          aria-label={alt}
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-[#FFC20E]/90">
            <BookOpen className="h-5 w-5" />
          </div>
        </div>
      );
    }

    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-slate-50 to-blue-50/60 p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0B3B99] shadow-xs">
          <Package className="h-5 w-5" />
        </div>
        <span className="font-display text-sm font-semibold text-slate-800">{title}</span>
        <span className="mt-1 font-mono text-xs text-slate-500 tabular-nums">$50.00</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
      loading={priority ? 'eager' : 'lazy'}
      decoding={priority ? 'sync' : 'async'}
      fetchPriority={priority ? 'high' : undefined}
    />
  );
}
