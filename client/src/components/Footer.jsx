import { Link } from 'react-router-dom';
import { SITE } from '../data/site.js';
import { COURSES } from '../data/courses.js';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div>
          <Link to="/" className="footer__logo"><img src="/logo.png" alt="HATC logo" width="84" height="90" /></Link>
          <p className="footer__about">Not just a coaching centre, but an ocean of knowledge. CoC exam preparation for marine engineers, online and in person.</p>
        </div>
        <div>
          <h4>Courses</h4>
          {Object.entries(COURSES).map(([slug, c]) => (
            <Link key={slug} to={`/courses/${slug}`}>{c.title}</Link>
          ))}
        </div>
        <div>
          <h4>Site Links</h4>
          <Link to="/">Home</Link>
          <Link to="/about">About Us</Link>
          <Link to="/achievers">Our Achievers</Link>
          <Link to="/accommodation">Accommodation</Link>
          <Link to="/gallery">Gallery</Link>
          <Link to="/blog">Blog</Link>
          <Link to="/contact">Contact Us</Link>
        </div>
        <div>
          <h4>Get in touch</h4>
          <p>📞 <a href={`tel:${SITE.phoneTel}`}>{SITE.phone}</a></p>
          <p>✉️ <a href={`mailto:${SITE.email}`}>{SITE.email}</a></p>
          <p>🕗 {SITE.hours}</p>
        </div>
      </div>
      <div className="container footer__bottom">
        <span>© {new Date().getFullYear()} {SITE.name}. All rights reserved.</span>
        <a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Back to top ↑</a>
      </div>
    </footer>
  );
}
