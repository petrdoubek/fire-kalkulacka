/* Tests of the math core. Run: `node --test` (nothing to install).
 * Only the math from model.js is covered — no chart/SVG/localStorage.
 * Test names use the English wording of the UI labels (main income, side
 * income, pension…) so a name greps straight to what is on the screen. */
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const M = require("../model.js");

/* ---------- helpers ---------- */

/** Person without any income; override whatever the test needs. */
const person = (over = {}) => ({
  currentAge: 40,
  mainEndAge: 60,
  mainIncome: 0,
  sideAtStart: 0,
  sideAtEnd: 0,
  sideEndAge: 65,
  pensionAge: 65,
  pension: 0,
  ...over,
});

/** Scenario with randomness off and zero returns — plain arithmetic. */
const scenario = (over = {}) => ({
  p1: person(),
  p2: person(),
  anchorAge: 40,
  monthlyItems: [],
  events: [],
  portfolio: 0,
  equityReturn: 0,
  fixedInterest: 0,
  equityStart: 1,
  equityTarget: 0,
  glideYears: 10,
  equityVol: 0,
  mcRuns: 100,
  fatTails: false,
  seqRisk: false,
  ...over,
});

/** Deterministic RNG (mulberry32) — keeps the statistical tests from flaking. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Runs fn with seeded randomness and restores the original source. */
function withSeed(seed, fn) {
  M.setRandom(mulberry32(seed));
  try {
    return fn();
  } finally {
    M.setRandom(null);
  }
}

const close = (a, b, eps = 1e-9) =>
  assert.ok(Math.abs(a - b) <= eps, `${a} != ${b} (±${eps})`);

/* ---------- earnedIncome ---------- */

test("earnedIncome: full main income until mainEndAge, then side income, then nothing", () => {
  const pr = person({
    mainIncome: 50000,
    sideAtStart: 20000,
    sideAtEnd: 20000,
    mainEndAge: 60,
    sideEndAge: 65,
  });
  assert.equal(M.earnedIncome(pr, 0), 50000 * 12); // age 40
  assert.equal(M.earnedIncome(pr, 19), 50000 * 12); // age 59, last year of the main income
  assert.equal(M.earnedIncome(pr, 20), 20000 * 12); // age 60 = mainEndAge → side income
  assert.equal(M.earnedIncome(pr, 24), 20000 * 12); // age 64, last year of the side income
  assert.equal(M.earnedIncome(pr, 25), 0); // age 65 = sideEndAge → the end
});

test("earnedIncome: no side income = zero between the end of the main income and the pension", () => {
  const pr = person({ mainIncome: 50000, sideAtStart: 0 });
  assert.equal(M.earnedIncome(pr, 21), 0);
});

test("earnedIncome: side income is independent of the pension — it may run past it", () => {
  // working pensioner: pension from 65, side income until 70
  const pr = person({
    mainIncome: 50000,
    sideAtStart: 20000,
    sideAtEnd: 20000,
    mainEndAge: 60,
    pensionAge: 65,
    sideEndAge: 70,
  });
  assert.equal(M.earnedIncome(pr, 25), 20000 * 12); // age 65 = pension is running, so is the side income
  assert.equal(M.earnedIncome(pr, 29), 20000 * 12); // age 69, last year of the side income
  assert.equal(M.earnedIncome(pr, 30), 0); // age 70 = sideEndAge

  // and netCash really adds the overlap up: side income + pension
  const d = scenario({ p1: { ...pr, pension: 15000 }, p2: null });
  assert.equal(M.netCash(d, 25), (20000 + 15000) * 12);
});

test("earnedIncome: sideEndAge <= mainEndAge = no side income at all", () => {
  const pr = person({
    mainIncome: 50000,
    sideAtStart: 20000,
    sideAtEnd: 20000,
    mainEndAge: 60,
    sideEndAge: 60,
  });
  assert.equal(M.earnedIncome(pr, 19), 50000 * 12); // age 59
  assert.equal(M.earnedIncome(pr, 20), 0); // age 60 → nothing at all
});

