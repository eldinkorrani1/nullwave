// Nearest-neighbour text classifier. Each labelled example is a binary word vector.
// The fixed checks are deliberately separate from both the seed data and lessons.
export const groups = ['Utilities', 'Groceries', 'Travel'];
const seed = [
  ['Power water', 0], ['Fruit bread', 1], ['Bus train', 2]
];
export const examples = [
  'North Grid electricity', 'Harbour Market produce', 'Metro Line rail',
  'Clear Stream heating', 'Orchard basket vegetables', 'Skyway shuttle flight'
];
const checks = [
  ['Monthly power bill', 0], ['Fresh bread', 1], ['City bus ticket', 2],
  ['Water service', 0], ['Fresh fruit', 1], ['Train ticket', 2],
  ['Grid payment', 0], ['Market checkout', 1], ['Metro ticket', 2],
  ['Winter heating', 0], ['Weekly vegetables', 1], ['Return flight', 2]
];
function words(text) {
  return new Set(text.toLowerCase().match(/[a-z]+/g) || []);
}
export function predict(history, text) {
  const tokens = words(text);
  const scores = groups.map(() => 0);
  let nearest = '', common = [], best = 0;
  const training = seed.concat(history.map(([id, label]) => [examples[id], label]));
  for (const [source, label] of training) {
    const features = words(source);
    const overlap = [...features].filter(word => tokens.has(word));
    if (!overlap.length) continue;
    const similarity = overlap.length / Math.sqrt(tokens.size * features.size);
    scores[label] = Math.max(scores[label], similarity);
    if (similarity > best) {
      nearest = source;
      common = overlap;
      best = similarity;
    }
  }
  const unique = best > 0 && scores.filter(score => score === best).length === 1;
  return {label: unique ? groups[scores.indexOf(best)] : 'Unclassified', scores, nearest, common, tied: best > 0 && !unique};
}
export function benchmark(history) {
  const rows = checks.map(([memo, expected]) => {
    const actual = predict(history, memo).label;
    return {memo, expected:groups[expected], actual, pass:actual === groups[expected]};
  });
  return {rows, passed:rows.filter(r => r.pass).length};
}
export function evaluateLesson(history, id, label) {
  if (!Number.isInteger(id) || !examples[id] || !Number.isInteger(label) || !groups[label] || history.some(row => row[0] === id)) return null;
  const candidate = [...history, [id, label]];
  const before = benchmark(history), after = benchmark(candidate);
  const regression = before.rows.some((row, i) => row.pass && !after.rows[i].pass);
  const accepted = !regression && after.passed > before.passed;
  return {accepted, before, after, candidate};
}
// Recheck saved examples against the current benchmark, including after an update.
export function restore(raw) {
  let records;
  try { records = JSON.parse(raw); } catch { return []; }
  if (!Array.isArray(records) || records.length > examples.length) return [];
  let history = [];
  for (const item of records) {
    if (!Array.isArray(item)) continue;
    const lesson = evaluateLesson(history, item[0], item[1]);
    if (lesson?.accepted) history = lesson.candidate;
  }
  return history;
}
