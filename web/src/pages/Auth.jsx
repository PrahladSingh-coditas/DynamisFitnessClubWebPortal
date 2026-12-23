import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';

export default function Auth({ mode, onSignedIn }) {
  const joining = mode === 'register';
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { user } = await api(`/auth/${mode}`, 'POST', Object.fromEntries(new FormData(e.target)));
      onSignedIn(user);
      navigate(user.isAdmin ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="wrap narrow rise">
      <form className="card form" onSubmit={submit} key={mode}>
        <h2>{joining ? 'Join the club' : 'Welcome back'}</h2>
        {joining && (
          <label>Full name<input name="name" required minLength="2" maxLength="80" autoComplete="name" /></label>
        )}
        <label>Email<input name="email" type="email" required autoComplete="email" /></label>
        <label>
          Password
          <input
            name="password"
            type="password"
            required
            minLength={joining ? 8 : 1}
            maxLength="128"
            autoComplete={joining ? 'new-password' : 'current-password'}
          />
        </label>
        {joining && (
          <label>Date of birth (18+ only)<input name="dob" type="date" required /></label>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Please wait…' : joining ? 'Create account' : 'Sign in'}</button>
        <p className="muted">
          {joining ? <>Already a member? <Link to="/login">Sign in</Link></> : <>New here? <Link to="/join">Join the club</Link></>}
        </p>
      </form>
    </section>
  );
}
