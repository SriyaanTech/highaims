import { useId, useState } from 'react';
import { api } from '../api.js';
import { COURSES } from '../data/courses.js';
import { MMD_CENTRES } from '../data/site.js';

const empty = (course = '') => ({ name: '', phone: '', email: '', course, centre: '', mode: 'Online', message: '', website: '' });

/**
 * Enquiry form used in two places:
 *   source="hero"    short form in the home page banner
 *   source="contact" full form (home page + contact page)
 */
export default function EnquiryForm({ source = 'contact', defaultCourse = '' }) {
  const isHero = source === 'hero';
  const id = useId();
  const [values, setValues] = useState(() => empty(COURSES[defaultCourse] ? defaultCourse : ''));
  const [invalid, setInvalid] = useState({});
  const [status, setStatus] = useState({ type: '', text: '' });
  const [sending, setSending] = useState(false);

  const set = (k) => (e) => {
    setValues((v) => ({ ...v, [k]: e.target.value }));
    setInvalid((i) => ({ ...i, [k]: false }));
  };

  const validate = () => {
    const bad = {};
    if (!values.name.trim()) bad.name = true;
    if (!/^[0-9+\s-]{10,20}$/.test(values.phone.trim())) bad.phone = true;
    if (!values.course) bad.course = true;
    if (!isHero && values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) bad.email = true;
    return bad;
  };

  const submit = async (e) => {
    e.preventDefault();
    const bad = validate();
    setInvalid(bad);
    if (Object.keys(bad).length) {
      setStatus({ type: 'err', text: 'Please fill in the highlighted fields.' });
      return;
    }
    setSending(true);
    try {
      const payload = isHero
        ? { source, name: values.name, phone: values.phone, course: values.course, centre: values.centre, website: values.website }
        : { source, ...values };
      const res = await api('/enquiries', { method: 'POST', body: payload });
      setStatus({ type: 'ok', text: res.message });
      setValues(empty());
    } catch (err) {
      const fieldErrors = err.data?.errors ?? {};
      setInvalid(Object.fromEntries(Object.keys(fieldErrors).map((k) => [k, true])));
      setStatus({ type: 'err', text: err.message });
    } finally {
      setSending(false);
    }
  };

  const inv = (k) => (invalid[k] ? 'invalid' : undefined);

  return (
    <form className={`form${isHero ? ' form--hero' : ''}`} onSubmit={submit} noValidate>
      <div className="hp" aria-hidden="true">
        <label>Leave empty<input type="text" tabIndex={-1} autoComplete="off" value={values.website} onChange={set('website')} /></label>
      </div>

      {isHero ? (
        <>
          <h3>Get a free counselling call</h3>
          <p className="form__sub">Tell us your next exam. We'll call you back.</p>
        </>
      ) : (
        <h3>Course enquiry</h3>
      )}

      <div className="form__row">
        <label htmlFor={`${id}-name`}>Full name
          <input id={`${id}-name`} className={inv('name')} value={values.name} onChange={set('name')} maxLength={120} placeholder="Your name" autoComplete="name" required />
        </label>
        <label htmlFor={`${id}-phone`}>Phone
          <input id={`${id}-phone`} type="tel" className={inv('phone')} value={values.phone} onChange={set('phone')} maxLength={20} placeholder="10-digit mobile" autoComplete="tel" required />
        </label>
      </div>

      {!isHero && (
        <label htmlFor={`${id}-email`}>Email
          <input id={`${id}-email`} type="email" className={inv('email')} value={values.email} onChange={set('email')} maxLength={160} placeholder="you@example.com" autoComplete="email" />
        </label>
      )}

      <div className="form__row">
        <label htmlFor={`${id}-course`}>Course
          <select id={`${id}-course`} className={inv('course')} value={values.course} onChange={set('course')} required>
            <option value="">Select a course</option>
            {Object.entries(COURSES).map(([slug, c]) => <option key={slug} value={slug}>{c.title}</option>)}
          </select>
        </label>
        <label htmlFor={`${id}-centre`}>MMD centre
          <select id={`${id}-centre`} value={values.centre} onChange={set('centre')}>
            <option value="">Select a centre</option>
            {MMD_CENTRES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
      </div>

      {!isHero && (
        <>
          <fieldset className="form__mode">
            <legend>Preferred mode</legend>
            {['Online', 'In person'].map((m) => (
              <label className="pill" key={m}>
                <input type="radio" name={`${id}-mode`} value={m} checked={values.mode === m} onChange={set('mode')} />
                <span>{m}</span>
              </label>
            ))}
          </fieldset>
          <label htmlFor={`${id}-msg`}>Message
            <textarea id={`${id}-msg`} rows={3} maxLength={2000} value={values.message} onChange={set('message')} placeholder="Your current certificate, sea time, questions…" />
          </label>
        </>
      )}

      <button type="submit" className="btn btn--brass btn--block" disabled={sending}>
        {sending ? 'Sending…' : isHero ? 'Request a call back' : 'Send enquiry'}
      </button>
      <p className={`form__status ${status.type}`} role="status" aria-live="polite">{status.text}</p>
    </form>
  );
}
