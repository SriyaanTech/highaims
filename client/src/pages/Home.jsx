import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { MMD_CENTRES, HERO_SLIDES, unsplash } from '../data/site.js';
import EnquiryForm from '../components/EnquiryForm.jsx';
import { AchieverCard, Lightbox, BlogCard, CourseCards, Method, ContactSection, CountUp, AboutBlock } from '../components/Bits.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';

/* ============ HERO SLIDER (form stays fixed on the right) ============ */
function HeroSlider() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef(null);
  const n = HERO_SLIDES.length;
  const go = useCallback((to) => setI(((to % n) + n) % n), [n]);

  useEffect(() => {
    if (paused || n < 2) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const t = setTimeout(() => go(i + 1), 6500);
    return () => clearTimeout(t);
  }, [i, paused, go, n]);

  const s = HERO_SLIDES[i];

  return (
    <section
      className="hero hero--slider"
      id="top"
      aria-roledescription="carousel"
      aria-label="Highlights"
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current == null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 50 && !e.target.closest('form')) go(i + (dx < 0 ? 1 : -1));
        touchX.current = null;
      }}
    >
      <div className="hero__slides" aria-hidden="true">
        {HERO_SLIDES.map((sl, k) => (
          <div key={k} className={`hero__slide${k === i ? ' is-active' : ''}`} style={{ backgroundImage: `url('${unsplash(sl.image, 1920)}')` }} />
        ))}
      </div>
      <div className="hero__shade" aria-hidden="true" />
      <div className="hero__grid-lines" aria-hidden="true" />

      <div className="container hero__inner">
        <div className="hero__copy" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          <div className="hero__slide-text" key={i} aria-live="polite">
            <p className="eyebrow">{s.eyebrow}</p>
            <h1 className="hero__title">{s.title}<br /><em>{s.accent}</em></h1>
            <p className="hero__lead">{s.lead}</p>
            <div className="hero__actions">
              <Link to={s.cta[1]} className="btn btn--brass">{s.cta[0]}</Link>
              <Link to={s.cta2[1]} className="btn btn--ghost">{s.cta2[0]}</Link>
            </div>
          </div>

          {n > 1 && (
            <div className="hero__controls">
              <button className="hero__arrow" onClick={() => go(i - 1)} aria-label="Previous slide">←</button>
              <div className="hero__dots" role="tablist">
                {HERO_SLIDES.map((_, k) => (
                  <button
                    key={k}
                    role="tab"
                    aria-selected={k === i}
                    aria-label={`Slide ${k + 1}`}
                    className={k === i ? 'active' : ''}
                    onClick={() => go(k)}
                  >
                    {k === i && !paused && <span className="hero__dot-progress" />}
                  </button>
                ))}
              </div>
              <button className="hero__arrow" onClick={() => go(i + 1)} aria-label="Next slide">→</button>
            </div>
          )}
        </div>

        <div className="hero__form" onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
          <EnquiryForm source="hero" />
        </div>
      </div>

      <div className="wave" aria-hidden="true">
        <svg viewBox="0 0 1440 80" preserveAspectRatio="none"><path d="M0,40 C240,80 480,0 720,40 C960,80 1200,0 1440,40 L1440,80 L0,80 Z" fill="var(--paper)" /></svg>
      </div>
    </section>
  );
}

