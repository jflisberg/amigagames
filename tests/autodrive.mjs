// Runs the auto-driver through every stage without a browser.
// Usage: node tests/autodrive.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const code = html.match(/<script>([\s\S]*)<\/script>/)[1];

// Stand-in for DOM and canvas objects: every property is callable and chainable.
const stub = () => new Proxy(function () {}, {
  get: (t, k) => k in t ? t[k] : k === Symbol.toPrimitive ? () => 0 : (t[k] = stub()),
  set: (t, k, v) => (t[k] = v, true),
  apply: () => stub()
});
const box = {
  document: { getElementById: stub, createElement: stub, querySelectorAll: () => [], addEventListener() {}, hidden: false },
  location: { search: '?debug' }, URLSearchParams, console, innerWidth: 960, innerHeight: 768,
  addEventListener() {}, requestAnimationFrame() {}, setInterval() {}, localStorage: { getItem: () => null, setItem() {} }
};
box.window = box;
vm.runInNewContext(code, box);
const { STAGES, SP, buildTrack, newRace, stepRace, botInput, AU, game } = box.DH;

let failed = false;
const check = (ok, msg) => { if (!ok) { failed = true; console.log('  FAIL: ' + msg); } };

for (const [name, s] of Object.entries(AU.SONGS)) for (const [i, p] of s.pats.entries()) {
  check(p.lead.replace(/\|/g, ' ').trim().split(/\s+/).length === 64, `${name} pattern ${i} lead is not 64 rows`);
  for (const k of ['bass', 'arp', 'dr']) check(p[k].split(' ').length === 16, `${name} pattern ${i} ${k} is not 16 rows`);
}

function drive(si, tyre) {
  const R = newRace(si, false);
  let t = 0, crashes = 0, was = 0, jumps = 0, air = false, left = [], gate = 1;
  while (!R.done && t < 300 && !(R.time <= 0 && R.P.speed < 60)) {
    const inp = botInput(R);
    if (tyre !== undefined) inp.tyre = tyre;
    const before = R.time;
    stepRace(R, inp); t += 1 / 60;
    if (R.gate !== gate || R.done) { left.push(before.toFixed(1)); gate = R.gate; }
    if (R.P.crash > 0 && was <= 0) crashes++;
    was = R.P.crash;
    if (R.P.air && R.P.airT > .28 && !air) { jumps++; air = true; }
    if (!R.P.air) air = false;
    if (!Number.isFinite(R.P.z + R.P.x + R.P.y)) throw new Error('state is not finite');
  }
  return { done: R.done, t, crashes, jumps, landings: R.landings, passed: R.passed, left, budget: R.T.budget };
}

STAGES.forEach((st, i) => {
  const a = drive(i), hard = drive(i, 1), soft = drive(i, 0);
  console.log(`${i + 1} ${st.name}: ${a.done ? 'finished' : 'TIMED OUT'} in ${a.t.toFixed(1)}s, crashes ${a.crashes}, jumps ${a.jumps}, clean ${a.landings}, passed ${a.passed}`);
  console.log(`  budgets ${a.budget}, seconds left at gates ${a.left}; hard only ${hard.done ? hard.t.toFixed(1) + 's' : 'times out'}, soft only ${soft.done ? soft.t.toFixed(1) + 's' : 'times out'}`);
  check(a.done, 'the auto-driver should finish');
});
// Every hazard on the road (the fork sign is the divider, not a hazard in a lane) in stages 11-15 must leave a gap the buggy fits through.
check(STAGES.length === 15, 'there should be 15 stages');
for (let si = 10; si < STAGES.length; si++) for (const s of buildTrack(si).segs) for (const q of s.sp) {
  const d = SP[q.n]; if (q.deco || q.n === 'fork' || !['crash', 'water', 'steam'].includes(d.kind) || Math.abs(q.x) > 1.6) continue;
  const mid = s.fk ? Math.sign(q.x) * s.fk : 0, half = s.w - (s.rail ? .16 : 0), r = d.hit + .17;
  const gap = Math.max(q.x - r - (mid - half), mid + half - (q.x + r));
  check(gap > .25, `stage ${si + 1}: ${q.n} at segment ${s.i} leaves a gap of only ${gap.toFixed(2)}`);
}
process.exit(failed ? 1 : 0);
