// Matching plan names that are spelled slightly differently. Same "key" rule as the server.
export const planKey = (name) => String(name ?? '').toLowerCase().replace(/[^\p{L}\p{M}\p{N}+]/gu, '');

// Number of single-letter changes between two words.
const distance = (a, b) => {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(prev[j] + 1, next[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = next;
  }
  return prev[b.length];
};

// Looks like a typing mistake of the same name. Different numbers mean different plans.
export const isLikelySame = (a, b) => {
  const x = planKey(a);
  const y = planKey(b);
  if (!x || !y || x === y) return false;
  if (x.replace(/\D/g, '') !== y.replace(/\D/g, '')) return false;
  const size = Math.max(x.length, y.length);
  return size >= 4 && distance(x, y) <= (size >= 8 ? 2 : 1);
};

// Names to show for what has been typed: exact first, then containing it, then likely misspellings.
export const matchPlans = (plans, typed, limit = 8) => {
  const key = planKey(typed);
  if (!key) return plans.slice(0, limit);
  const rank = (p) => {
    const k = planKey(p.name);
    if (k === key) return 0;
    if (k.startsWith(key)) return 1;
    if (k.includes(key)) return 2;
    if (isLikelySame(p.name, typed)) return 3;
    return null;
  };
  return plans.map((p) => [rank(p), p]).filter(([r]) => r !== null).sort((a, b) => a[0] - b[0]).slice(0, limit).map(([, p]) => p);
};
