import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Check, Link2, Share2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';
import { getCanonicalOrigin, SeoHead } from '../components/SeoHead';
import { ProductImage } from '../components/ProductImage';
import { PageTransition } from '../components/MotionPrimitives';
import { ScrollIndex } from '../components/ScrollIndex';

export function BlogDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { blogs, products, categories, getBlogBySlug, getCategoryPath } = useStore();
  const { formatPrice } = useCart();
  const [copiedLink, setCopiedLink] = useState(false);

  const post = getBlogBySlug(slug);

  const featuredProducts = useMemo(() => {
    if (!post || products.length === 0) return [];
    const tokens = [
      post.category,
      ...post.tags,
      ...post.title.split(/\s+/),
    ]
      .map((t) => t.toLowerCase().replace(/[^a-z0-9]/g, ''))
      .filter((t) => t.length >= 4);

    const scored = products.map((prod) => {
      const hay = `${prod.name} ${prod.category} ${prod.categories?.join(' ') ?? ''} ${prod.tagline}`.toLowerCase();
      let score = 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) score += 1;
      }
      return { prod, score };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 4).map((entry) => entry.prod);
  }, [post, products]);

  const recentPosts = useMemo(() => {
    if (!post) return [];
    return blogs.filter((b) => b.id !== post.id).slice(0, 4);
  }, [blogs, post]);

  const relatedPosts = useMemo(() => {
    if (!post) return [];
    const sameCat = blogs.filter((b) => b.id !== post.id && b.category === post.category);
    const others = blogs.filter((b) => b.id !== post.id && b.category !== post.category);
    return [...sameCat, ...others].slice(0, 3);
  }, [blogs, post]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of blogs) {
      if (b.category) {
        counts.set(b.category, (counts.get(b.category) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries());
  }, [blogs]);

  const articleSchema = useMemo(() => {
    if (!post) return undefined;
    const origin = getCanonicalOrigin();
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: post.title,
        description: post.excerpt,
        image: post.coverImage,
        author: { '@type': 'Organization', name: post.author },
        datePublished: post.publishedAt,
        articleSection: post.category,
        mainEntityOfPage: `${origin}/blogs/${post.slug}`,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: `${origin}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Blogs',
            item: `${origin}/blogs`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: post.title,
            item: `${origin}/blogs/${post.slug}`,
          },
        ],
      },
    ];
  }, [post]);

  if (!post) {
    return (
      <PageTransition>
        <SeoHead
          title="Article Not Found – Fifty Dollar Shop"
          description="The requested studio blog article could not be found."
          canonicalPath="/blogs"
        />
        <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
          <BookOpen className="mx-auto h-10 w-10 text-slate-300" />
          <h1 className="mt-4 font-display text-2xl font-bold text-slate-950">
            Article not found
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            This post may have been removed or renamed in Studio Admin.
          </p>
          <Link
            to="/blogs"
            className="mt-6 inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#0047B3] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#00358A]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to All Blogs</span>
          </Link>
        </div>
      </PageTransition>
    );
  }

  const blocks = post.content
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  const sectionHeadings = blocks
    .filter((b) => b.startsWith('## '))
    .map((b) => b.replace(/^##\s+/, '').trim());

  const handleCopyLink = async () => {
    const url = `${getCanonicalOrigin()}/blogs/${post.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const authorInitials = post.author
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <PageTransition>
      <SeoHead
        title={`${post.title} – Fifty Dollar Shop Journal`}
        description={post.excerpt}
        keywords={post.tags}
        canonicalPath={`/blogs/${post.slug}`}
        ogType="article"
        ogImage={post.coverImage}
        structuredData={articleSchema}
      />

      <article className="bg-white py-10 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          {/* Top Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="flex items-center justify-center gap-2 text-[11px] font-medium text-slate-400"
          >
            <Link to="/" className="hover:text-[#0047B3]">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link to="/blogs" className="hover:text-[#0047B3]">
              Blogs
            </Link>
            <span aria-hidden="true">/</span>
            <span className="truncate text-slate-700">{post.category}</span>
          </nav>

          {/* Centered Classic Editorial Header */}
          <header className="mx-auto mt-6 max-w-3xl text-center">
            <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-slate-950 sm:text-5xl text-balance">
              {post.title}
            </h1>

            <p className="mt-4 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500">
              {post.category} · ON {post.publishedAt} · POSTED BY {post.author} · {post.readTime}
            </p>
          </header>

          {/* Classic 3-Column Editorial Grid: Left Studio Sidebar | Center Article | Right Recent & Index */}
          <div className="mt-12 grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
            {/* LEFT SIDEBAR (About Studio + Outline) */}
            <aside className="order-2 space-y-8 lg:order-1 lg:col-span-3 lg:sticky lg:top-28">
              <div>
                <h2 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-slate-900">
                  About Studio
                </h2>
                <div className="mt-4 overflow-hidden bg-[#F5F6F8]">
                  <img
                    src="/assets/aistudio/image_631217a8.webp"
                    alt="Fifty Dollar Shop Studio"
                    className="aspect-[4/3] w-full object-contain p-4 mix-blend-multiply"
                  />
                </div>
                <p className="mt-3 text-[11px] font-mono uppercase leading-relaxed tracking-wider text-slate-500">
                  Thoughtful everyday objects, honest material notes, and gift guides curated at $50 flat with free US shipping.
                </p>

                <div className="mt-5 border-t border-slate-200 pt-4">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-slate-900">
                    Explore More
                  </p>
                  <div className="mt-2.5 flex items-center gap-3 text-xs text-slate-600">
                    <Link to="/shop" className="font-semibold hover:text-[#0047B3]">
                      Shop $50
                    </Link>
                    <span aria-hidden="true">·</span>
                    <Link to="/blogs" className="font-semibold hover:text-[#0047B3]">
                      Journal
                    </Link>
                    <span aria-hidden="true">·</span>
                    <Link to="/contact" className="font-semibold hover:text-[#0047B3]">
                      Contact
                    </Link>
                  </div>
                </div>
              </div>

              {sectionHeadings.length > 0 && (
                <div className="hidden border-t border-slate-200 pt-5 lg:block">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-slate-900">
                    In This Article
                  </p>
                  <ul className="mt-2.5 space-y-2 text-xs text-slate-500">
                    {sectionHeadings.map((heading, idx) => (
                      <li key={heading} className="leading-snug">
                        <span className="mr-1.5 font-mono text-[10px] text-slate-400">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="text-slate-700">{heading}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </aside>

            {/* CENTER ARTICLE COLUMN */}
            <div className="order-1 lg:order-2 lg:col-span-6">
              {/* Hero Cover Photo */}
              <div className="overflow-hidden bg-[#F5F6F8]">
                <div className="aspect-[16/10] w-full">
                  <ProductImage
                    src={post.coverImage}
                    alt={post.imageAlt || post.title}
                    title={post.title}
                    fallbackVariant="editorial"
                    priority
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>

              {/* Stylized Excerpt Blockquote (Matching Editorial Pull-Quote) */}
              {post.excerpt && (
                <blockquote className="my-7 border-l-2 border-slate-400 pl-5 text-[15px] italic leading-relaxed text-slate-500">
                  {post.excerpt}
                </blockquote>
              )}

              {/* Article Body with Interactive ScrollIndex Reading Rail */}
              <ScrollIndex
                key={post.slug}
                scroller="window"
                selector="h2, h3"
                offset={116}
                className="mt-6"
              >
                <div className="space-y-6 text-[16px] leading-[1.82] text-slate-700">
                  {(() => {
                    const hasInlineInfographic =
                      Boolean(post.infographicImage) &&
                      post.content.includes(post.infographicImage ?? '');
                    const insertInfographicAfter =
                      !hasInlineInfographic && post.infographicImage
                        ? Math.min(Math.max(1, Math.floor(blocks.length / 2)), blocks.length - 1)
                        : -1;

                    return blocks.map((block, index) => {
                      const imgMatch = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(block);
                      let node;
                      if (imgMatch) {
                        const alt = imgMatch[1].trim() || post.title;
                        const src = imgMatch[2].trim();
                        node = (
                          <figure className="my-6 overflow-hidden border border-slate-200/80 bg-[#F8FAFD]">
                            <img
                              src={src}
                              alt={alt}
                              loading="lazy"
                              className="h-auto w-full object-contain"
                            />
                            {alt && alt !== post.title && (
                              <figcaption className="border-t border-slate-200/70 px-4 py-2 text-center text-xs text-slate-500">
                                {alt}
                              </figcaption>
                            )}
                          </figure>
                        );
                      } else if (block.startsWith('> ')) {
                        node = (
                          <blockquote className="my-6 border-l-2 border-slate-400 pl-5 italic text-slate-500">
                            {block.replace(/^>\s?/gm, '')}
                          </blockquote>
                        );
                      } else if (block.startsWith('## ')) {
                        node = (
                          <h2 className="scroll-mt-28 pt-3 font-display text-2xl font-bold tracking-tight text-slate-950">
                            {block.replace(/^##\s+/, '')}
                          </h2>
                        );
                      } else if (block.startsWith('### ')) {
                        node = (
                          <h3 className="scroll-mt-28 pt-2 font-display text-xl font-bold text-slate-950">
                            {block.replace(/^###\s+/, '')}
                          </h3>
                        );
                      } else if (block.split('\n').every((line) => /^[-*]\s+/.test(line.trim()))) {
                        node = (
                          <ul className="list-disc space-y-2 pl-6">
                            {block.split('\n').map((line, li) => (
                              <li key={li}>{line.trim().replace(/^[-*]\s+/, '')}</li>
                            ))}
                          </ul>
                        );
                      } else {
                        node = <p>{block}</p>;
                      }

                      return (
                        <div key={index} className="space-y-6">
                          {node}
                          {index === insertInfographicAfter && post.infographicImage && (
                            <figure className="my-8 overflow-hidden border border-slate-200/80 bg-[#F8FAFD]">
                              <img
                                src={post.infographicImage}
                                alt={post.infographicAlt || `${post.title} infographic`}
                                loading="lazy"
                                className="h-auto w-full object-contain"
                              />
                              {post.infographicAlt && (
                                <figcaption className="border-t border-slate-200/70 px-4 py-2 text-center text-xs text-slate-500">
                                  {post.infographicAlt}
                                </figcaption>
                              )}
                            </figure>
                          )}
                        </div>
                      );
                    });
                  })()}
                </div>
              </ScrollIndex>

              {/* Share & Topics Row (Matching Reference "SHARE THIS:" Strip) */}
              <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6">
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono uppercase tracking-wider text-slate-500">
                  <span className="font-bold text-slate-900">Share This:</span>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex items-center gap-1 hover:text-[#0047B3]"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Copied</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="h-3.5 w-3.5" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const shareUrl = `${getCanonicalOrigin()}/blogs/${post.slug}`;
                      if (navigator.share) {
                        void navigator.share({ title: post.title, url: shareUrl });
                      } else {
                        void handleCopyLink();
                      }
                    }}
                    className="inline-flex items-center gap-1 hover:text-[#0047B3]"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>Share</span>
                  </button>
                </div>

                {post.tags.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    {post.tags.slice(0, 4).map((tag, idx) => (
                      <span key={tag} className="inline-flex items-center gap-1.5">
                        {idx > 0 && <span aria-hidden="true">·</span>}
                        <span>{tag}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Author Bio Box (Matching Reference Jane Moore Avatar Box) */}
              <div className="mt-6 flex flex-col items-start gap-5 border-y border-slate-200 py-6 sm:flex-row sm:items-center">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-[#F8FAFD] font-mono text-sm font-bold text-[#021B4D]">
                  {authorInitials || 'FS'}
                </div>
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold text-slate-950">
                    {post.author}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Curating thoughtful gift guides, tactile everyday design stories, and practical studio finds — every object priced at $50 flat with free US shipping.
                  </p>
                </div>
              </div>
            </div>

            {/* RIGHT SIDEBAR (Recent Posts & Categories Archive) */}
            <aside className="order-3 space-y-8 lg:col-span-3 lg:sticky lg:top-28">
              {recentPosts.length > 0 && (
                <div>
                  <h2 className="border-b border-slate-200 pb-2 font-display text-xs font-bold uppercase tracking-[0.14em] text-slate-900">
                    Recent Posts
                  </h2>
                  <ul className="mt-4 space-y-5">
                    {recentPosts.map((recent) => (
                      <li key={recent.id}>
                        <Link to={`/blogs/${recent.slug}`} className="group block">
                          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            {recent.category}
                          </span>
                          <p className="mt-1 font-display text-sm font-bold leading-snug text-slate-900 transition-colors group-hover:text-[#0047B3] line-clamp-2">
                            {recent.title}
                          </p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {categoryCounts.length > 0 && (
                <div>
                  <h2 className="border-b border-slate-200 pb-2 font-display text-xs font-bold uppercase tracking-[0.14em] text-slate-900">
                    Topics
                  </h2>
                  <ul className="mt-3 space-y-2 text-xs text-slate-600">
                    {categoryCounts.map(([cat, count]) => (
                      <li key={cat} className="flex items-center justify-between">
                        <Link to="/blogs" className="hover:text-[#0047B3]">
                          {cat}
                        </Link>
                        <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                          ({count})
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </aside>
          </div>

          {/* Featured $50 Gifts from This Guide */}
          {featuredProducts.length > 0 && (
            <div className="mt-14 rounded-2xl border border-slate-200/90 bg-[#F8FAFD] p-5 sm:p-7">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#0047B3]">
                    Shop the Picks · Free USA Shipping
                  </span>
                  <h2 className="mt-1 font-display text-xl font-bold text-slate-950">
                    Featured $50 Gifts from This Guide
                  </h2>
                </div>
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#0047B3] hover:underline"
                >
                  <span>Shop All $50 Gifts</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
                {featuredProducts.map((item) => (
                  <Link
                    key={item.id}
                    to={`/product/${item.slug}`}
                    className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white transition-all hover:-translate-y-0.5 hover:border-[#0047B3]/40 hover:shadow-md"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                      <ProductImage
                        src={item.image}
                        alt={item.imageAlt}
                        title={item.name}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-3">
                      <h3 className="line-clamp-2 font-display text-xs font-bold leading-snug text-slate-950 group-hover:text-[#0047B3]">
                        {item.name}
                      </h3>
                      <span className="mt-2 font-mono text-xs font-bold text-[#0047B3] tabular-nums">
                        {formatPrice(item.price)} Flat
                      </span>
                    </div>
                  </Link>
                ))}
              </div>

              {categories.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-4 text-xs">
                  <span className="font-semibold text-slate-600">Browse Categories:</span>
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      to={getCategoryPath(cat.id)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-[#0047B3] transition-colors hover:border-[#0047B3] hover:bg-[#0047B3] hover:text-white"
                    >
                      {cat.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </article>

      {/* Related Posts Row */}
      {relatedPosts.length > 0 && (
        <section className="border-t border-slate-200/80 bg-[#FAFAFB] py-12 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-xl font-bold text-slate-950 sm:text-2xl">
                Related Posts
              </h2>
              <Link
                to="/blogs"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#0047B3] hover:underline whitespace-nowrap"
              >
                <span>All Studio Blogs</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
              {relatedPosts.map((rel) => (
                <article
                  key={rel.id}
                  className="group overflow-hidden rounded-xl border border-slate-200/90 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <Link to={`/blogs/${rel.slug}`} className="block">
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#F5F6F8]">
                      <ProductImage
                        src={rel.coverImage}
                        alt={rel.imageAlt || rel.title}
                        title={rel.title}
                        fallbackVariant="editorial"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-5">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-[#0047B3]">{rel.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{rel.readTime}</span>
                      </div>
                      <h3 className="mt-2 font-display text-base font-bold leading-snug text-slate-950 group-hover:text-[#0047B3] line-clamp-2">
                        {rel.title}
                      </h3>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </PageTransition>
  );
}
