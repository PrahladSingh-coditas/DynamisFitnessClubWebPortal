import { useEffect, useState } from 'react';
import { api, when } from '../api.js';
import Events from '../components/Events.jsx';

const TYPES = ['Nutrition workshop', 'Nutrition stall', 'Boot camp', 'Health camp'];

export default function Admin({ user }) {
  const [rows, setRows] = useState([]);
  const [message, setMessage] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    api('/admin/registrations').then((d) => setRows(d.registrations)).catch((e) => setMessage(e.message));
  }, [version]);

  async function create(e) {
    e.preventDefault();
    const form = e.target;
    const body = Object.fromEntries(new FormData(form));
    try {
      await api('/admin/events', 'POST', {
        ...body,
        startsAt: new Date(body.startsAt).toISOString(),
        capacity: Number(body.capacity),
      });
      form.reset();
      setVersion((v) => v + 1);
      setMessage('Event added.');
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <section className="wrap rise">
      <h2>Staff desk</h2>
      <form className="card form inline" onSubmit={create}>
        <label>Title<input name="title" required minLength="3" maxLength="100" /></label>
        <label>Type<select name="type">{TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label>Date and time<input name="startsAt" type="datetime-local" required /></label>
        <label>Capacity<input name="capacity" type="number" min="1" max="1000" defaultValue="30" required /></label>
        <label className="wide">Description<input name="description" required minLength="3" maxLength="500" /></label>
        <button className="btn">Add event</button>
        {message && <p role="status">{message}</p>}
      </form>

      <h2>Events</h2>
      <Events key={version} user={user} onDelete />

      <h2>Bookings</h2>
      {rows.length === 0 ? (
        <p>No bookings yet.</p>
      ) : (
        <div className="scroll">
          <table>
            <thead><tr><th>Event</th><th>When</th><th>Member</th><th>Email</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.event_id}-${r.email}`}>
                  <td>{r.title}</td><td>{when(r.starts_at)}</td><td>{r.name}</td><td>{r.email}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
