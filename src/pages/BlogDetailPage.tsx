import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SeoHead } from '../components/SeoHead';
import { ProductImage } from '../components/ProductImage';
import { PageTransition } from '../components/MotionPrimitives';

export function BlogDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { blogs, getBlogBySlug } = useStore();
  const post = getBlogBySlug(slug);

  const relatedPosts = useMemo(() => {
    if (!post) return [];
    const sameCat = blogs.filter((b) => b.id !== post.id && b.category === post.category);
    const others = blogs.filter((b) => b.id !== post.id && b.category !== post.category);
    return [...sameCat, ...others].slice(0, 3);
  }, [blogs, post]);

  const articleSchema = useMemo(() => {
    if (!post) return undefined;
    return {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.excerpt,
      author: { '@type': 'Person', name: post.author },
      datePublished: post.publishedAt,
      articleSection: post.category,
    };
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

  return (
    <PageTransition>
      <SeoHead
        title={`${post.title} – Fifty Dollar Shop Journal`}
        description={post.excerpt}
        keywords={post.tags}
        canonicalPath={`/blogs/${post.slug}`}
        structuredData={articleSchema}
      />

      <article className="bg-white py-10 sm:py-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500">
            <Link to="/" className="hover:text-[#0047B3]">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link to="/blogs" className="hover:text-[#0047B3]">
              Blogs
            </Link>
            <span aria-hidden="true">/</span>
            <span className="truncate font-medium text-slate-900">{post.title}</span>
          </nav>

          {/* Header */}
          <header className="mt-6">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              <span className="font-semibold text-[#0047B3]">{post.category}</span>
              <span aria-hidden="true">·</span>
              <span>{post.publishedAt}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{post.readTime}</span>
              <span aria-hidden="true">·</span>
              <span>By {post.author}</span>
            </div>

            <h1 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight text-slate-950 sm:text-4xl lg:text-5xl text-balance">
              {post.title}
            </h1>

            <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
              {post.excerpt}
            </p>
          </header>

          {/* Cover Image */}
          <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200/80 bg-[#F5F6F8]">
            <div className="aspect-[16/9] w-full">
              <ProductImage
                src={post.coverImage}
                alt={post.imageAlt || post.title}
                title={post.title}
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          {/* Article Body */}
          <div className="mx-auto mt-10 max-w-3xl space-y-6 text-base leading-relaxed text-slate-700 sm:text-[17px]">
            {blocks.map((block, index) => {
              if (block.startsWith('## ')) {
                return (
                  <h2
                    key={index}
                    className="pt-4 font-display text-2xl font-bold tracking-tight text-slate-950"
                  >
                    {block.replace(/^##\s+/, '')}
                  </h2>
                );
              }
              if (block.startsWith('### ')) {
                return (
                  <h3
                    key={index}
                    className="pt-2 font-display text-xl font-bold text-slate-950"
                  >
                    {block.replace(/^###\s+/, '')}
                  </h3>
                );
              }
              return <p key={index}>{block}</p>;
            })}
          </div>

          {/* Article Footer Tags & Back Navigation */}
          <div className="mx-auto mt-12 flex max-w-3xl flex-col justify-between gap-4 border-t border-slate-200 pt-6 sm:flex-row sm:items-center">
            {post.tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-slate-700">Topics:</span>
                {post.tags.map((tag, idx) => (
                  <span key={tag} className="inline-flex items-center gap-2">
                    {idx > 0 && <span aria-hidden="true">·</span>}
                    <span>{tag}</span>
                  </span>
                ))}
              </div>
            )}

            <Link
              to="/blogs"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0047B3] hover:underline whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All Studio Blogs</span>
            </Link>
          </div>
        </div>
      </article>

      {/* Related Articles */}
      {relatedPosts.length > 0 && (
        <section className="border-t border-slate-200/80 bg-[#FAFAFB] py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-2xl font-bold text-slate-950">
                More from the Studio Journal
              </h2>
              <Link
                to="/shop"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#0047B3] hover:underline whitespace-nowrap"
              >
                <span>Explore $50 Objects</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-3">
              {relatedPosts.map((rel) => (
                <article
                  key={rel.id}
                  className="group overflow-hidden rounded-2xl border border-slate-200/90 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <Link to={`/blogs/${rel.slug}`} className="block">
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#F5F6F8]">
                      <ProductImage
                        src={rel.coverImage}
                        alt={rel.imageAlt || rel.title}
                        title={rel.title}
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
