import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Bookmark, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import type { BlogPost } from '../data/blogs';
import { ProductImage } from './ProductImage';

interface TimedCardsHeroProps {
  posts: BlogPost[];
}

const SLIDE_DURATION_MS = 5500;
const EASE_CINEMATIC = [0.22, 1, 0.36, 1] as const;

export function TimedCardsHero({ posts }: TimedCardsHeroProps) {
  const slides = useMemo(() => posts.slice(0, 8), [posts]);
  const total = slides.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [timerKey, setTimerKey] = useState(0);
  const [bookmarkedIds, setBookmarkedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (activeIndex >= total && total > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, total]);

  const goTo = useCallback(
    (nextIndex: number) => {
      if (total === 0) return;
      const wrapped = ((nextIndex % total) + total) % total;
      setActiveIndex(wrapped);
      setTimerKey((k) => k + 1);
    },
    [total]
  );

  const handleNext = useCallback(() => goTo(activeIndex + 1), [activeIndex, goTo]);
  const handlePrev = useCallback(() => goTo(activeIndex - 1), [activeIndex, goTo]);

  useEffect(() => {
    if (paused || total <= 1) return;
    const id = window.setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % total);
      setTimerKey((k) => k + 1);
    }, SLIDE_DURATION_MS);
    return () => window.clearTimeout(id);
  }, [activeIndex, paused, total, timerKey]);

  if (total === 0) {
    return null;
  }

  const activePost = slides[activeIndex];
  const upcomingCount = Math.min(4, Math.max(0, total - 1));
  const upcomingCards = Array.from({ length: upcomingCount }, (_, offset) => {
    const idx = (activeIndex + offset + 1) % total;
    return { post: slides[idx], index: idx };
  });

  const displayNumber = String(activeIndex + 1).padStart(2, '0');
  const displayTotal = String(total).padStart(2, '0');
  const progressFraction = total > 1 ? (activeIndex + 1) / total : 1;
  const isSaved = Boolean(bookmarkedIds[activePost.id]);

  return (
    <section
      aria-label="Featured studio articles"
      className="relative w-full min-h-[540px] sm:min-h-[600px] lg:min-h-[650px] overflow-hidden bg-[#021233] text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Top Timed Progress Bar */}
      {total > 1 && (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-30 h-[3px] bg-white/15">
          <motion.div
            key={`${activePost.id}-${timerKey}-${paused ? 'p' : 'r'}`}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: paused ? 0 : 1 }}
            transition={
              paused
                ? { duration: 0.2 }
                : { duration: SLIDE_DURATION_MS / 1000, ease: 'linear' }
            }
            className="h-full w-full origin-left bg-[#FFC20E]"
          />
        </div>
      )}

      {/* Full-Bleed Expanding Hero Background */}
      <AnimatePresence mode="sync" initial={false}>
        <motion.div
          key={activePost.id}
          initial={{ opacity: 0, scale: 1.08 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.78, ease: EASE_CINEMATIC }}
          className="absolute inset-0 z-0"
        >
          <ProductImage
            src={activePost.coverImage}
            alt={activePost.imageAlt || activePost.title}
            title={activePost.title}
            fallbackVariant="editorial"
            className="h-full w-full object-cover"
          />
        </motion.div>
      </AnimatePresence>

      {/* Atmospheric Editorial Scrims for High Contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-[#021233]/92 via-[#021233]/65 to-[#021233]/35"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-[#021233]/85 via-transparent to-[#021233]/35"
      />

      {/* Main Content Stage */}
      <div className="relative z-10 mx-auto flex min-h-[580px] sm:min-h-[640px] lg:min-h-[680px] max-w-7xl flex-col justify-end px-4 pb-10 pt-32 sm:px-6 sm:pt-36 lg:px-8 lg:pb-14">
        <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Left Column: Active Story Copy */}
          <div className="lg:col-span-6">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activePost.id}
                initial={{ opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.45, ease: EASE_CINEMATIC }}
              >
                <div className="flex items-center gap-3">
                  <span className="h-[2px] w-7 rounded-full bg-[#FFC20E]" />
                  <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-blue-100/90">
                    {activePost.category} · {activePost.readTime}
                  </p>
                </div>

                <h1 className="mt-4 font-display text-3xl font-bold uppercase leading-[1.04] tracking-tight text-white sm:text-5xl lg:text-[52px] text-balance line-clamp-3">
                  {activePost.title}
                </h1>

                <p className="mt-4 max-w-xl text-sm leading-relaxed text-blue-50/85 sm:text-base line-clamp-3">
                  {activePost.excerpt}
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    aria-label={isSaved ? 'Remove bookmark' : 'Bookmark article'}
                    onClick={() =>
                      setBookmarkedIds((prev) => ({
                        ...prev,
                        [activePost.id]: !prev[activePost.id],
                      }))
                    }
                    className={`flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${
                      isSaved
                        ? 'border-[#FFC20E] bg-[#FFC20E] text-[#021B4D]'
                        : 'border-white/35 bg-white/10 text-white backdrop-blur-xs hover:bg-white/20'
                    }`}
                  >
                    <Bookmark className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
                  </button>

                  <Link
                    to={`/blogs/${activePost.slug}`}
                    className="inline-flex h-11 items-center gap-2 rounded-full border border-white/80 bg-white px-6 text-xs font-bold uppercase tracking-wider text-[#021B4D] shadow-lg transition-all hover:border-[#FFC20E] hover:bg-[#FFC20E]"
                  >
                    <span>Read Article</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>

                  <span className="ml-1 hidden font-mono text-[11px] uppercase tracking-wider text-blue-100/70 sm:inline">
                    {activePost.publishedAt}
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right Column: Floating Queue of Timed Cards */}
          <div className="lg:col-span-6">
            {upcomingCards.length > 0 && (
              <div className="flex items-end gap-3.5 overflow-x-auto pb-2 lg:overflow-visible lg:pb-0">
                <AnimatePresence mode="popLayout" initial={false}>
                  {upcomingCards.map(({ post, index }, pos) => (
                    <motion.button
                      key={post.id}
                      layout
                      type="button"
                      onClick={() => goTo(index)}
                      initial={{ opacity: 0, x: 48, scale: 0.92 }}
                      animate={{
                        opacity: pos < 3 ? 1 : 0.72,
                        x: 0,
                        scale: 1,
                      }}
                      exit={{ opacity: 0, x: -36, scale: 0.94 }}
                      transition={{ duration: 0.52, ease: EASE_CINEMATIC }}
                      className={`group relative shrink-0 overflow-hidden rounded-2xl border border-white/20 bg-[#041E52] text-left shadow-[0_18px_40px_rgba(2,12,35,0.55)] transition-transform duration-300 hover:-translate-y-1.5 hover:border-[#FFC20E]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC20E] ${
                        pos === 0
                          ? 'h-[195px] w-[142px] sm:h-[235px] sm:w-[168px] xl:h-[268px] xl:w-[186px]'
                          : 'h-[180px] w-[132px] sm:h-[218px] sm:w-[154px] xl:h-[246px] xl:w-[170px]'
                      }`}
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
                        className="absolute inset-0 bg-gradient-to-t from-[#021233]/92 via-[#021233]/25 to-transparent"
                      />
                      <div className="absolute inset-x-0 bottom-0 p-3 sm:p-3.5">
                        <p className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#FFC20E] line-clamp-1">
                          {post.category}
                        </p>
                        <h2 className="mt-1 font-display text-xs sm:text-[13px] font-bold uppercase leading-snug text-white line-clamp-2">
                          {post.title}
                        </h2>
                      </div>
                    </motion.button>
                  ))}
                </AnimatePresence>
              </div>
            )}

            {/* Controls Row: Prev / Next + Progress Track + Pause + Slide Counter */}
            {total > 1 && (
              <div className="mt-6 flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Previous article"
                    onClick={handlePrev}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/35 bg-white/5 text-white backdrop-blur-xs transition-colors hover:border-[#FFC20E] hover:bg-white/15"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next article"
                    onClick={handleNext}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/35 bg-white/5 text-white backdrop-blur-xs transition-colors hover:border-[#FFC20E] hover:bg-white/15"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={paused ? 'Resume auto-play' : 'Pause auto-play'}
                    onClick={() => setPaused((p) => !p)}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/5 text-white/85 backdrop-blur-xs transition-colors hover:border-white/60 hover:text-white"
                  >
                    {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                  </button>
                </div>

                {/* Horizontal Position Track */}
                <div className="h-[2px] flex-1 overflow-hidden rounded-full bg-white/25">
                  <motion.div
                    animate={{ scaleX: progressFraction }}
                    transition={{ duration: 0.45, ease: EASE_CINEMATIC }}
                    className="h-full w-full origin-left rounded-full bg-[#FFC20E]"
                  />
                </div>

                {/* Numeric Counter */}
                <div className="shrink-0 font-mono text-sm font-bold tabular-nums">
                  <span className="text-2xl text-white sm:text-3xl">{displayNumber}</span>
                  <span className="ml-1 text-xs text-blue-100/60">/ {displayTotal}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default TimedCardsHero;
