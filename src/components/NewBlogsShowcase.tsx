import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import type { BlogPost } from '../data/blogs';
import { ProductImage } from './ProductImage';

interface NewBlogsShowcaseProps {
  posts: BlogPost[];
}

const MAX_NEW_POSTS = 7;
const AUTO_SCROLL_PX_PER_SEC = 42;

export function NewBlogsShowcase({ posts }: NewBlogsShowcaseProps) {
  const newPosts = useMemo(() => posts.slice(0, MAX_NEW_POSTS), [posts]);
  const total = newPosts.length;
  const [paused, setPaused] = useState(false);

  const trackRef = useRef<HTMLDivElement>(null);
  const offsetRef = useRef(0);
  const halfWidthRef = useRef(0);

  // Duplicate items so horizontal scrolling wraps seamlessly without any jump
  const loopPosts = useMemo(
    () => (total > 0 ? [...newPosts, ...newPosts] : []),
    [newPosts, total]
  );

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const updateMetrics = () => {
      halfWidthRef.current = track.scrollWidth / 2;
      if (halfWidthRef.current > 0 && offsetRef.current >= halfWidthRef.current) {
        offsetRef.current %= halfWidthRef.current;
      }
    };

    updateMetrics();
    const ro = new ResizeObserver(updateMetrics);
    ro.observe(track);
    return () => ro.disconnect();
  }, [loopPosts.length]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || total === 0) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || paused) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const half = halfWidthRef.current;
      if (half > 0) {
        offsetRef.current = (offsetRef.current + AUTO_SCROLL_PX_PER_SEC * dt) % half;
        track.style.transform = `translate3d(-${offsetRef.current.toFixed(2)}px, 0, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [paused, total]);

  const nudgeScroll = (delta: number) => {
    const track = trackRef.current;
    const half = halfWidthRef.current;
    if (!track || half <= 0) return;

    const next = (((offsetRef.current + delta) % half) + half) % half;
    offsetRef.current = next;
    track.style.transform = `translate3d(-${next.toFixed(2)}px, 0, 0)`;
  };

  if (total === 0) {
    return null;
  }

  return (
    <section
      aria-label="New Blogs"
      className="relative overflow-hidden border-b border-orange-900/20 bg-gradient-to-br from-[#F97316] via-[#EA580C] to-[#C2410C] py-6 text-white sm:py-8"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Warm Radial Highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(255,214,102,0.28)_0%,transparent_58%)]"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Compact Header Row */}
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h2 className="font-display text-lg font-bold tracking-tight text-white sm:text-2xl">
              New Blogs
            </h2>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-orange-100/90">
              Latest {total} Stories · Auto-Scroll
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Scroll left"
              onClick={() => nudgeScroll(-280)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white backdrop-blur-xs transition-colors hover:bg-white hover:text-[#C2410C]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label={paused ? 'Resume auto scroll' : 'Pause auto scroll'}
              onClick={() => setPaused((p) => !p)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white backdrop-blur-xs transition-colors hover:bg-white hover:text-[#C2410C]"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              aria-label="Scroll right"
              onClick={() => nudgeScroll(280)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white backdrop-blur-xs transition-colors hover:bg-white hover:text-[#C2410C]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Seamless Horizontal Auto-Scroll Track */}
      <div className="relative z-10 overflow-hidden px-4 sm:px-6 lg:px-8">
        <div
          ref={trackRef}
          className="flex w-max items-stretch gap-3.5 will-change-transform sm:gap-4"
        >
          {loopPosts.map((post, idx) => (
            <Link
              key={`${post.id}-${idx}`}
              to={`/blogs/${post.slug}`}
              className="group relative h-[185px] w-[240px] shrink-0 overflow-hidden rounded-xl border border-white/25 bg-[#7C2D12] shadow-md transition-transform duration-300 hover:-translate-y-0.5 hover:border-white/70 sm:h-[205px] sm:w-[275px]"
            >
              <ProductImage
                src={post.coverImage}
                alt={post.imageAlt || post.title}
                title={post.title}
                fallbackVariant="editorial"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent"
              />

              <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#FDBA74] line-clamp-1">
                  {post.category} · {post.readTime}
                </p>
                <h3 className="mt-1 font-display text-sm font-bold leading-snug text-white line-clamp-2 sm:text-[15px]">
                  {post.title}
                </h3>
                <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-white/90 group-hover:text-[#FED7AA]">
                  <span>Read Story</span>
                  <ArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export default NewBlogsShowcase;
