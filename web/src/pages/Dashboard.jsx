import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import Events from '../components/Events.jsx';

export default function Dashboard({ user, onSignedOut }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api('/profile').then(setData).catch((e) => setError(e.message));
  }, []);

  async function save(e) {
    e.preventDefault();
    setError('');
    const form = new FormData(e.target);
    try {
      setData(
        await api('/profile', 'PUT', {
          goal: form.get('goal'),
          level: form.get('level'),
          days: Number(form.get('days')),
          needsClearance: form.has('needsClearance'),
          consent: form.has('consent'),
        }),
      );
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteAccount() {
    if (!confirm('Delete your account, program and bookings? This cannot be undone.')) return;
    try {
      await api('/me', 'DELETE');
      onSignedOut();
      navigate('/');
    } catch (err) {
      setError(err.message);
    }
  }

  const { profile, plan } = data ?? {};

  return (
    <section className="wrap rise">
      <h2>Hi {user.name.split(' ')[0]} 👋</h2>
      {error && <p className="error" role="alert">{error}</p>}
      {data && (
        <form className="card form inline" onSubmit={save}>
          <label>
            Goal
            <select name="goal" defaultValue={profile?.goal ?? 'general'}>
              <option value="general">General fitness</option>
              <option value="strength">Build strength</option>
              <option value="weight_loss">Lose weight</option>
              <option value="endurance">Improve endurance</option>
            </select>
          </label>
          <label>
            Experience
            <select name="level" defaultValue={profile?.level ?? 'beginner'}>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="experienced">Experienced</option>
            </select>
          </label>
          <label>
            Days per week
            <input name="days" type="number" min="1" max="6" defaultValue={profile?.days ?? 3} required />
          </label>
          <label className="check">
            <input type="checkbox" name="needsClearance" defaultChecked={profile?.needs_clearance} />
            I have a heart condition, high blood pressure, diabetes, an injury, I am pregnant, or a doctor has told me to limit exercise.
          </label>
          <label className="check">
            <input type="checkbox" name="consent" required />
            I agree to the club storing these answers to build my program.
          </label>
          <button className="btn">{profile ? 'Update my program' : 'Build my program'}</button>
        </form>
      )}

      {plan && (
        <div key={JSON.stringify(plan)}>
          <p className={plan.needsClearance ? 'notice' : 'lead'}>{plan.summary}</p>
          <div className="grid">
            {plan.sessions.map((s, i) => (
              <article className="card rise" style={{ animationDelay: `${i * 80}ms` }} key={s.day}>
                <span className="tag">Day {s.day} · {s.minutes} min</span>
                <h3>{s.title}</h3>
                <p className="muted">{s.volume}</p>
                <ul>{s.exercises.map((x) => <li key={x}>{x}</li>)}</ul>
              </article>
            ))}
          </div>
          {plan.tips.length > 0 && (
            <ul className="muted">{plan.tips.map((t) => <li key={t}>{t}</li>)}</ul>
          )}
          <p className="muted">This is a starting point, not medical advice. A trainer will adjust it with you.</p>
        </div>
      )}

      <h2>Events</h2>
      <Events user={user} />
      <p><button className="link danger" onClick={deleteAccount}>Delete my account</button></p>
    </section>
  );
}
