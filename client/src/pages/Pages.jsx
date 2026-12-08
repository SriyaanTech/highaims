/* About, Courses, Course detail, Accommodation, Gallery, Contact, 404 */
import { useEffect, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { COURSES } from '../data/courses.js';
import { SITE, PHOTOS, unsplash } from '../data/site.js';
import { PageBanner, CourseCards, Method, ContactSection, StockImg, AboutBlock } from '../components/Bits.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';

export function About() {
  usePageTitle('About Us');
  const values = [
    ['⚓', 'Experience at sea', 'Every class is taught by people who have done the job and sat the same exams.'],
    ['🎯', 'Exam focus', 'Mock tests and mock orals in the real exam pattern, so the exam day holds no surprises.'],
    ['🤝', 'Personal attention', 'Doubt-clearing sessions and one-to-one guidance on your weak areas.'],
    ['🌐', 'Learn anywhere', 'Live two-way online classes for candidates at home or between contracts.'],
  ];
  return (
    <>
      <PageBanner eyebrow="About HATC" title="An ocean of knowledge for marine engineers." lead="Founded by chief engineers and surveyors to help seafarers clear their CoC exams in the earliest attempt." image={PHOTOS.bridge} />
      <AboutBlock full />
      <section className="section values">
        <div className="container">
          <div className="section__head">
            <p className="eyebrow reveal">What we stand for</p>
            <h2 className="section__title reveal">Why candidates choose HATC.</h2>
          </div>
          <div className="value-grid">
            {values.map(([icon, t, d]) => (
              <div className="value reveal" key={t}><span className="value__icon">{icon}</span><h3>{t}</h3><p>{d}</p></div>
            ))}
          </div>
        </div>
      </section>
      <Method />
    </>
  );
}

export function Courses() {
  usePageTitle('All Courses');
  const [filter, setFilter] = useState('all');
  const tabs = [['all', 'All'], ['meo', 'MEO'], ['eto', 'ETO'], ['intl', 'International']];
  return (
    <>
      <PageBanner eyebrow="All Courses" title="Choose your next certificate." lead="Every programme includes study material, mock tests, mock oral interviews and doubt-clearing sessions." image={PHOTOS.machinery} />
      <section className="section courses">
        <div className="container">
          <div className="tabs" role="tablist" aria-label="Filter courses">
            {tabs.map(([k, label]) => (
              <button key={k} className={`tab${filter === k ? ' active' : ''}`} role="tab" aria-selected={filter === k} onClick={() => setFilter(k)}>{label}</button>
            ))}
          </div>
          <div className="course-grid"><CourseCards filter={filter} /></div>
        </div>
      </section>
      <Method />
    </>
  );
}

export function CourseDetail() {
  const { slug } = useParams();
  const course = COURSES[slug];
  usePageTitle(course?.title);

  if (!course) return <Navigate to="/courses" replace />;

  return (
    <>
      <PageBanner eyebrow={course.level} title={course.title} lead={course.summary} image={course.image} />
      <section className="section">
        <div className="container course-detail">
          <div className="course-detail__main">
            <p className="eyebrow reveal">Overview</p>
            <h2 className="section__title reveal">What this course gives you.</h2>
            <p className="lead reveal">{course.intro}</p>
            <h3 className="reveal">What's covered</h3>
            <ul className="ticks reveal">{course.covers.map((x) => <li key={x}>{x}</li>)}</ul>
            <h3 className="reveal">Included with every programme</h3>
            <div className="included reveal">
              <span>📚 Study material</span><span>📝 Mock tests</span><span>🎙️ Mock orals</span><span>❓ Doubt-clearing</span><span>📄 Documentation help</span><span>🛳️ 24×7 onboard support</span>
            </div>
          </div>
          <aside className="course-detail__side reveal">
            <div className="side-card">
              <span className="side-card__badge">{course.badge}</span>
              <h3>{course.title}</h3>
              <dl>
                <dt>Level</dt><dd>{course.level}</dd>
                <dt>Mode</dt><dd>Online (live) &amp; in person</dd>
                <dt>Faculty</dt><dd>Chief engineers &amp; surveyors</dd>
              </dl>
              <Link to={`/contact?course=${slug}#contact`} className="btn btn--brass btn--block">Enquire about this course</Link>
              <a href={`tel:${SITE.phoneTel}`} className="btn btn--outline btn--block">📞 {SITE.phone}</a>
            </div>
          </aside>
        </div>
      </section>

    </>
  );
}

export function Accommodation() {
  usePageTitle('Accommodation');
  return (
    <>
      <PageBanner eyebrow="Accommodation" title="A place to stay while you study." lead="For outstation candidates attending in-person classes." image={PHOTOS.room} />
      <section className="section">
        <div className="container stay__grid">
          <div>
            <p className="eyebrow reveal">Coming from out of town?</p>
            <h2 className="section__title reveal">Spend your days studying, not commuting.</h2>
            <p className="reveal">We help outstation candidates find a place to stay close to the centre, so your time goes into preparation. Ask us about availability when you enquire, and we'll share the options for your batch dates.</p>
            <ul className="ticks reveal">
              <li>Close to the training centre</li>
              <li>Arranged for in-person batches</li>
              <li>Ask for current availability when you enquire</li>
            </ul>
            <Link to="/contact" className="btn btn--navy reveal">Ask about accommodation</Link>
          </div>
          {/* Stock photos: replace with real photos of your accommodation */}
          <div className="gallery">
            {[['g1', PHOTOS.room, 'Room'], ['g2', PHOTOS.question, 'Study'], ['g3', PHOTOS.classroom, 'Classroom'], ['g4', PHOTOS.lecture, 'Campus']].map(([g, id, label]) => (
              <figure key={g} className={`photo-placeholder ${g} reveal`}>
                <span>{label}</span>
                <StockImg id={id} alt={label} />
              </figure>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

const GALLERY = [
  [PHOTOS.lecture, 'Lecture in progress'],
  [PHOTOS.controlRoom, 'Engine control room'],
  [PHOTOS.classroom, 'Students in class'],
  [PHOTOS.ship, 'At sea'],
  [PHOTOS.machinery, 'Engine room machinery'],
  [PHOTOS.question, 'Question time'],
  [PHOTOS.bridge, 'View from the bridge'],
  [PHOTOS.pipes, 'Pipework'],
  [PHOTOS.room, 'Accommodation'],
];

export function Gallery() {
  usePageTitle('Gallery');
  const [open, setOpen] = useState(null);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setOpen(null);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  return (
    <>
      <PageBanner eyebrow="Gallery" title="Life at HATC." lead="Classes, campus and the ships our students go back to." image={PHOTOS.classroom} />
      <section className="section">
        <div className="container">
          <div className="masonry">
            {GALLERY.map(([id, cap]) => (
              <button key={id + cap} className="masonry__item reveal" onClick={() => setOpen([id, cap])}>
                <img src={unsplash(id, 700)} alt={cap} loading="lazy" />
                <span>{cap}</span>
              </button>
            ))}
          </div>
        </div>
      </section>
      {open && (
        <div className="lightbox" onClick={(e) => e.target === e.currentTarget && setOpen(null)}>
          <button className="lightbox__close" aria-label="Close" onClick={() => setOpen(null)}>×</button>
          <figure><img src={unsplash(open[0], 1600)} alt={open[1]} /><figcaption>{open[1]}</figcaption></figure>
        </div>
      )}
    </>
  );
}

export function Contact() {
  usePageTitle('Contact Us');
  const [params] = useSearchParams();
  const faqs = [
    ["Can I attend classes online while I'm at home between contracts?", 'Yes. Online classes are live with two-way interaction, so you can ask questions in real time just like in the classroom.'],
    ['Do you help with the CoC documentation?', 'Yes. Along with exam preparation, we guide you through the documentation required for your CoC application.'],
    ['Do you conduct mock oral exams?', 'Yes. Mock orals are conducted by our chief engineers and surveyors, following the pattern of the actual exam.'],
    ['What support do I get after I pass?', 'Our alumni get 24×7 onboard technical support, and guidance if they want to explore other maritime careers.'],
    ['Which MMD centres do your students appear at?', 'Mumbai, Noida, Chennai, Kochi, Kolkata and Delhi.'],
  ];
  return (
    <>
      <PageBanner eyebrow="Contact Us" title="Talk to our team." lead="Questions about a course, batch dates or accommodation? We are a call or a message away." image={PHOTOS.ship} />
      <ContactSection defaultCourse={params.get('course') ?? ''} />
      <section className="section faq">
        <div className="container faq__grid">
          <div>
            <p className="eyebrow reveal">FAQ</p>
            <h2 className="section__title reveal">Questions candidates ask us.</h2>
          </div>
          <div className="accordion">
            {faqs.map(([q, a], i) => (
              <details className="reveal" key={q} open={i === 0}><summary>{q}</summary><p>{a}</p></details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export function NotFound() {
  usePageTitle('Page not found');
  return (
    <>
      <PageBanner eyebrow="404" title="This page has sailed." lead="The page you were looking for doesn't exist." />
      <section className="section"><div className="container center"><Link to="/" className="btn btn--navy">Back to home</Link></div></section>
    </>
  );
}

export { StockImg };
