// Rule-based starting programs. A trainer reviews and adjusts them in person.
export const GOALS = {
  strength: 'Build strength',
  weight_loss: 'Lose weight',
  endurance: 'Improve endurance',
  general: 'General fitness',
};
export const LEVELS = ['beginner', 'intermediate', 'experienced'];

const SESSIONS = {
  fullBody: ['Full body strength', ['Goblet squat', 'Push-up or chest press', 'Seated row', 'Glute bridge', 'Plank']],
  upper: ['Upper body', ['Bench press', 'Lat pulldown', 'Shoulder press', 'Cable row', 'Triceps and biceps']],
  lower: ['Lower body and core', ['Squat', 'Romanian deadlift', 'Walking lunge', 'Calf raise', 'Dead bug']],
  cardio: ['Steady cardio', ['Brisk walk, cycle or cross-trainer at a talking pace', 'Mobility cool-down']],
  intervals: ['Intervals', ['Bike or rower: 1 min hard, 2 min easy', 'Core circuit']],
  mobility: ['Mobility and balance', ['Hip and shoulder mobility', 'Single-leg balance', 'Light stretching']],
};

const ROTATIONS = {
  strength: ['upper', 'lower', 'fullBody', 'mobility'],
  weight_loss: ['fullBody', 'cardio', 'fullBody', 'intervals'],
  endurance: ['cardio', 'fullBody', 'intervals', 'cardio'],
  general: ['fullBody', 'cardio', 'mobility', 'fullBody'],
};

const DOSE = {
  beginner: { sets: '2 sets of 10–12', minutes: 30, maxDays: 3 },
  intermediate: { sets: '3 sets of 8–12', minutes: 45, maxDays: 5 },
  experienced: { sets: '4 sets of 6–10', minutes: 60, maxDays: 6 },
};

export function buildPlan({ goal, level, days, age, needsClearance }) {
  if (needsClearance) {
    return {
      needsClearance: true,
      summary:
        'You told us about a health concern. Please get clearance from a doctor, then talk to a trainer before starting a program.',
      sessions: [],
      tips: [],
    };
  }

  const dose = DOSE[level];
  const count = Math.min(days, dose.maxDays);
  const rotation = ROTATIONS[goal].map((key) =>
    // Over 60, swap high-intensity intervals for steady cardio.
    age >= 60 && key === 'intervals' ? 'cardio' : key,
  );

  const sessions = Array.from({ length: count }, (_, i) => {
    const key = rotation[i % rotation.length];
    const [title, exercises] = SESSIONS[key];
    const isCardio = key === 'cardio' || key === 'intervals' || key === 'mobility';
    return {
      day: i + 1,
      title,
      minutes: dose.minutes,
      volume: isCardio ? 'Comfortable, controlled effort' : dose.sets,
      exercises,
    };
  });

  const tips = [
    'Warm up for 8 minutes before every session.',
    'Leave at least one rest day each week.',
    'Stop and tell a trainer if you feel pain, chest discomfort or dizziness.',
  ];
  if (age >= 60) tips.push('Add weight slowly and include balance work.');
  if (days > count) tips.push(`At your level we plan ${count} days. Use the others for rest or walking.`);

  return {
    needsClearance: false,
    summary: `${GOALS[goal]}: ${count} days a week, about ${dose.minutes} minutes each.`,
    sessions,
    tips,
  };
}
