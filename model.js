/* Math core of the calculator — pure model, no DOM.
 * Loaded as a classic <script src="model.js"> (not a module — file:// would hit
 * CORS). Top-level constants/functions are shared with the inline script in
 * index.html. Language-agnostic: all texts live in i18n.js.
 * Tests: `node --test` (see test/model.test.js). */
"use strict";

const HORIZON_AGE = 90;
const INTEREST_TAX = 0.15;
const T_DF = 5; // degrees of freedom of Student-t (fat tails; lower = fatter)
const AR_RHO = 0.3; // autocorrelation of annual returns (sequence risk; clustered years)

/** People in the household — the second one is optional (`d.p2 = null` → one person). */
const peopleOf = (d) => (d.p2 ? [d.p1, d.p2] : [d.p1]);

/** when the first person's main income ends = roughly the start of drawdown */
const firstMainEndT = (d) =>
  Math.max(0, Math.min(...peopleOf(d).map((p) => p.mainEndAge - p.currentAge)));
/** glide start = 2 years before the drawdown begins */
const glideStartT = (d) => Math.max(0, firstMainEndT(d) - 2);

/** Annual earned income of a person in year t — salary as well as business
 *  income. Full main income until `mainEndAge`, then side income (part-time,
 *  gigs…) until `sideEndAge`, then 0.
 *  Side income changes **linearly** from `sideAtStart` (at `mainEndAge`) to
 *  `sideAtEnd` (at `sideEndAge`) — gradually easing off the gas. Equal
 *  values = constant side income.
 *  `sideEndAge` is independent of `pensionAge`, so side income may run
 *  alongside the pension (a working pensioner).
 *  `sideEndAge <= mainEndAge` = no side income at all. */
function earnedIncome(pr, t) {
  const age = pr.currentAge + t;
  if (age < pr.mainEndAge) return pr.mainIncome * 12;
  if (age < pr.sideEndAge) {
    const span = pr.sideEndAge - pr.mainEndAge;
    const k = span > 0 ? (age - pr.mainEndAge) / span : 0;
    return (pr.sideAtStart + (pr.sideAtEnd - pr.sideAtStart) * k) * 12;
  }
  return 0;
}

/** Equity share in year t (glide starts 2 years before the first main income ends). */
function equityShare(d, t) {
  const g = glideStartT(d);
  if (t < g) return d.equityStart;
  const k = t - g;
  if (k >= d.glideYears) return d.equityTarget;
  return d.equityStart + (d.equityTarget - d.equityStart) * (k / d.glideYears);
}

const HTof = (d) => HORIZON_AGE - d.anchorAge;

/** Net annual household flow in year t (income − expenses ± one-offs). */
function netCash(d, t) {
  const ppl = peopleOf(d);
  const income = ppl.reduce((s, p) => s + earnedIncome(p, t), 0);
  const pension = ppl.reduce(
    (s, p) => s + (p.currentAge + t >= p.pensionAge ? p.pension * 12 : 0),
    0,
  );
  const monthly = d.monthlyItems.reduce(
    (s, f) => s + (t < f.years ? f.amount * 12 : 0),
    0,
  );
  const oneOff = d.events
    .filter((e) => Math.round(e.years) === t)
    .reduce((s, e) => s + e.amount, 0);
  return income + pension + monthly + oneOff;
}

/** Monthly household income/expense in year t — recurring items only
 *  (earnings, pensions and the monthly item rows; no one-off events). */
function monthlyCashflow(d, t) {
  const ppl = peopleOf(d);
  let income = ppl.reduce((s, p) => s + earnedIncome(p, t), 0) / 12;
  income += ppl.reduce(
    (s, p) => s + (p.currentAge + t >= p.pensionAge ? p.pension : 0),
    0,
  );
  let expense = 0;
  d.monthlyItems.forEach((f) => {
    if (t < f.years) {
      if (f.amount >= 0) income += f.amount;
      else expense += -f.amount;
    }
  });
  return { income, expense };
}

/**
 * One portfolio path. retFn(t, equityPct) => real portfolio return in year t.
 * @returns {{values:number[], depletionT:number|null}}
 */
