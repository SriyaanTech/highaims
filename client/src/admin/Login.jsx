import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAdmin } from './AdminContext.jsx';
import { SITE } from '../data/site.js';

export default function Login() {
  const { admin, login } = useAdmin();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { document.title = `Admin login · ${SITE.short}`; }, []);
  if (admin) return <Navigate to="/admin" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const a = await login(username.trim(), password);
      navigate(a.must_change_password ? '/admin/password' : location.state?.from || '/admin', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin">
      <div className="auth">
        <div className="auth__card">
          <img src="/logo.png" alt="HATC logo" className="auth__logo" />
          <h1>Admin login</h1>
          <p className="muted">{SITE.name}</p>
          {error && <div className="alert alert--error">{error}</div>}
          <form className="stack" onSubmit={submit}>
            <label>Username<input value={username} onChange={(e) => setUsername(e.target.value)} required autoFocus autoComplete="username" /></label>
            <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" /></label>
            <button className="btn btn--primary btn--block" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
          </form>
          <Link to="/" className="auth__back">← Back to website</Link>
        </div>
      </div>
    </div>
  );
}
