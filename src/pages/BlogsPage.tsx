import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BookOpen, Search } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SeoHead } from '../components/SeoHead';
import { ProductImage } from '../components/ProductImage';
import { PageTransition } from '../components/MotionPrimitives';
import { TimedCardsHero } from '../components/TimedCardsHero';
import { NewBlogsShowcase } from '../components/NewBlogsShowcase';

export function BlogsPage() {
  const { blogs } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(blogs.map((b) => b.category).filter(Boolean)));
    return ['All', ...unique];
  }, [blogs]);

  const filteredBlogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return blogs.filter((post) => {
      const catOk = activeCategory === 'All' || post.category === activeCategory;
      if (!catOk) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        post.author.toLowerCase().includes(q) ||
        post.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [blogs, activeCategory, searchQuery]);

  const gridPosts = filteredBlogs;

  const blogListSchema = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'Blog',
      name: 'Fifty Dollar Shop Journal',
      description:
        'Studio essays, material deep-dives, gift guides, and workshop dispatches from Fifty Dollar Shop.',
      blogPost: blogs.slice(0, 10).map((b) => ({
        '@type': 'BlogPosting',
        headline: b.title,
        description: b.excerpt,
        author: { '@type': 'Person', name: b.author },
        datePublished: b.publishedAt,
      })),
    }),
    [blogs]
  );

  return (
    <PageTransition>
      <SeoHead
        title="Blogs & Studio Journal – Fifty Dollar Shop"
        description="Read material breakdowns, workshop stories, gift guides, and design notes from Fifty Dollar Shop."
        keywords={['Fifty Dollar Shop blog', 'design journal', 'gift guides', 'studio craft']}
        canonicalPath="/blogs"
        structuredData={blogListSchema}
      />

      {/* Timed Cards Opening Hero */}
      <TimedCardsHero posts={blogs} />

      {/* 5-Panel Split Carousel for Latest 6-7 New Blogs */}
      <NewBlogsShowcase posts={blogs} />

      {/* Filter & Search Toolbar */}
      <section className="border-b border-slate-200/80 bg-white py-5">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter blogs by category">
              {categories.map((cat) => {
                const isActive = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveCategory(cat)}
                    className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#0047B3] text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-950'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden text-xs font-semibold text-slate-500 whitespace-nowrap sm:inline">
                {filteredBlogs.length} {filteredBlogs.length === 1 ? 'Article' : 'Articles'}
              </span>
              <div className="relative w-full md:w-72">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search articles..."
                  aria-label="Search blog articles"
                  className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Editorial Bento Grid */}
      <section className="bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-xl text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-950 sm:text-5xl">
              Studio Journal
            </h2>
            <p className="mt-3 text-xs leading-relaxed text-slate-500 sm:text-sm">
              Workshop stories, material breakdowns, and curated gift guides — thoughtfully written for everyday objects crafted at $50 flat.
            </p>
          </div>

          {filteredBlogs.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-slate-200 bg-slate-50/70 p-12 text-center">
              <BookOpen className="mx-auto h-10 w-10 text-slate-300" />
              <h3 className="mt-4 font-display text-xl font-bold text-slate-950">
                No articles match your filter
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Try clearing your search term or switching back to all journal categories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('All');
                }}
                className="mt-5 inline-flex min-h-[40px] items-center rounded-lg bg-[#0047B3] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#00358A]"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-3">
              {gridPosts.map((post, idx) => {
                const slot = idx % 10;
                const isWide = slot === 0 || slot === 6;
                const isCompactIcon = slot === 1 || slot === 5;
                const isQuoteCard = slot === 4 || slot === 9;

                const spanClass = isWide ? 'md:col-span-2' : 'md:col-span-1';

                const initials = post.author
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((w) => w[0]?.toUpperCase() ?? '')
                  .join('');

                if (isQuoteCard) {
                  return (
                    <article
                      key={post.id}
                      className={`group relative overflow-hidden rounded-xl bg-gradient-to-br from-[#021B4D] via-[#0B2353] to-[#111722] shadow-[0_8px_28px_rgba(15,23,42,0.08)] transition-shadow duration-300 hover:shadow-[0_18px_40px_rgba(15,23,42,0.18)] ${spanClass}`}
                    >
                      <Link
                        to={`/blogs/${post.slug}`}
                        className="flex h-full min-h-[260px] flex-col items-center justify-between p-6 text-center sm:p-8"
                      >
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/10 text-[#FFC20E]">
                          <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </span>
                        <div className="my-4 max-w-[260px]">
                          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#FFC20E]">
                            {post.category}
                          </p>
                          <h3 className="mt-2.5 font-display text-lg font-medium leading-snug text-white sm:text-[20px] text-balance line-clamp-4">
                            {post.title}
                          </h3>
                        </div>
                        <div className="flex items-center justify-center gap-2 text-[11px] text-white/80">
                          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/30 bg-white/15 font-mono text-[10px] font-bold text-white">
                            {initials || 'FS'}
                          </span>
                          <span className="truncate font-medium">{post.readTime}</span>
                        </div>
                      </Link>
                    </article>
                  );
                }

                if (isWide) {
                  return (
                    <article
                      key={post.id}
                      className={`group overflow-hidden rounded-xl bg-[#161D29] shadow-[0_8px_28px_rgba(15,23,42,0.08)] transition-shadow duration-300 hover:shadow-[0_18px_40px_rgba(15,23,42,0.18)] ${spanClass}`}
                    >
                      <Link
                        to={`/blogs/${post.slug}`}
                        className="grid h-full grid-cols-1 items-stretch md:grid-cols-12"
                      >
                        <div className="relative aspect-[1200/630] w-full overflow-hidden bg-[#061E52] md:col-span-7 md:aspect-auto md:flex md:items-center md:bg-[#0B1730]">
                          <div className="aspect-[1200/630] w-full overflow-hidden">
                            <ProductImage
                              src={post.coverImage}
                              alt={post.imageAlt || post.title}
                              title={post.title}
                              fallbackVariant="editorial"
                              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                            />
                          </div>
                          <span className="absolute right-4 top-4 rounded-full bg-white/90 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#021B4D] shadow-xs">
                            {post.featured ? 'Featured' : post.category}
                          </span>
                        </div>

                        <div className="flex flex-col justify-between p-5 sm:p-6 md:col-span-5">
                          <div>
                            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#FFC20E]">
                              {post.category}
                            </p>
                            <h3 className="mt-2 font-display text-lg font-bold leading-snug text-white sm:text-xl text-balance line-clamp-3">
                              {post.title}
                            </h3>
                            <p className="mt-2.5 text-xs leading-relaxed text-slate-300 line-clamp-3">
                              {post.excerpt}
                            </p>
                          </div>

                          <div className="mt-5 flex items-center gap-2.5 text-[11px] text-white/85">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/15 font-mono text-[10px] font-bold text-white">
                              {initials || 'FS'}
                            </span>
                            <span className="truncate font-medium">{post.author}</span>
                            <span aria-hidden="true" className="text-white/50">·</span>
                            <span className="shrink-0 tabular-nums text-white/75">{post.readTime}</span>
                          </div>
                        </div>
                      </Link>
                    </article>
                  );
                }

                return (
                  <article
                    key={post.id}
                    className={`group flex flex-col overflow-hidden rounded-xl bg-[#161D29] shadow-[0_8px_28px_rgba(15,23,42,0.08)] transition-shadow duration-300 hover:shadow-[0_18px_40px_rgba(15,23,42,0.18)] ${spanClass}`}
                  >
                    <Link to={`/blogs/${post.slug}`} className="flex h-full flex-col">
                      <div className="relative aspect-[1200/630] w-full overflow-hidden bg-[#061E52]">
                        <ProductImage
                          src={post.coverImage}
                          alt={post.imageAlt || post.title}
                          title={post.title}
                          fallbackVariant="editorial"
                          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                        />
                        {isCompactIcon && (
                          <span
                            aria-hidden="true"
                            className="absolute left-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-full border border-white/60 bg-[#021B4D]/75 text-white backdrop-blur-xs transition-all duration-200 group-hover:border-white group-hover:bg-white group-hover:text-[#021B4D]"
                          >
                            <ArrowUpRight className="h-4 w-4" />
                          </span>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-5">
                        <div>
                          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#FFC20E]">
                            {post.category}
                          </p>
                          <h3 className="mt-1.5 font-display text-base font-bold leading-snug text-white text-balance line-clamp-2 sm:text-lg">
                            {post.title}
                          </h3>
                        </div>
                        <div className="mt-4 flex items-center gap-2.5 text-[11px] text-white/85">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/15 font-mono text-[10px] font-bold text-white">
                            {initials || 'FS'}
                          </span>
                          <span className="truncate font-medium">{post.author}</span>
                          <span aria-hidden="true" className="text-white/50">·</span>
                          <span className="shrink-0 tabular-nums text-white/75">{post.readTime}</span>
                        </div>
                      </div>
                    </Link>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </PageTransition>
  );
}