test("earnedIncome: side income falls linearly from sideAtStart to sideAtEnd", () => {
  // 60→70, from 20000 down to 10000 → −1000/year
  const pr = person({
    mainIncome: 50000,
    sideAtStart: 20000,
    sideAtEnd: 10000,
    mainEndAge: 60,
    sideEndAge: 70,
  });
  assert.equal(M.earnedIncome(pr, 20), 20000 * 12); // age 60 = exactly the start
  assert.equal(M.earnedIncome(pr, 25), 15000 * 12); // age 65 = halfway
  assert.equal(M.earnedIncome(pr, 29), 11000 * 12); // age 69 = last year
  assert.equal(M.earnedIncome(pr, 30), 0); // age 70 = sideEndAge
});

test("earnedIncome: same start and end = constant side income", () => {
  const pr = person({
    mainIncome: 50000,
    sideAtStart: 8000,
    sideAtEnd: 8000,
    mainEndAge: 60,
    sideEndAge: 70,
  });
  for (const t of [20, 24, 29]) assert.equal(M.earnedIncome(pr, t), 8000 * 12);
});

test("earnedIncome: side income may also grow (sideAtEnd > sideAtStart)", () => {
  const pr = person({
    mainIncome: 50000,
    sideAtStart: 0,
    sideAtEnd: 10000,
    mainEndAge: 60,
    sideEndAge: 70,
  });
  assert.equal(M.earnedIncome(pr, 20), 0); // age 60
  assert.equal(M.earnedIncome(pr, 25), 5000 * 12); // age 65
});

/* ---------- netCash ---------- */

test("netCash: incomes and pensions of both people add up, pension starts at pensionAge", () => {
  const d = scenario({
    p1: person({ mainIncome: 50000, pension: 20000, pensionAge: 65 }),
    p2: person({ mainIncome: 40000, pension: 18000, pensionAge: 63 }),
  });
  assert.equal(M.netCash(d, 0), (50000 + 40000) * 12);
  assert.equal(M.netCash(d, 23), 18000 * 12); // age 63: p2 retired, p1 not yet
  assert.equal(M.netCash(d, 25), (20000 + 18000) * 12); // both retired
});

test("netCash: person 2 switched off (p2 = null) is not counted", () => {
  const d = scenario({
    p1: person({ mainIncome: 50000, pension: 20000 }),
    p2: null,
  });
  assert.deepEqual(M.peopleOf(d), [d.p1]);
  assert.equal(M.netCash(d, 0), 50000 * 12);
  assert.equal(M.netCash(d, 25), 20000 * 12);
  assert.equal(M.monthlyCashflow(d, 0).income, 50000);
});

test("firstMainEndT: without person 2 only person 1 decides", () => {
  const d = scenario({
    p1: person({ currentAge: 40, mainEndAge: 55 }),
    p2: null,
  });
  assert.equal(M.firstMainEndT(d), 15);
});

test("netCash: a monthly item with a duration runs over years 0..years-1", () => {
  const d = scenario({ monthlyItems: [{ amount: -10000, years: 10, label: "kids" }] });
  assert.equal(M.netCash(d, 0), -10000 * 12);
  assert.equal(M.netCash(d, 9), -10000 * 12); // last year
  assert.equal(M.netCash(d, 10), 0); // not any more
});

test("netCash: a monthly item with Infinity runs forever", () => {
  const d = scenario({ monthlyItems: [{ amount: -45000, years: Infinity, label: "living costs" }] });
  assert.equal(M.netCash(d, 0), -45000 * 12);
  assert.equal(M.netCash(d, 49), -45000 * 12);
});

test("netCash: a one-off event lands in the rounded year and is not multiplied by 12", () => {
  const d = scenario({
    events: [
      { years: 5, amount: -400000, label: "car" },
      { years: 4.6, amount: -100000, label: "bike" }, // rounds to 5
    ],
  });
  assert.equal(M.netCash(d, 4), 0);
  assert.equal(M.netCash(d, 5), -500000);
  assert.equal(M.netCash(d, 6), 0);
});

/* ---------- monthlyCashflow ---------- */

test("monthlyCashflow: positive monthly items go to income, negative to expenses (as a positive)", () => {
  const d = scenario({
    p1: person({ mainIncome: 50000 }),
    monthlyItems: [
      { amount: 12000, years: Infinity, label: "rent received" },
      { amount: -45000, years: Infinity, label: "living costs" },
    ],
  });
  const { income, expense } = M.monthlyCashflow(d, 0);
  assert.equal(income, 50000 + 12000);
  assert.equal(expense, 45000);
});

