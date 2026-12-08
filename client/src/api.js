/* Small fetch wrapper for the Node API. Cookies carry the admin login. */
export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export async function api(path, { method = 'GET', body, form } = {}) {
  const opts = { method, credentials: 'same-origin', headers: {} };
  if (form) {
    opts.body = form; // FormData (file uploads)
  } else if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(`/api${path}`, opts);
  } catch {
    throw new ApiError('Could not reach the server. Check your connection.', 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && path.startsWith('/admin')) window.dispatchEvent(new Event('hatc:logout'));
    if (data.mustChangePassword) window.dispatchEvent(new Event('hatc:must-change'));
    throw new ApiError(data.error || data.message || 'Something went wrong.', res.status, data);
  }
  return data;
}

export const formatDate = (d, opts = { month: 'short', year: 'numeric' }) => {
  if (!d) return '';
  const dt = new Date(d.length === 10 ? `${d}T00:00:00` : d.replace(' ', 'T'));
  return Number.isNaN(dt.getTime()) ? '' : dt.toLocaleDateString('en-IN', opts);
};

export const initials = (name = '') =>
  name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('') || '?';
