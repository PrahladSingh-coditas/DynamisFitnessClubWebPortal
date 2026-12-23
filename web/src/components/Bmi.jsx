import { useState } from 'react';

const BANDS = [
  [18.5, 'Below the healthy range'],
  [25, 'In the healthy range'],
  [30, 'Above the healthy range'],
  [Infinity, 'Well above the healthy range'],
];

// Worked out in the browser only. Nothing is sent or saved.
export default function Bmi() {
  const [height, setHeight] = useState(170);
  const [weight, setWeight] = useState(70);
  const bmi = weight / (height / 100) ** 2;
  const band = BANDS.find(([limit]) => bmi < limit)[1];

  return (
    <div className="card bmi">
      <label>
        Height: <strong>{height} cm</strong>
        <input type="range" min="130" max="210" value={height} onChange={(e) => setHeight(+e.target.value)} />
      </label>
      <label>
        Weight: <strong>{weight} kg</strong>
        <input type="range" min="35" max="180" value={weight} onChange={(e) => setWeight(+e.target.value)} />
      </label>
      <output>
        <span className="big">{bmi.toFixed(1)}</span>
        {band}
      </output>
      <p className="muted">BMI is a rough screen, not a diagnosis. It ignores muscle mass, and cut-offs differ by population.</p>
    </div>
  );
}
