export class BadRequest extends Error {
  status = 400;
}

export function text(value, label, { min = 1, max = 100 } = {}) {
  const s = typeof value === 'string' ? value.trim() : '';
  if (s.length < min || s.length > max) throw new BadRequest(`${label} must be ${min} to ${max} characters.`);
  return s;
}

export function oneOf(value, label, allowed) {
  if (!allowed.includes(value)) throw new BadRequest(`Choose a valid ${label}.`);
  return value;
}

export function int(value, label, min, max) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) throw new BadRequest(`${label} must be ${min} to ${max}.`);
  return n;
}

export function email(value) {
  const s = text(value, 'Email', { min: 5, max: 200 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw new BadRequest('Enter a valid email address.');
  return s;
}

export function ageFrom(dob, today = new Date()) {
  const d = new Date(`${dob}T00:00:00Z`);
  const age = today.getUTCFullYear() - d.getUTCFullYear();
  const before =
    today.getUTCMonth() < d.getUTCMonth() ||
    (today.getUTCMonth() === d.getUTCMonth() && today.getUTCDate() < d.getUTCDate());
  return before ? age - 1 : age;
}

export function adultDob(value) {
  const valid =
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().startsWith(value);
  if (!valid) throw new BadRequest('Enter your date of birth.');
  const age = ageFrom(value);
  if (age < 18) throw new BadRequest('Membership is for adults aged 18 and above.');
  if (age > 110) throw new BadRequest('Check your date of birth.');
  return value;
}
