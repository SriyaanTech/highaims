import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { SITE } from '../data/site.js';
import { COURSES } from '../data/courses.js';

const NAV = [
  ['Home', '/'],
  ['About', '/about'],
  ['Courses', '/courses'],
  ['Our Achievers', '/achievers'],
  ['Accommodation', '/accommodation'],
  ['Gallery', '/gallery'],
  ['Blog', '/blog'],
  ['Contact', '/contact'],
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const cls = ({ isActive }) => `nav__link${isActive ? ' active' : ''}`;

  return (
    <>
      <div className="topbar">
        <div className="container topbar__inner">
          <span>⚓ India's first online knowledge-sharing platform for marine engineers</span>
          <span className="topbar__right">
            <a href={`tel:${SITE.phoneTel}`}>📞 {SITE.phone}</a>
            <span className="topbar__sep">|</span>
            <span>{SITE.hours}</span>
          </span>
        </div>
      </div>

      <header className={`header${scrolled ? ' scrolled' : ''}`}>
        <div className="container header__inner">
          <Link to="/" className="logo" aria-label={`${SITE.name} home`}>
            <img src="/logo.png" alt="HATC logo" className="logo__img" width="58" height="62" />
            <span className="logo__text">
              <strong>{SITE.short}</strong>
              <small>{SITE.name}</small>
            </span>
          </Link>

          <nav className={`nav${open ? ' open' : ''}`} id="nav" aria-label="Main">
            {NAV.map(([label, to]) =>
              to === '/courses' ? (
                <div className="nav__dropdown" key={to}>
                  <NavLink to={to} className={({ isActive }) => cls({ isActive: isActive || pathname.startsWith('/courses') })}>
                    Courses <span className="caret">▾</span>
                  </NavLink>
                  <div className="nav__menu">
                    {Object.entries(COURSES).map(([slug, c]) => (
                      <Link key={slug} to={`/courses/${slug}`}>{c.title}</Link>
                    ))}
                  </div>
                </div>
              ) : (
                <NavLink key={to} to={to} end={to === '/'} className={cls}>{label}</NavLink>
              )
            )}
            <Link to="/contact" className="btn btn--brass nav__cta">Enquire Now</Link>
          </nav>

          <button
            className={`burger${open ? ' open' : ''}`}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="nav"
            onClick={() => setOpen((o) => !o)}
          >
            <span /><span /><span />
          </button>
        </div>
      </header>
    </>
  );
}
