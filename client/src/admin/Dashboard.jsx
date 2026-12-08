import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, formatDate } from '../api.js';
import { courseName } from '../data/courses.js';
import { AdminPage } from './AdminLayout.jsx';

export default function Dashboard() {
  const [s, setS] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/admin/stats').then(setS).catch((e) => setError(e.message)); }, []);

  return (
    <AdminPage title="Dashboard" actions={<><Link className="btn" to="/admin/blog/new">+ New blog post</Link><Link className="btn btn--primary" to="/admin/students">+ Add passed students</Link></>}>
      {error && <div className="alert alert--error">{error}</div>}
      {s && (
        <>
          <div className="stats">
            <Link className="stat" to="/admin/students"><span className="stat__n">{s.students}</span><span>Passed-student images ({s.onHome} on home)</span></Link>
            <Link className="stat" to="/admin/blog"><span className="stat__n">{s.posts}</span><span>Published blog posts</span></Link>
            <Link className="stat stat--accent" to="/admin/enquiries?status=unread"><span className="stat__n">{s.unread}</span><span>New enquiries</span></Link>
            <Link className="stat" to="/admin/enquiries"><span className="stat__n">{s.enquiries}</span><span>Total enquiries</span></Link>
          </div>
          <div className="grid2">
            <section className="card">
              <div className="card__head"><h2>Latest enquiries</h2><Link to="/admin/enquiries">View all →</Link></div>
              {s.latestEnquiries.length ? (
                <ul className="list">
                  {s.latestEnquiries.map((q) => (
                    <li key={q.id} className={q.is_read ? '' : 'unread'}>
                      <div>
                        <strong>{q.name}</strong> <span className={`tag tag--${q.source}`}>{q.source === 'hero' ? 'Hero form' : 'Contact form'}</span><br />
                        <small>{courseName(q.course)} · <a href={`tel:${q.phone}`}>{q.phone}</a></small>
                      </div>
                      <small className="muted">{formatDate(q.created_at, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</small>
                    </li>
                  ))}
                </ul>
              ) : <p className="muted">No enquiries yet. They will appear here when someone fills in the hero or contact form.</p>}
            </section>
            <section className="card">
              <div className="card__head"><h2>Latest passed-student images</h2><Link to="/admin/students">Manage →</Link></div>
              {s.latestStudents.length ? (
                <div className="mini-grid">
                  {s.latestStudents.map((st) => (
                    <div key={st.id} className={`mini${st.show_home ? '' : ' mini--off'}`}><img src={st.photo} alt="" loading="lazy" /></div>
                  ))}
                </div>
              ) : <p className="muted">No images yet. <Link to="/admin/students">Upload your first passed-student image</Link>.</p>}
            </section>
          </div>
        </>
      )}
    </AdminPage>
  );
}
