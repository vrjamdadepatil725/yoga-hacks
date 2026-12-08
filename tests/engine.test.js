const E = require('../src/engine.js');
let n = 0, fail = 0;
function ok(c, m) { n++; if (!c) { fail++; if (fail < 15) console.log('FAIL', m); } }
const condSets = [[], ['bp'], ['diabetes'], ['thyroid'], ['back'], ['knee'], ['pregnancy'], ['bp', 'thyroid', 'diabetes'], ['back', 'knee'], ['bp', 'pregnancy']];
const goals = E.GOALS.map(g => g.id);
const dates = []; for (let d = 1; d <= 14; d++) dates.push('2026-12-' + String(d).padStart(2, '0'));
let minM = 99, maxM = 0, minS = 99;
for (const conds of condSets) for (const age of [30, 65]) for (const goal of goals) for (const level of [1, 2, 3]) for (const date of dates) for (const short of [false, true]) {
  const prof = { conds, age, goal };
  const r = E.buildRoutine(prof, level, date, { short });
  const all = conds.concat(age >= 60 ? ['age60'] : []);
  const tag = JSON.stringify([conds, age, goal, level, date, short]);
  ok(r.poses.length >= 3, 'too few poses ' + tag);
  ok(r.poses[r.poses.length - 1].cat === 'final', 'last not final ' + tag);
  ok(new Set(r.poses.map(p => p.id)).size === r.poses.length, 'dupes ' + tag);
  for (const p of r.poses) {
    const src = E.BY_ID[p.id];
    ok(!src.care.some(c => all.includes(c)), 'contraindicated ' + p.id + ' ' + tag);
    ok(p.secs >= 20, 'secs');
    ok(src.lv <= level, 'level');
  }
  if (all.includes('bp')) ok(!r.poses.some(p => p.cat === 'inversion'), 'bp inversion ' + tag);
  if (all.includes('thyroid')) ok(!r.poses.some(p => p.id === 'shoulderstand' || p.id === 'neck'), 'thyroid ' + tag);
  if (all.includes('pregnancy')) ok(!r.poses.some(p => ['supine', 'prone'].includes(p.cat) || p.id === 'savasana'), 'preg ' + tag);
  if (short) minS = Math.min(minS, r.minutes); else { minM = Math.min(minM, r.minutes); maxM = Math.max(maxM, r.minutes); }
  const r2 = E.buildRoutine(prof, level, date, { short });
  ok(JSON.stringify(r) === JSON.stringify(r2), 'nondeterministic');
}
// variety across days
const set = new Set(dates.map(d => E.buildRoutine({ conds: [], goal: 'general' }, 2, d).poses.map(p => p.id).join()));
ok(set.size >= 5, 'variety ' + set.size);
// duration adj
const a = E.buildRoutine({ conds: [] }, 1, '2026-12-01', { adj: -2 }).seconds, b = E.buildRoutine({ conds: [] }, 1, '2026-12-01', { adj: 2 }).seconds;
ok(a < b, 'adj');
ok(E.recommend({ conds: ['bp'], goal: 'general' })[0].pkg.id === 'bp', 'rec');
console.log(`${n} checks, ${fail} failed; minutes normal ${minM}-${maxM}, short min ${minS}; variety ${set.size}`);
process.exit(fail ? 1 : 0);
