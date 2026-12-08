/* Small shared pieces for the public site. */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { COURSES } from '../data/courses.js';
import { SITE, PHOTOS, unsplash } from '../data/site.js';
import { formatDate } from '../api.js';
import EnquiryForm from './EnquiryForm.jsx';

/** Image that quietly disappears if it fails to load (the placeholder shows instead). */
export function StockImg({ id, w = 900, alt = '', ...rest }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return <img src={unsplash(id, w)} alt={alt} loading="lazy" onError={() => setFailed(true)} {...rest} />;
}

export function PageBanner({ eyebrow, title, lead, image = PHOTOS.ship }) {
  return (
    <section className="banner" style={{ '--banner-img': `url('${unsplash(image, 1800)}')` }}>
      <div className="container banner__inner">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {lead && <p className="banner__lead">{lead}</p>}
      </div>
    </section>
  );
}

/** A passed-student image. Click to open it larger. */
export function AchieverCard({ s, onOpen }) {
  const [ok, setOk] = useState(true);
  if (!s.photo || !ok) return null;
  return (
    <button type="button" className="achiever-img" onClick={() => onOpen?.(s)} aria-label="View image larger">
      <img src={s.photo} alt="Student who passed with HATC" loading="lazy" onError={() => setOk(false)} />
    </button>
  );
}

