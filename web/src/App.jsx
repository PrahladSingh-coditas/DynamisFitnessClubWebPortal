import { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { api } from './api.js';
import Admin from './pages/Admin.jsx';
import Auth from './pages/Auth.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Home from './pages/Home.jsx';

export default function App() {
  // undefined means "still checking", null means signed out.
  const [user, setUser] = useState(undefined);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    api('/me').then((d) => setUser(d.user)).catch(() => setUser(null));
  }, []);

  useEffect(() => window.scrollTo(0, 0), [pathname]);

  async function signOut() {
    await api('/auth/logout', 'POST');
    setUser(null);
    navigate('/');
  }

  const guard = (allowed, page) =>
    user === undefined ? <p className="wrap">Loading…</p> : allowed ? page : <Navigate to="/login" replace />;

  return (
    <>
      <header className="nav">
        <Link to="/" className="logo">⚡ Dynamis <span>Fitness Club</span></Link>
        <nav>
          {user ? (
            <>
              <NavLink to="/dashboard">My program</NavLink>
              {user.isAdmin && <NavLink to="/admin">Staff</NavLink>}
              <button className="link" onClick={signOut}>Sign out</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Sign in</NavLink>
              <NavLink to="/join" className="btn small">Join</NavLink>
            </>
          )}
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home user={user} />} />
          <Route path="/join" element={<Auth mode="register" onSignedIn={setUser} />} />
          <Route path="/login" element={<Auth mode="login" onSignedIn={setUser} />} />
          <Route path="/dashboard" element={guard(user, <Dashboard user={user} onSignedOut={() => setUser(null)} />)} />
          <Route path="/admin" element={guard(user?.isAdmin, <Admin user={user} />)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer>Dynamis Fitness Club · Members must be 18 or older · Information here is not medical advice.</footer>
    </>
  );
}
