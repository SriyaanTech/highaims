import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api, formatDate } from '../api.js';
import { PHOTOS, SITE } from '../data/site.js';
import { PageBanner, BlogCard } from '../components/Bits.jsx';
import Markdown from '../components/Markdown.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';

export function BlogList() {
  usePageTitle('Blog');
  const [params] = useSearchParams();
  const page = Math.max(1, parseInt(params.get('page'), 10) || 1);
  const [data, setData] = useState(null);

  useEffect(() => {
    setData(null);
    api(`/posts?page=${page}&limit=9`).then(setData).catch(() => setData({ posts: [], pages: 1 }));
  }, [page]);

  return (
    <>
      <PageBanner eyebrow="Blog" title="Notes from the engine room." lead="Exam tips, study plans and guidance from our chief engineers and surveyors." image={PHOTOS.bridge} />
      <section className="section">
        <div className="container">
          {data === null ? (
            <div className="empty"><p>Loading…</p></div>
          ) : data.posts.length ? (
            <>
              <div className="post-grid">{data.posts.map((p) => <BlogCard key={p.id} p={p} />)}</div>
              {data.pages > 1 && (
                <nav className="pagination" aria-label="Pages">
                  {Array.from({ length: data.pages }, (_, i) => i + 1).map((n) => (
                    <Link key={n} to={n === 1 ? '/blog' : `/blog?page=${n}`} className={n === page ? 'active' : ''}>{n}</Link>
                  ))}
                </nav>
              )}
            </>
          ) : (
            <div className="empty"><p>New articles are on the way. Check back soon.</p></div>
          )}
        </div>
      </section>
    </>
  );
}

export function BlogPost() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  usePageTitle(data?.post?.title || 'Blog');

  useEffect(() => {
    setData(null);
    setError('');
    api(`/posts/${encodeURIComponent(slug)}`).then(setData).catch((e) => setError(e.message));
  }, [slug]);

  if (error) {
    return (
      <>
        <PageBanner eyebrow="Blog" title="Article not found." lead="It may have been moved or removed." image={PHOTOS.bridge} />
        <section className="section"><div className="container center"><Link to="/blog" className="btn btn--navy">See all articles</Link></div></section>
      </>
    );
  }
  if (!data) return <div className="section"><div className="container empty"><p>Loading…</p></div></div>;

  const { post, more } = data;
  const share = encodeURIComponent(`${post.title} ${window.location.href}`);

  return (
    <>
      <article>
        <header className="post-hero">
          {post.cover && <div className="post-hero__bg" style={{ backgroundImage: `url('${post.cover}')` }} aria-hidden="true" />}
          <div className="container post-hero__inner">
            <Link to="/blog" className="post-hero__back">← All articles</Link>
            <h1>{post.title}</h1>
            <p className="post-hero__meta">{formatDate(post.published_at, { day: 'numeric', month: 'long', year: 'numeric' })} · {SITE.short}</p>
          </div>
        </header>
        <div className="container post-body">
          {post.cover && <img className="post-body__cover" src={post.cover} alt="" />}
          {post.excerpt && <p className="post-body__lead">{post.excerpt}</p>}
          <Markdown text={post.content} />
          <div className="post-body__share">
            <span>Share:</span>
            <a href={`https://wa.me/?text=${share}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
            <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.href)}`} target="_blank" rel="noopener noreferrer">LinkedIn</a>
            <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`} target="_blank" rel="noopener noreferrer">Facebook</a>
          </div>
          <div className="post-cta">
            <div>
              <h3>Preparing for your next CoC?</h3>
              <p>Talk to our team about the right course and batch for you.</p>
            </div>
            <Link to="/contact" className="btn btn--brass">Get free guidance</Link>
          </div>
        </div>
      </article>

      {more.length > 0 && (
        <section className="section achievers--tint">
          <div className="container">
            <div className="section__head"><p className="eyebrow">Keep reading</p><h2 className="section__title">More from the blog.</h2></div>
            <div className="post-grid">{more.map((p) => <BlogCard key={p.id} p={p} />)}</div>
          </div>
        </section>
      )}
    </>
  );
}