test("monthlyCashflow: one-off events are ignored", () => {
  const d = scenario({ events: [{ years: 0, amount: -400000, label: "car" }] });
  assert.deepEqual(M.monthlyCashflow(d, 0), { income: 0, expense: 0 });
});

/* ---------- glide path ---------- */

test("firstMainEndT: takes the EARLIER of the two mainEndAges, the glide starts 2 years before", () => {
  const d = scenario({
    p1: person({ currentAge: 40, mainEndAge: 60 }), // t = 20
    p2: person({ currentAge: 40, mainEndAge: 55 }), // t = 15 ← earlier
  });
  assert.equal(M.firstMainEndT(d), 15);
  assert.equal(M.glideStartT(d), 13);
});

test("firstMainEndT: someone past their mainEndAge does not make it negative", () => {
  const d = scenario({ p1: person({ currentAge: 70, mainEndAge: 60 }) });
  assert.equal(M.firstMainEndT(d), 0);
  assert.equal(M.glideStartT(d), 0);
});

test("equityShare: equityStart before the glide, linear in between, then equityTarget", () => {
  const d = scenario({ equityStart: 0.8, equityTarget: 0.4, glideYears: 10 }); // glide start t=18
  assert.equal(M.glideStartT(d), 18);
  close(M.equityShare(d, 0), 0.8);
  close(M.equityShare(d, 17), 0.8);
  close(M.equityShare(d, 18), 0.8); // glide starts
  close(M.equityShare(d, 23), 0.6); // halfway
  close(M.equityShare(d, 28), 0.4); // done
  close(M.equityShare(d, 45), 0.4); // keeps holding the target
});

/* ---------- HTof ---------- */

test("HTof: horizon runs to age 90, runPath returns HT+1 values", () => {
  const d = scenario({ anchorAge: 40, portfolio: 100 });
  assert.equal(M.HTof(d), 50);
  assert.equal(M.runPath(d, () => 0).values.length, 51);
});

/* ---------- runPath ---------- */

test("runPath: the return is applied to the portfolio, netCash is added only after it", () => {
  const d = scenario({ portfolio: 100, anchorAge: 87 }); // HT = 3
  const { values } = M.runPath(d, () => 0.1);
  close(values[0], 100);
  close(values[1], 110, 1e-9);
  close(values[2], 121, 1e-9);
});

test("runPath: netCash of year t is added after the return of year t", () => {
  const d = scenario({
    portfolio: 100,
    anchorAge: 88, // HT = 2
    monthlyItems: [{ amount: 1, years: Infinity, label: "+12/year" }],
  });
  const { values } = M.runPath(d, () => 0.1);
  close(values[1], 100 * 1.1 + 12);
});

test("runPath: the return is clipped at −95 %", () => {
  const d = scenario({ portfolio: 100, anchorAge: 89 }); // HT = 1
  const { values } = M.runPath(d, () => -5);
  close(values[1], 5);
});

test("runPath: running out records the year and the values never go negative", () => {
  const d = scenario({
    portfolio: 100,
    anchorAge: 85, // HT = 5
    monthlyItems: [{ amount: -10, years: Infinity, label: "expense" }], // −120 / year
  });
  const { values, depletionT } = M.runPath(d, () => 0);
  assert.equal(depletionT, 1); // 100 − 120 < 0 already in the first year
  assert.ok(values.every((v) => v >= 0));
});

test("runPath: depletionT is null when the money never runs out", () => {
  const d = scenario({ portfolio: 100, anchorAge: 85 });
  assert.equal(M.runPath(d, () => 0).depletionT, null);
});

test("runPath: after running out the portfolio may come back to life (known behaviour)", () => {
  // The portfolio drops to zero, but a later surplus lifts it back up.
  // That the revival still is not a success is guarded by the test
  // "a revived run is not a success".
  const d = scenario({
    portfolio: 10,
    anchorAge: 87, // HT = 3
    monthlyItems: [{ amount: -10, years: 1, label: "first year minus 120" }],
    events: [{ years: 2, amount: 500, label: "inheritance" }],
  });
  const { values, depletionT } = M.runPath(d, () => 0);
  assert.equal(depletionT, 1);
  assert.equal(values[1], 0);
  assert.equal(values[3], 500); // came back to life
});