/** Full-screen image viewer with next/previous. */
export function Lightbox({ items, index, onClose, onIndex }) {
  useEffect(() => {
    if (index == null) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onIndex((index + 1) % items.length);
      if (e.key === 'ArrowLeft') onIndex((index - 1 + items.length) % items.length);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [index, items.length, onClose, onIndex]);
  if (index == null || !items[index]) return null;
  const it = items[index];
  return (
    <div className="lightbox" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <button className="lightbox__close" aria-label="Close" onClick={onClose}>×</button>
      {items.length > 1 && (
        <>
          <button className="lightbox__nav lightbox__nav--prev" aria-label="Previous" onClick={() => onIndex((index - 1 + items.length) % items.length)}>‹</button>
          <button className="lightbox__nav lightbox__nav--next" aria-label="Next" onClick={() => onIndex((index + 1) % items.length)}>›</button>
        </>
      )}
      <figure>
        <img src={it.src} alt={it.caption || ''} />
        {it.caption && <figcaption>{it.caption}</figcaption>}
      </figure>
    </div>
  );
}

export function BlogCard({ p }) {
  return (
    <article className="post-card reveal">
      <Link to={`/blog/${p.slug}`} className="post-card__img">
        {p.cover ? <img src={p.cover} alt="" loading="lazy" /> : <span>HATC Blog</span>}
      </Link>
      <div className="post-card__body">
        <p className="post-card__date">{formatDate(p.published_at, { day: 'numeric', month: 'long', year: 'numeric' })}</p>
        <h3><Link to={`/blog/${p.slug}`}>{p.title}</Link></h3>
        {p.excerpt && <p className="post-card__excerpt">{p.excerpt}</p>}
        <Link to={`/blog/${p.slug}`} className="course__link">Read more →</Link>
      </div>
    </article>
  );
}

export function CourseCards({ filter = 'all' }) {
  return (
    <>
      {Object.entries(COURSES).map(([slug, c]) => (
        <article key={slug} className={`course reveal${filter !== 'all' && c.cat !== filter ? ' hidden' : ''}`}>
          <div className="course__img"><StockImg id={c.image} w={700} /></div>
          <div className="course__tag">{c.level}</div>
          <span className="course__class">{c.badge}</span>
          <h3>{c.title}</h3>
          <p>{c.summary}</p>
          <ul>{c.covers.slice(0, 3).map((x) => <li key={x}>{x}</li>)}</ul>
          <Link to={`/courses/${slug}`} className="course__link">View course details →</Link>
        </article>
      ))}
      <article className="course course--cta reveal">
        <h3>Not sure which course fits?</h3>
        <p>Tell us your current certificate and sea time. We'll tell you the right next step and how to prepare for it.</p>
        <Link to="/contact" className="btn btn--brass">Get free guidance</Link>
      </article>
    </>
  );
}

export function Method() {
  const steps = [
    ['Counselling', 'We review your certificates, sea time and target exam, and map out a plan.'],
    ['Classes', 'Topic-by-topic teaching by chief engineers, in the classroom or live online.'],
    ['Mock tests', 'Exam-pattern papers with feedback, so weak areas show up early.'],
    ['Mock orals', "Interviews run the way surveyors run them, until you're calm in the chair."],
    ['Beyond the exam', "Paperwork help, then 24×7 technical support once you're back on board."],
  ];
  return (
    <section className="section method">
      <div className="container">
        <div className="section__head section__head--light">
          <p className="eyebrow reveal">How we prepare you</p>
          <h2 className="section__title reveal">From first class to the surveyor's desk.</h2>
        </div>
        <ol className="steps">
          {steps.map(([t, d], i) => (
            <li className="step reveal" key={t}>
              <span className="step__n">{String(i + 1).padStart(2, '0')}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </li>
          ))}
        </ol>
        <div className="modes">
          <div className="mode reveal">
            <div className="mode__img"><StockImg id={PHOTOS.classroom} alt="Students in a classroom" /></div>
            <h3>🏫 In-person classes</h3>
            <p>Learn alongside other candidates with direct access to faculty. Accommodation can be arranged for outstation students.</p>
          </div>
          <div className="mode reveal">
            <div className="mode__img"><StockImg id={PHOTOS.ship} alt="Cargo ship at sea" /></div>
            <h3>💻 Live online classes</h3>
            <p>Join from home or between contracts. Classes are live with two-way interaction, so you can ask questions as you go.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ContactSection({ defaultCourse = '' }) {
  return (
    <section className="section contact" id="contact">
      <div className="container contact__grid">
        <div className="contact__info">
          <p className="eyebrow reveal">Contact us</p>
          <h2 className="section__title reveal">Plot your course to the next CoC.</h2>
          <p className="reveal">Send us your details and our team will call you back with a plan.</p>
          <ul className="contact__list reveal">
            <li><span>📞</span><div><small>Phone</small><a href={`tel:${SITE.phoneTel}`}>{SITE.phone}</a></div></li>
            <li><span>✉️</span><div><small>Email</small><a href={`mailto:${SITE.email}`}>{SITE.email}</a></div></li>
            <li><span>🕗</span><div><small>Office hours</small><span>{SITE.hours}</span></div></li>
          </ul>
        </div>
        <div className="reveal">
          <EnquiryForm source="contact" defaultCourse={defaultCourse} />
        </div>
      </div>
    </section>
  );
}

export function CountUp({ to }) {
  const ref = useRef(null);
  const [n, setN] = useState(to);
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min((now - start) / 1200, 1);
        setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(tick);
      };
      setN(0);
      requestAnimationFrame(tick);
    }, { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, [to]);
  return <span className="fact__num" ref={ref}>{n}</span>;
}

export function AboutBlock({ full = false }) {
  return (
    <section className="section about">
      <div className="container about__grid">
        <div className="about__media reveal">
          {/* Stock photo: replace with a real photo of C/E Rajiv Singh */}
          <div className="photo-placeholder photo-placeholder--tall">
            <span>Photo</span>
            <StockImg id={full ? PHOTOS.controlRoom : PHOTOS.bridge} alt="" />
          </div>
          <div className="about__badge"><strong>C/E Rajiv Singh</strong><span>Founder &amp; Director</span></div>
        </div>
        <div className="about__copy">
          <p className="eyebrow reveal">{full ? 'Our story' : 'About HATC'}</p>
          <h2 className="section__title reveal">Built by chief engineers, for the engineers coming up behind them.</h2>
          <p className="reveal">
            High AIMS Training Center was started by <strong>C/E Rajiv Singh</strong> together with fellow chief engineers and surveyors
            {full ? ". We are India's first online knowledge-sharing platform for marine engineers, and our aim is simple" : ', with one goal'}: help
            seafarers upgrade their Certificate of Competency without wasted attempts.
          </p>
          {full && (
            <p className="reveal">
              We coach for the written and oral CoC exams, guide you through the documentation the MMD asks for, and stay with you after you pass.
              Our alumni get round-the-clock technical support while they are sailing, plus guidance on maritime careers ashore.
            </p>
          )}
          <ul className="ticks reveal">
            <li>Faculty of serving and retired chief engineers &amp; surveyors</li>
            <li>Classes in person and live online with two-way interaction</li>
            <li>Help with CoC paperwork as well as the exam itself</li>
            <li>24×7 onboard technical support for alumni</li>
          </ul>
          {!full && <Link to="/about" className="btn btn--navy reveal">Read more</Link>}
        </div>
      </div>
    </section>
  );
}
