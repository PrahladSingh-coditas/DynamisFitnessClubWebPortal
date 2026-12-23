import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, when } from '../api.js';

export default function Events({ user, onDelete }) {
  const [events, setEvents] = useState(null);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const load = () =>
    api('/events')
      .then((d) => setEvents(d.events))
      .catch((e) => setError(e.message));

  useEffect(() => {
    load();
  }, [user]);

  async function act(path, method) {
    setError('');
    try {
      await api(path, method);
    } catch (e) {
      setError(e.message);
    }
    load();
  }

  return (
    <>
      {error && <p className="error" role="alert">{error}</p>}
      {events?.length === 0 && <p>No upcoming events yet. Check back soon.</p>}
      <div className="grid">
        {events?.map((e) => (
          <article className="card" key={e.id}>
            <span className="tag">{e.type}</span>
            <h3>{e.title}</h3>
            <p>{e.description}</p>
            <p className="muted">
              {when(e.starts_at)} · {Math.max(e.capacity - e.booked, 0)} places left
            </p>
            {onDelete ? (
              <button
                className="btn ghost"
                onClick={() => confirm(`Delete "${e.title}" and its bookings?`) && act(`/admin/events/${e.id}`, 'DELETE')}
              >
                Delete
              </button>
            ) : e.joined ? (
              <button className="btn ghost" onClick={() => act(`/events/${e.id}/register`, 'DELETE')}>
                Booked ✓ Cancel
              </button>
            ) : (
              <button
                className="btn"
                disabled={e.booked >= e.capacity}
                onClick={() => (user ? act(`/events/${e.id}/register`, 'POST') : navigate('/join'))}
              >
                {e.booked >= e.capacity ? 'Full' : 'Book a place'}
              </button>
            )}
          </article>
        ))}
      </div>
    </>
  );
}