/* ---------- pctile ---------- */

test("pctile: quantiles with linear interpolation", () => {
  const a = [1, 2, 3, 4, 5];
  close(M.pctile(a, 0), 1);
  close(M.pctile(a, 0.5), 3);
  close(M.pctile(a, 1), 5);
  close(M.pctile([0, 10], 0.1), 1);
  close(M.pctile([1], 0.5), 1);
});

test("pctile: does not modify the input array", () => {
  const a = [3, 1, 2];
  M.pctile(a, 0.5);
  assert.deepEqual(a, [3, 1, 2]);
});

/* ---------- randomness ---------- */

test("randn: mean ~0, variance ~1", () => {
  withSeed(1, () => {
    const n = 100000;
    let s = 0,
      s2 = 0;
    for (let i = 0; i < n; i++) {
      const z = M.randn();
      s += z;
      s2 += z * z;
    }
    const mean = s / n;
    const varr = s2 / n - mean * mean;
    assert.ok(Math.abs(mean) < 0.02, `mean=${mean}`);
    assert.ok(Math.abs(varr - 1) < 0.03, `var=${varr}`);
  });
});

test("studentT: standardized — variance ~1, but fatter tails than the normal", () => {
  withSeed(2, () => {
    const n = 100000;
    let s = 0,
      s2 = 0,
      tailT = 0,
      tailN = 0;
    for (let i = 0; i < n; i++) {
      const t = M.studentT(M.T_DF);
      s += t;
      s2 += t * t;
      if (Math.abs(t) > 3) tailT++;
      if (Math.abs(M.randn()) > 3) tailN++;
    }
    const mean = s / n;
    const varr = s2 / n - mean * mean;
    assert.ok(Math.abs(mean) < 0.05, `mean=${mean}`);
    assert.ok(Math.abs(varr - 1) < 0.15, `var=${varr}`);
    assert.ok(tailT > tailN * 1.5, `tails t=${tailT} vs normal=${tailN}`);
  });
});

test("setRandom(null) restores Math.random", () => {
  M.setRandom(() => 0.5);
  const fixed = M.randn();
  M.setRandom(null);
  assert.notEqual(M.randn(), fixed);
});

/* ---------- monteCarlo ---------- */

test("monteCarlo: with zero equity volatility every run matches the deterministic one", () => {
  const d = scenario({
    portfolio: 1000000,
    anchorAge: 80, // HT = 10
    equityReturn: 0.06,
    fixedInterest: 0.03,
    equityVol: 0,
    equityStart: 0.8,
    equityTarget: 0.4,
  });
  const mc = M.monteCarlo(d);
  const netInterest = 0.03 * (1 - M.INTEREST_TAX);
  const ref = M.runPath(d, (t, eq) => eq * 0.06 + (1 - eq) * netInterest).values;
  for (let i = 0; i < ref.length; i++) {
    close(mc.p50[i], ref[i], 1e-6);
    close(mc.p10[i], mc.p90[i], 1e-6); // no spread at all
  }
});

test("monteCarlo: fixed interest is taxed 15 %, a loss is not", () => {
  const d = scenario({
    portfolio: 100,
    anchorAge: 89, // HT = 1
    equityStart: 0,
    equityTarget: 0,
    fixedInterest: 0.1,
  });
  close(M.monteCarlo(d).p50[1], 100 * (1 + 0.1 * (1 - M.INTEREST_TAX)), 1e-6);
  close(M.monteCarlo(scenario({ ...d, fixedInterest: -0.1 })).p50[1], 90, 1e-6);
});

