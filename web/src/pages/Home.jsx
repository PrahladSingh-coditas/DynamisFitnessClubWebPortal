import { Link } from 'react-router-dom';
import Bmi from '../components/Bmi.jsx';
import Events from '../components/Events.jsx';
import Reveal from '../components/Reveal.jsx';

const PILLARS = [
  ['🏋️', 'Professional guidance', 'Trained coaches lead you through routines grounded in exercise science.'],
  ['🏢', 'Modern infrastructure', 'Equipment for strength, cardio, endurance and all-round development.'],
  ['🧼', 'Hygiene and safety', 'Regular sanitization of machines, accessories and shared spaces.'],
  ['🥗', 'Nutrition awareness', 'Stalls, workshops and boot camps with qualified nutrition professionals.'],
  ['🩺', 'Health checkups', 'Periodic camps with free or subsidized screenings through healthcare partners.'],
  ['🎯', 'Personal programs', 'Plans shaped by your goal, age, experience and health.'],
  ['🤝', 'Inclusive community', 'For adults 18 and above, from first-timers to seasoned lifters.'],
];

const HYGIENE = [
  ['After every use', 'Wipe down benches, handles and mats'],
  ['Every few hours', 'Disinfect high-touch points and washrooms'],
  ['Daily', 'Deep clean floors and shared accessories'],
  ['Weekly', 'Equipment inspection and maintenance'],
];

export default function Home({ user }) {
  return (
    <>
      <section className="hero">
        <div className="blob one" />
        <div className="blob two" />
        <div className="wrap">
          <p className="eyebrow">Fitness · Nutrition · Preventive health</p>
          <h1>
            Stronger body. <span className="shine">Healthier life.</span>
          </h1>
          <p className="lead">
            More than a gym: coaching, nutrition know-how, clean facilities and health camps under one roof.
          </p>
          <div className="row">
            <Link className="btn pulse" to={user ? '/dashboard' : '/join'}>
              {user ? 'See my program' : 'Join the club'}
            </Link>
            <a className="btn ghost" href="#events">Upcoming events</a>
          </div>
        </div>
      </section>

      <section className="wrap">
        <h2>What you get</h2>
        <div className="grid">
          {PILLARS.map(([icon, title, body], i) => (
            <Reveal key={title} delay={(i % 4) * 90}>
              <article className="card lift">
                <div className="icon" aria-hidden="true">{icon}</div>
                <h3>{title}</h3>
                <p>{body}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="wrap">
        <h2>Our hygiene routine</h2>
        <ol className="timeline">
          {HYGIENE.map(([time, task], i) => (
            <li key={time}>
              <Reveal delay={i * 90}>
                <strong>{time}</strong>
                <span>{task}</span>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap" id="events">
        <h2>Workshops, boot camps and health camps</h2>
        <Events user={user} />
      </section>

      <section className="wrap">
        <h2>Quick BMI check</h2>
        <Reveal>
          <Bmi />
        </Reveal>
      </section>
    </>
  );
}
