import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { AdminPage } from './AdminLayout.jsx';
import { useAdmin } from './AdminContext.jsx';

export default function Password() {
  const { admin, setAdmin, notify } = useAdmin();
  const navigate = useNavigate();
  const [v, setV] = useState({ current: '', next: '', next2: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (v.next.length < 8) return setError('New password must be at least 8 characters.');
    if (v.next !== v.next2) return setError('New passwords do not match.');
    setBusy(true);
    try {
      await api('/auth/password', { method: 'POST', body: { current: v.current, next: v.next } });
      const wasForced = admin.must_change_password;
      setAdmin({ ...admin, must_change_password: false });
      setV({ current: '', next: '', next2: '' });
      notify('success', 'Password changed.');
      if (wasForced) navigate('/admin');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminPage title="Change Password">
      {admin.must_change_password && (
        <div className="alert alert--error">You are using the default password. Please choose a new one to continue.</div>
      )}
      {error && <div className="alert alert--error">{error}</div>}
      <form className="card stack narrow" onSubmit={submit}>
        <label>Current password<input type="password" value={v.current} onChange={set('current')} required autoComplete="current-password" /></label>
        <label>New password (min 8 characters)<input type="password" value={v.next} onChange={set('next')} required minLength={8} autoComplete="new-password" /></label>
        <label>Confirm new password<input type="password" value={v.next2} onChange={set('next2')} required minLength={8} autoComplete="new-password" /></label>
        <div className="actions"><button className="btn btn--primary" disabled={busy}>{busy ? 'Saving…' : 'Update password'}</button></div>
      </form>
    </AdminPage>
  );
}