test("monteCarlo: the percentiles are ordered and the success rate is in <0,1>", () => {
  withSeed(42, () => {
    const d = scenario({
      portfolio: 5000000,
      anchorAge: 60, // HT = 30
      p1: person({ currentAge: 60, mainEndAge: 60, pensionAge: 65, pension: 20000 }),
      p2: person({ currentAge: 60, mainEndAge: 60, pensionAge: 65, pension: 18000 }),
      monthlyItems: [{ amount: -60000, years: Infinity, label: "living costs" }],
      equityReturn: 0.06,
      fixedInterest: 0.02,
      equityVol: 0.17,
      mcRuns: 300,
    });
    const mc = M.monteCarlo(d);
    for (let i = 0; i <= M.HTof(d); i++) {
      assert.ok(
        mc.p10[i] <= mc.p20[i] &&
          mc.p20[i] <= mc.p33[i] &&
          mc.p33[i] <= mc.p50[i] &&
          mc.p50[i] <= mc.p67[i] &&
          mc.p67[i] <= mc.p80[i] &&
          mc.p80[i] <= mc.p90[i],
        `percentiles out of order in year ${i}`,
      );
    }
    assert.ok(mc.success >= 0 && mc.success <= 1);
    assert.ok(mc.p50.every((v) => Number.isFinite(v) && v >= 0));
  });
});

test("monteCarlo: equity volatility opens up the band", () => {
  const mk = (equityVol) =>
    scenario({ portfolio: 1000000, anchorAge: 70, equityReturn: 0.06, equityVol, mcRuns: 200 });
  withSeed(7, () => {
    const flat = M.monteCarlo(mk(0));
    const wide = M.monteCarlo(mk(0.2));
    const last = M.HTof(mk(0));
    assert.equal(flat.p90[last] - flat.p10[last], 0);
    assert.ok(wide.p90[last] - wide.p10[last] > 0);
  });
});

test("monteCarlo: certain bust = success rate 0, certain survival = 1", () => {
  const broke = scenario({
    portfolio: 100,
    anchorAge: 85,
    monthlyItems: [{ amount: -1000, years: Infinity, label: "way too big an expense" }],
  });
  assert.equal(M.monteCarlo(broke).success, 0);
  assert.equal(M.monteCarlo(broke).medianDepletionT, 1);

  const rich = scenario({ portfolio: 10000000, anchorAge: 85, equityReturn: 0.05 });
  const mc = M.monteCarlo(rich);
  assert.equal(mc.success, 1);
  assert.equal(mc.medianDepletionT, Infinity);
});

test("monteCarlo: a revived run is not a success (success = the money never ran out)", () => {
  // Same scenario as the "revival" one: zero in year 1, 500 at the end.
  // The last value is > 0, but the money ran out in between → success 0.
  const d = scenario({
    portfolio: 10,
    anchorAge: 87,
    monthlyItems: [{ amount: -10, years: 1, label: "first year minus 120" }],
    events: [{ years: 2, amount: 500, label: "inheritance" }],
  });
  const mc = M.monteCarlo(d);
  assert.ok(mc.p50[mc.p50.length - 1] > 0, "the run has money at the end");
  assert.equal(mc.success, 0);
  assert.equal(mc.medianDepletionT, 1);
});

test("monteCarlo: Monte Carlo runs are clamped to 50..5000", () => {
  const d = scenario({ portfolio: 100, anchorAge: 85 });
  assert.equal(M.monteCarlo({ ...d, mcRuns: 5 }).N, 50);
  assert.equal(M.monteCarlo({ ...d, mcRuns: 0 }).N, 500); // 0 → default
  assert.equal(M.monteCarlo({ ...d, mcRuns: 99999 }).N, 5000);
  assert.equal(M.monteCarlo({ ...d, mcRuns: 1234 }).N, 1234);
});

test("monteCarlo: fat tails and sequence risk both give valid results", () => {
  withSeed(3, () => {
    for (const opt of [
      { fatTails: true, seqRisk: false },
      { fatTails: false, seqRisk: true },
      { fatTails: true, seqRisk: true },
    ]) {
      const mc = M.monteCarlo(
        scenario({
          portfolio: 3000000,
          anchorAge: 70,
          equityReturn: 0.06,
          equityVol: 0.17,
          mcRuns: 200,
          ...opt,
        }),
      );
      assert.ok(mc.p50.every(Number.isFinite), `NaN in p50 for ${JSON.stringify(opt)}`);
      assert.ok(mc.p10.every((v, i) => v <= mc.p90[i]));
      assert.ok(mc.success >= 0 && mc.success <= 1);
    }
  });
});
