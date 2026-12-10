import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Search, Upload } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SeoHead } from '../components/SeoHead';
import { ProductImage } from '../components/ProductImage';
import { PageTransition } from '../components/MotionPrimitives';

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

  const showLeadSplit =
    activeCategory === 'All' && !searchQuery.trim() && filteredBlogs.length > 0;
  const leadPost = showLeadSplit
    ? filteredBlogs.find((b) => b.featured) ?? filteredBlogs[0]
    : null;
  const gridPosts = showLeadSplit && leadPost
    ? filteredBlogs.filter((b) => b.id !== leadPost.id)
    : filteredBlogs;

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

      {/* Editorial Header */}
      <section className="border-b border-slate-200/80 bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wide text-[#0047B3]">
                Studio Journal · {blogs.length} {blogs.length === 1 ? 'Article' : 'Articles'}
              </p>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950 sm:text-5xl text-balance">
                Stories, Craft Notes &amp; Gift Guides
              </h1>
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                Behind-the-scenes workshop dispatches, material breakdowns, and thoughtful pairing guides for everyday objects built at $50 flat.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/admin?tab=blogs"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-200 bg-[#F8FAFD] px-4 py-2 text-xs font-semibold text-[#021B4D] transition-colors hover:border-[#0047B3] hover:bg-[#EEF4FF] hover:text-[#0047B3] whitespace-nowrap shrink-0"
              >
                <Upload className="h-3.5 w-3.5 text-[#0047B3]" />
                <span>Upload CSV &amp; Images</span>
              </Link>
            </div>
          </div>

          {/* Filter & Search Toolbar */}
          <div className="mt-8 flex flex-col gap-4 border-t border-slate-200/70 pt-6 md:flex-row md:items-center md:justify-between">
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
      </section>

      {/* Main Editorial Content */}
      <section className="bg-[#FAFAFB] py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {filteredBlogs.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
              <BookOpen className="mx-auto h-10 w-10 text-slate-300" />
              <h2 className="mt-4 font-display text-xl font-bold text-slate-950">
                No articles match your filter
              </h2>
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
            <div className="space-y-12">
              {/* Featured Lead Story */}
              {leadPost && (
                <article className="group overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-shadow hover:shadow-md">
                  <Link
                    to={`/blogs/${leadPost.slug}`}
                    className="grid grid-cols-1 items-stretch lg:grid-cols-12"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden bg-[#F5F6F8] lg:col-span-6 lg:aspect-auto lg:min-h-[360px]">
                      <ProductImage
                        src={leadPost.coverImage}
                        alt={leadPost.imageAlt || leadPost.title}
                        title={leadPost.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </div>

                    <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-6 lg:p-10">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                          <span className="font-semibold text-[#0047B3]">
                            {leadPost.category}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{leadPost.publishedAt}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{leadPost.readTime}</span>
                        </div>

                        <h2 className="mt-3 font-display text-2xl font-bold leading-snug text-slate-950 transition-colors group-hover:text-[#0047B3] sm:text-3xl text-balance">
                          {leadPost.title}
                        </h2>

                        <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
                          {leadPost.excerpt}
                        </p>
                      </div>

                      <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5 text-xs">
                        <span className="font-semibold text-slate-700">
                          By {leadPost.author}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-bold text-[#0047B3]">
                          <span>Read Article</span>
                          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                        </span>
                      </div>
                    </div>
                  </Link>
                </article>
              )}

              {/* Article Grid */}
              {gridPosts.length > 0 && (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {gridPosts.map((post) => (
                    <article
                      key={post.id}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                    >
                      <Link to={`/blogs/${post.slug}`} className="flex flex-1 flex-col">
                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F5F6F8]">
                          <ProductImage
                            src={post.coverImage}
                            alt={post.imageAlt || post.title}
                            title={post.title}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>

                        <div className="flex flex-1 flex-col justify-between p-6">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                              <span className="font-semibold text-[#0047B3]">
                                {post.category}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{post.publishedAt}</span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{post.readTime}</span>
                            </div>

                            <h2 className="mt-2.5 font-display text-lg font-bold leading-snug text-slate-950 transition-colors group-hover:text-[#0047B3] text-balance">
                              {post.title}
                            </h2>

                            <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-slate-600">
                              {post.excerpt}
                            </p>
                          </div>

                          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs">
                            <span className="font-medium text-slate-500">
                              {post.author}
                            </span>
                            <span className="inline-flex items-center gap-1 font-bold text-[#0047B3]">
                              <span>Read</span>
                              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                            </span>
                          </div>
                        </div>
                      </Link>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </PageTransition>
  );
}
