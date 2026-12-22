// Plays Tide Runners, Beacon Breaker and Salvage Moon without a browser.
// Usage: node tests/arcade.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const code = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/<script>([\s\S]*)<\/script>/)[1];
const stub = () => new Proxy(function () {}, { get: (t, k) => k in t ? t[k] : k === Symbol.toPrimitive ? () => 0 : (t[k] = stub()), set: (t, k, v) => (t[k] = v, true), apply: () => stub() });
let seed = 7; const math = Object.create(Math, Object.fromEntries(Object.getOwnPropertyNames(Math).map(k => [k, { value: Math[k], writable: true }])));
math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const box = { Math: math, document: { getElementById: stub, createElement: stub, querySelectorAll: () => [], addEventListener() {}, hidden: false }, location: { search: '?debug' }, URLSearchParams, console, innerWidth: 960, innerHeight: 768, addEventListener() {}, requestAnimationFrame() {}, setInterval() {}, localStorage: { getItem: () => null, setItem() {} } };
box.window = box; vm.runInNewContext(code, box);
const { TIDE, BEACON, MOON, tideAI, reefBot, moonClear, CAVES, COURSES, REEF, buildCourse, openApp } = box.DH;
let failed = false; const check = (ok, m) => { if (!ok) { failed = true; console.log('  FAIL: ' + m); } };

// courses must not run into themselves
COURSES.forEach((c, k) => { const T = buildCourse(k); let m = 1e9; for (let i = 0; i < T.N; i += 2) for (let j = i + 2; j < T.N; j += 2) { const a = Math.min(j - i, T.N - j + i); if (a * 10 > c.w * 4) m = Math.min(m, Math.hypot(T.P[i].x - T.P[j].x, T.P[i].y - T.P[j].y)); } console.log(`${c.name}: lap ${T.N * 10}, nearest channels ${m.toFixed(0)}, width ${c.w * 2}`); check(m > c.w * 2 + 12, 'channels too close'); });
openApp(TIDE); TIDE.begin(); TIDE.auto = M => tideAI(M.T, M.me);
for (let t = 0, seen = ''; t < 60 * 900 && TIDE.state === 'play'; t++) { TIDE.update(); if (TIDE.phase !== seen) { seen = TIDE.phase; if (seen === 'result') console.log(`Tide ${TIDE.ci + 1} ${COURSES[TIDE.ci].name}: place ${TIDE.rank} in ${TIDE.rt.toFixed(1)}s, cash ${TIDE.money}`); }
  if (TIDE.phase === 'result' && TIDE.pt > 1.1) TIDE.press('Space'); else if (TIDE.phase === 'shop') { TIDE.sel = ['engine', 'grip', 'turbo'].findIndex(k => TIDE.up[k] < 4 && TIDE.money >= 500 + TIDE.up[k] * 400); if (TIDE.sel < 0) TIDE.sel = 3; TIDE.press('Space'); } }
console.log(`  finished: ${TIDE.won}, score ${TIDE.score}`); check(TIDE.won, 'Tide Runners should be winnable');

REEF.forEach(([n, r]) => check(r.every(x => x.length === 13), n + ' has a row that is not 13 wide'));
openApp(BEACON); BEACON.begin(); BEACON.auto = reefBot; BEACON.lives = 99;
let lv = 0, t0 = 0, lost = 99; for (let t = 0; t < 60 * 2400 && BEACON.state === 'play'; t++) { BEACON.update(); if (BEACON.lv !== lv || BEACON.state !== 'play') { console.log(`Beacon ${lv + 1} ${REEF[lv][0]}: cleared in ${((t - t0) / 60).toFixed(0)}s, lights lost ${lost - BEACON.lives}`); lv = BEACON.lv; t0 = t; lost = BEACON.lives; } }
check(BEACON.won, 'Beacon Breaker should be winnable');

// Salvage Moon autopilot: grid path, then velocity control
function route(L, a, b) { const S = 7, key = (x, y) => x + ',' + y, s = [Math.round(a.x / S), Math.round(a.y / S)], g = [Math.round(b.x / S), Math.round(b.y / S)], from = new Map([[key(...s), null]]), cost = new Map([[key(...s), 0]]), q = [[0, s]];
  while (q.length) { q.sort((m, n) => n[0] - m[0]); const [c, n] = q.pop(); if (Math.abs(n[0] - g[0]) <= 1 && Math.abs(n[1] - g[1]) <= 1) { const out = [b]; let k = key(...n); while (k) { const [x, y] = k.split(',').map(Number); out.unshift({ x: x * S, y: y * S }); k = from.get(k); } return out; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = n[0] + dx, y = n[1] + dy; if (y < -8 || x < 1) continue; let cl = moonClear(L, x * S, y * S); for (const m of MOON.mines) cl = Math.min(cl, Math.hypot(m.x - x * S, m.y - y * S) - 8); if (cl < 9) continue; const w = c + Math.hypot(dx, dy) * (1 + 40 / cl); if (w < (cost.get(key(x, y)) ?? 1e9)) { cost.set(key(x, y), w); from.set(key(x, y), key(...n)); q.push([w, [x, y]]); } } } return null; }
openApp(MOON); MOON.begin(); let path = null, goal = '', tick = 0;
MOON.auto = M => { const s = M.s; if (s.dead > 0) { path = null; return { x: 0 }; } const pod = [...M.pods].sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0]; const home = M.tow || !pod; const want = home ? 'h' : 'p' + M.pods.length;
  if (want !== goal || !path || tick++ % 90 === 0) { goal = want; path = route(M.L, s, home ? { x: M.L.base, y: -34 } : { x: pod.x, y: pod.y - 14 }); if (!path) { check(false, 'no route in ' + M.L.name); path = [{ x: s.x, y: s.y - 20 }]; } }
  if (!M.tow && pod && Math.hypot(pod.x - s.x, pod.y - s.y) < 30) M.press('Space');
  let bi = 0, bd = 1e9; path.forEach((p, i) => { const d = Math.hypot(p.x - s.x, p.y - s.y); if (d < bd) { bd = d; bi = i; } }); const p = path[Math.min(path.length - 1, bi + 3)], dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy) || 1, v = Math.min(30, d * 1.2), ax = (dx / d * v - s.vx) * 2.2, ay = (dy / d * v - s.vy) * 2.2 - (M.tow ? 26 : 16), a = Math.atan2(ay, ax); let e = a - s.a; e = Math.atan2(Math.sin(e), Math.cos(e)); return { x: Math.max(-1, Math.min(1, e * 6)), up: Math.abs(e) < .5 && Math.hypot(ax, ay) > 22 }; };
let ml = 0, mt = 0, ships = MOON.lives, minF = 100; for (let t = 0; t < 60 * 1500 && MOON.state === 'play'; t++) { MOON.update(); minF = Math.min(minF, MOON.fuel); if (MOON.lv !== ml || MOON.state !== 'play') { console.log(`Moon ${ml + 1} ${CAVES[ml].name}: ${MOON.state === 'play' || MOON.won ? 'cleared' : 'FAILED'} in ${((t - mt) / 60).toFixed(0)}s, ships lost ${ships - MOON.lives}, lowest fuel ${minF.toFixed(0)}`); ml = MOON.lv; mt = t; ships = MOON.lives; minF = 100; } }
check(MOON.won, 'Salvage Moon should be winnable, stuck in cave ' + (MOON.lv + 1) + ' with ' + MOON.pods.length + ' pods left');
process.exit(failed ? 1 : 0);
