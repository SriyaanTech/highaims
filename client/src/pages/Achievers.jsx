import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { PHOTOS } from '../data/site.js';
import { PageBanner, AchieverCard, Lightbox } from '../components/Bits.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';

export default function Achievers() {
  usePageTitle('Our Achievers');
  const [params] = useSearchParams();
  const page = Math.max(1, parseInt(params.get('page'), 10) || 1);
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(null);

  useEffect(() => {
    setData(null);
    api(`/students?page=${page}&limit=24`).then(setData).catch(() => setData({ students: [], total: 0, pages: 1 }));
  }, [page]);

  const items = (data?.students ?? []).map((s) => ({ src: s.photo }));

  return (
    <>
      <PageBanner eyebrow="Our Achievers" title="Students who cleared their CoC with HATC." lead="Every picture here is a candidate who prepared with us and passed." image={PHOTOS.lecture} />
      <section className="section">
        <div className="container">
          {data === null ? (
            <div className="empty"><p>Loading…</p></div>
          ) : data.students.length ? (
            <>
              <div className="achiever-wall">
                {data.students.map((s, k) => <AchieverCard key={s.id} s={s} onOpen={() => setOpen(k)} />)}
              </div>
              {data.pages > 1 && (
                <nav className="pagination" aria-label="Pages">
                  {Array.from({ length: data.pages }, (_, i) => i + 1).map((n) => (
                    <Link key={n} to={n === 1 ? '/achievers' : `/achievers?page=${n}`} className={n === page ? 'active' : ''}>{n}</Link>
                  ))}
                </nav>
              )}
            </>
          ) : (
            <div className="empty"><p>Our successful candidates will appear here soon.</p></div>
          )}
        </div>
      </section>
      <Lightbox items={items} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />
    </>
  );
}
