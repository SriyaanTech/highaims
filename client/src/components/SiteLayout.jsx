import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header.jsx';
import Footer from './Footer.jsx';
import { SITE } from '../data/site.js';

/* Adds the "in" class to .reveal elements as they scroll into view,
   including ones rendered later (e.g. after data loads). */
function useReveal() {
  const { pathname } = useLocation();
  useEffect(() => {
    const root = document.querySelector('.site');
    if (!root) return;
    if (!('IntersectionObserver' in window)) {
      root.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
      return;
    }
    let i = 0;
    const seen = new WeakSet(); // per-effect, so React StrictMode's double run starts fresh
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.12 }
    );
    const scan = () =>
      root.querySelectorAll('.reveal:not(.in)').forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        el.style.transitionDelay = `${(i++ % 4) * 70}ms`;
        io.observe(el);
      });
    scan();
    // Safety net: if animations never start for any reason, show all content
    const safety = setTimeout(() => {
      if (!root.querySelector('.reveal.in')) root.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
    }, 2000);
    const mo = new MutationObserver(scan);
    mo.observe(root, { childList: true, subtree: true });
    return () => {
      clearTimeout(safety);
      io.disconnect();
      mo.disconnect();
    };
  }, [pathname]);
}

export default function SiteLayout() {
  const { pathname, hash } = useLocation();
  useReveal();

  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 50);
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <div className="site">
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
      <a href={`https://wa.me/${SITE.whatsapp}`} className="whatsapp" target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp">
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path fill="currentColor" d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3zm0 23.6a10.6 10.6 0 0 1-5.4-1.5l-.4-.2-3.9 1 1-3.8-.2-.4A10.6 10.6 0 1 1 16 26.6zm5.8-7.9c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7 0a8.7 8.7 0 0 1-4.3-3.8c-.3-.6.3-.5.9-1.7.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4 3.6 3.6 0 0 0-1.1 2.7 6.3 6.3 0 0 0 1.3 3.3 14.4 14.4 0 0 0 5.5 4.9c2 .9 2.8.9 3.9.8a3.3 3.3 0 0 0 2.1-1.5 2.7 2.7 0 0 0 .2-1.5c-.1-.2-.3-.3-.6-.4z" />
        </svg>
      </a>
    </div>
  );
}