function runPath(d, retFn) {
  const HT = HTof(d);
  let p = d.portfolio;
  const values = [p];
  let depletionT = null;
  for (let t = 0; t < HT; t++) {
    const equityPct = equityShare(d, t);
    let ret = retFn(t, equityPct);
    if (ret < -0.95) ret = -0.95;
    p = p * (1 + ret) + netCash(d, t);
    if (p <= 0 && depletionT === null) {
      depletionT = t + 1;
      p = 0;
    }
    values.push(Math.max(0, p));
  }
  return { values, depletionT };
}

/** Source of randomness — swappable for tests (setRandom(seededRng)). */
let rand = Math.random;
function setRandom(fn) {
  rand = fn || Math.random;
}

/** Standard normal random number (Box–Muller). */
function randn() {
  let u = 0,
    v = 0;
  while (u === 0) u = rand();
  while (v === 0) v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Standardized Student-t (unit variance) — fat tails.
 *  nu > 2. t = Z / sqrt(chi2(nu)/nu), then rescaled to var=1. */
function studentT(nu) {
  let s = 0;
  for (let i = 0; i < nu; i++) {
    const g = randn();
    s += g * g;
  }
  const t = randn() / Math.sqrt(s / nu);
  return t * Math.sqrt((nu - 2) / nu);
}

const pctile = (arr, q) => {
  const s = [...arr].sort((a, b) => a - b);
  const idx = (s.length - 1) * q;
  const lo = Math.floor(idx),
    hi = Math.ceil(idx);
  return s[lo] + (s[hi] - s[lo]) * (idx - lo);
};

/**
 * Monte Carlo: N runs, equity return each year ~ N(equityReturn, equityVol).
 * The conservative part is deterministic. Returns percentile bands + success rate.
 */
function monteCarlo(d) {
  const N = Math.max(50, Math.min(5000, Math.round(d.mcRuns) || 500));
  const netInterest =
    d.fixedInterest > 0
      ? d.fixedInterest * (1 - INTEREST_TAX)
      : d.fixedInterest;
  const HT = HTof(d);
  const cols = Array.from({ length: HT + 1 }, () => []);
  let survived = 0;
  const depletions = [];
  const rho = d.seqRisk ? AR_RHO : 0;
  const rhoC = Math.sqrt(1 - rho * rho);
  for (let r = 0; r < N; r++) {
    let prev = 0; // AR(1) state for sequence risk
    const { values, depletionT } = runPath(d, (t, equityPct) => {
      // standardized shock: fat tails (Student-t) or normal
      let z = d.fatTails ? studentT(T_DF) : randn();
      // sequence risk: clustered years via autocorrelation (keeps unit variance)
      z = rho * prev + rhoC * z;
      prev = z;
      const equityRnd = d.equityReturn + d.equityVol * z;
      return equityPct * equityRnd + (1 - equityPct) * netInterest;
    });
    for (let i = 0; i < values.length; i++) cols[i].push(values[i]);
    // success = the money never ran out. A portfolio may come back to life after
    // depletion (a later surplus), but that is not "it lasted" — in between there
    // was nothing to live on.
    if (depletionT === null) survived++;
    depletions.push(depletionT === null ? Infinity : depletionT);
  }
  const p10 = cols.map((c) => pctile(c, 0.1));
  const p20 = cols.map((c) => pctile(c, 0.2));
  const p33 = cols.map((c) => pctile(c, 1 / 3));
  const p50 = cols.map((c) => pctile(c, 0.5));
  const p67 = cols.map((c) => pctile(c, 2 / 3));
  const p80 = cols.map((c) => pctile(c, 0.8));
  const p90 = cols.map((c) => pctile(c, 0.9));
  depletions.sort((a, b) => a - b);
  const medianDepletionT = depletions[Math.floor(depletions.length / 2)];
  return {
    p10,
    p20,
    p33,
    p50,
    p67,
    p80,
    p90,
    success: survived / N,
    medianDepletionT,
    N,
  };
}

// in the browser `module` does not exist → no-op; in Node tests `require("../model.js")`
if (typeof module !== "undefined")
  module.exports = {
    HORIZON_AGE,
    INTEREST_TAX,
    T_DF,
    AR_RHO,
    peopleOf,
    firstMainEndT,
    glideStartT,
    earnedIncome,
    equityShare,
    HTof,
    netCash,
    monthlyCashflow,
    runPath,
    randn,
    studentT,
    pctile,
    monteCarlo,
    setRandom,
  };