/* ============ PASSED STUDENTS (images, managed in admin) ============ */
function Achievers() {
  const [students, setStudents] = useState(null);
  const [open, setOpen] = useState(null);
  const track = useRef(null);
  const paused = useRef(false);

  useEffect(() => {
    api('/students?home=1&limit=12').then((d) => setStudents(d.students)).catch(() => setStudents([]));
  }, []);

  useEffect(() => {
    if (!students?.length) return;
    const t = setInterval(() => {
      const el = track.current;
      if (!el || paused.current || document.hidden) return;
      const step = (el.firstElementChild?.getBoundingClientRect().width || 300) + 24;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 5;
      el.scrollTo({ left: atEnd ? 0 : el.scrollLeft + step, behavior: 'smooth' });
    }, 4000);
    return () => clearInterval(t);
  }, [students]);

  const scroll = (dir) => {
    const el = track.current;
    if (!el) return;
    const step = (el.firstElementChild?.getBoundingClientRect().width || 300) + 24;
    el.scrollBy({ left: step * dir, behavior: 'smooth' });
  };

  const items = (students ?? []).map((s) => ({ src: s.photo }));

  return (
    <section className="section achievers">
      <div className="container">
        <div className="section__head section__head--row">
          <div>
            <p className="eyebrow reveal">Our Achievers</p>
            <h2 className="section__title reveal">Recently cleared their CoC.</h2>
          </div>
          {students?.length > 0 && (
            <div className="carousel__nav">
              <button className="slider__btn" onClick={() => scroll(-1)} aria-label="Previous">←</button>
              <button className="slider__btn" onClick={() => scroll(1)} aria-label="Next">→</button>
            </div>
          )}
        </div>

        {students === null ? (
          <div className="empty"><p>Loading…</p></div>
        ) : students.length ? (
          <>
            <div
              className="carousel carousel--big"
              ref={track}
              onMouseEnter={() => (paused.current = true)}
              onMouseLeave={() => (paused.current = false)}
              onTouchStart={() => (paused.current = true)}
            >
              {students.map((s, k) => <AchieverCard key={s.id} s={s} onOpen={() => { paused.current = true; setOpen(k); }} />)}
            </div>
            <div className="center"><Link to="/achievers" className="btn btn--navy">View all achievers</Link></div>
          </>
        ) : (
          <div className="empty"><p>Our latest successful candidates will appear here soon.</p></div>
        )}
      </div>
      <Lightbox items={items} index={open} onIndex={setOpen} onClose={() => { setOpen(null); paused.current = false; }} />
    </section>
  );
}

/* ============ LATEST BLOG POSTS ============ */
function LatestPosts() {
  const [posts, setPosts] = useState([]);
  useEffect(() => {
    api('/posts?limit=3').then((d) => setPosts(d.posts)).catch(() => setPosts([]));
  }, []);
  if (!posts.length) return null;
  return (
    <section className="section blog-home">
      <div className="container">
        <div className="section__head section__head--row">
          <div>
            <p className="eyebrow reveal">From the blog</p>
            <h2 className="section__title reveal">Tips and guidance for your next CoC.</h2>
          </div>
          <Link to="/blog" className="btn btn--navy">All articles</Link>
        </div>
        <div className="post-grid">{posts.map((p) => <BlogCard key={p.id} p={p} />)}</div>
      </div>
    </section>
  );
}

export default function Home() {
  usePageTitle('MEO Class 1, 2, 4, ETO & UK CoC Coaching');
  return (
    <>
      <HeroSlider />

      <section className="centres" aria-label="MMD exam centres">
        <div className="marquee">
          <div className="marquee__track">
            {[...MMD_CENTRES, ...MMD_CENTRES].flatMap((c, i) => [<span key={`c${i}`}>MMD {c}</span>, <span key={`s${i}`}>✦</span>])}
          </div>
        </div>
      </section>

      <Achievers />

      <section className="facts container">
        <div className="fact reveal"><CountUp to={5} /><span className="fact__label">Exam programmes, Class 4 to UK CoC</span></div>
        <div className="fact reveal"><CountUp to={6} /><span className="fact__label">MMD centres our students appear at</span></div>
        <div className="fact reveal"><span className="fact__num">24×7</span><span className="fact__label">Onboard technical help for alumni</span></div>
        <div className="fact reveal"><span className="fact__num">2</span><span className="fact__label">Ways to learn: online &amp; in person</span></div>
      </section>

      <AboutBlock />

      <section className="section courses">
        <div className="container">
          <div className="section__head">
            <p className="eyebrow reveal">Our Programmes</p>
            <h2 className="section__title reveal">Choose your next certificate.</h2>
            <p className="section__sub reveal">Every programme includes study material, mock tests, mock oral interviews and doubt-clearing sessions.</p>
          </div>
          <div className="course-grid"><CourseCards /></div>
        </div>
      </section>

      <Method />

      <LatestPosts />

      {/* ============ CONTACT (form 2) ============ */}
      <ContactSection />
    </>
  );
}
