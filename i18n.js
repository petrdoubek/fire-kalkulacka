/* Localization: UI strings and the starting values.
 * Loaded as a classic <script src="i18n.js"> before the inline script in
 * index.html (no modules — file:// would hit CORS), so `tr`, `CFG`, `LANG`…
 * are plain globals shared with it.
 * One language = one entry here. The model (model.js) stays language-agnostic.
 * No currency anywhere: the amounts are plain numbers, so switching the
 * language changes texts only — never a single digit on the screen. */
"use strict";

const LANGS = ["cs", "en"];
const LANG_KEY = "kalkulacka_lang";

/** Steps of the number inputs — one keystroke = a sane amount. */
const STEP = { money: 1000, big: 100000 };

/** Starting values, shared by all languages (must match `value=` in index.html).
 *  Only the row labels are translated — see `defaults` of each language, which
 *  lists them **in the same order** as the arrays below. */
const DEFAULT_FIELDS = {
  p1Birth: 1985,
  p1MainEndAge: 55,
  p1MainIncome: 50000,
  p1SideAtStart: 10000,
  p1SideAtEnd: 5000,
  p1SideEndAge: 70,
  p1PensionAge: 65,
  p1Pension: 15000,
  p2On: true,
  p2Birth: 1987,
  p2MainEndAge: 55,
  p2MainIncome: 50000,
  p2SideAtStart: 10000,
  p2SideAtEnd: 5000,
  p2SideEndAge: 70,
  p2PensionAge: 65,
  p2Pension: 15000,
  portfolio: 1000000,
  equityStart: 90,
  equityTarget: 60,
  glideYears: 18,
  equityReturn: 4.8,
  fixedInterest: 0.5,
  equityVol: 20,
  mcRuns: 2000,
  fatTails: true,
  seqRisk: true,
};
const DEFAULT_MONTHLY = [
  { amount: -45000, years: "∞" },
  { amount: -25000, years: 15 },
  { amount: -20000, years: 20 },
  { amount: 12000, years: "∞" },
];
const DEFAULT_EVENTS = [
  { years: 5, amount: -500000 },
  { years: 20, amount: -500000 },
];

const I18N = {
  cs: {
    htmlLang: "cs",
    locale: "cs-CZ",
    unitM: " mil.",
    unitK: " tis.",
    t: {
      "doc.title": "FIRE kalkulačka — investiční a důchodová kalkulačka (Monte Carlo)",
      "app.title": "Investiční / důchodová kalkulačka",
      "app.sub":
        "Reálné peníze (dnešní kupní síla) · roční model · domácnost 1–2 osob · Monte Carlo simulace",

      "preset.label": "Sady parametrů:",
      "preset.emptyN": "— uložené ({n}) —",
      "preset.load": "Načíst",
      "preset.delete": "Smazat",
      "preset.namePh": "název sady",
      "preset.save": "Uložit",
      "preset.needName": "zadej název",
      "preset.needPick": "vyber sadu",
      "preset.saved": "uloženo „{n}“",
      "preset.saveFail": "uložení selhalo",
      "preset.loaded": "načteno „{n}“",
      "preset.deleted": "smazáno „{n}“",

      "theme.title": "Vzhled: systém → světlý → tmavý",
      "theme.auto": "systém",
      "theme.light": "světlý",
      "theme.dark": "tmavý",
      "lang.title": "Přepnout jazyk / Switch language",
      "lang.switch": "English",

      "p.title1": "Osoba 1",
      "p.title2": "Osoba 2",
      "p.birth": "Rok narození",
      "p.on": "počítat",
      "p.onTitle": "počítat druhou osobu",
      "p.mainEndAge": "Věk konce hlavního příjmu",
      "p.mainIncome": "Čistý příjem teď / měs",
      "p.sideAtStart": "Přivýdělek na začátku / měs",
      "p.sideAtEnd": "Přivýdělek na konci / měs",
      "p.sideEndAge": "Věk konce přivýdělku",
      "p.pensionAge": "Věk nároku na důchod",
      "p.pension": "Důchod / měs",
      "p.age": "věk {n}",
      "p.off": "nepočítá se",

      "monthly.title": "Měsíční příjmy / výdaje",
      "monthly.hint":
        "trvání (let, „∞“ = neomezeně) · částka (+příjem / −výdaj) · název",
      "monthly.add": "+ přidat položku",
      "monthly.amtPh": "+/− za měsíc",
      "monthly.yrPh": "let",
      "monthly.namePh": "název",
      "monthly.infTitle": "neomezené trvání (∞)",

      "events.title": "Jednorázové události",
      "events.hint": "za kolik let · částka (+vklad / −výběr) · název do grafu",
      "events.add": "+ přidat událost",
      "events.yrPh": "za let",
      "events.amtPh": "částka ±",
      "events.namePh": "název (nepovinné)",

      "row.del": "smazat",

      "pf.title": "Portfolio & strategie",
      "pf.portfolio": "Současná hodnota portfolia",
      "pf.equityStart": "Podíl akcií na startu překlápění %",
      "pf.equityTarget": "Cílový podíl akcií %",
      "pf.glideYears": "Překlopení trvá (let)",

      "sim.title": "Parametry simulace",
      "sim.equityReturn": "Výnos akcií % (nad inflací)",
      "sim.equityReturnHint": "reálné výnosy od 1900 (UBS/DMS Yearbook)",
      "sim.equityReturnTitle":
        "Dimson–Marsh–Staunton, Global Investment Returns Yearbook: reálné (nad inflací) výnosy akcií od roku 1900 ve 35 zemích. Volné shrnutí je ke stažení jako PDF. Historie dává zhruba 5 % reálně ve světě a 6,6 % v USA; výchozích 4,8 % je světový průměr snížený o ~0,2 % ročních poplatků, což pokryje nízkonákladový pasivní fond / ETF (TER širokých indexových ETF bývá 0,1–0,25 %). Dražší fond nebo aktivní správa = ubrat víc.",
      "sim.fixedInterest": "Fixní úrok % (nad inflací)",
      "sim.fixedInterestHint": "nepočítá s volatilitou → ne dluhopisové fondy!",
      "sim.equityVol": "Volatilita akcií %",
      "sim.equityVolHint": "roční směrodatná odchylka (MSCI World)",
      "sim.equityVolTitle":
        "Stránka indexu MSCI World u MSCI — mimo jiné anualizovaná směrodatná odchylka indexu. U široce rozloženého světového indexu vychází dlouhodobě zhruba 15–17 % ročně, u jednotlivých trhů (včetně USA) spíš 20 % a víc; výchozích 20 % je tedy opatrnější konec.",
      "sim.mcRuns": "Počet simulací Monte Carlo",

      "risk.fat": "fat tails",
      "risk.seq": "sekvenční riziko",

      "chart.aria": "Vývoj hodnoty portfolia",
      "chart.median": "medián",
      "chart.band1": "33–67 %",
      "chart.band2": "20–80 %",
      "chart.band3": "10–90 %",
      "chart.foot":
        "Akciové výběry osvobozeny 3letým časovým testem; konzervativní úroky daň 15 % (české zdanění). Osa X dole = věk osoby 1, nahoře věk osoby 2.",
      "chart.glide": "překlápění portfolia",
      "chart.age": "věk",
      "chart.age1": "věk 1",
      "chart.age2": "věk 2",
      "chart.mainEnd": "konec příjmu",
      "chart.sideEnd": "konec přivýdělku",
      "chart.pension": "důchod",
      "chart.itemEnd": "konec: {label}",

      "cashflow.title": "Měsíční cashflow domácnosti",
      "cashflow.aria": "Měsíční příjem vs. výdaj",
      "cashflow.legend": "přebytek / schodek (příjem − výdaj)",
      "cashflow.legendHint": "příjem a výdaj zvlášť v tooltipu",
      "cashflow.foot":
        "Součet všech měsíčních položek. Bez jednorázových událostí a vyrovnání. Levá osa = měsíčně, pravá osa = ročně (×12).",
      "cashflow.perMonth": "měsíčně",
      "cashflow.perYear": "ročně",

      "res.success": "Úspěšnost {pct} %",
      "res.survives": "medián vydrží celý horizont",
      "res.depletes": "medián dojde za {n} let (věk {age})",
      "res.runs": "{n} běhů",

      "tip.in": "za <b>{t}</b> let",
      "tip.ages": "věk {ages}",
      "tip.median": "medián",
      "tip.perMonthYear": "měsíčně / ročně",
      "tip.income": "příjem",
      "tip.expense": "výdaj",
      "tip.net": "rozdíl",
    },
    // Popisky startovních řádků (čísla jsou v DEFAULT_* nahoře, stejné pořadí).
    defaults: {
      monthlyLabels: ["základní", "děti", "hypotéka", "pronájem"],
      eventLabels: ["auto", "auto"],
    },
  },

  en: {
    htmlLang: "en",
    locale: "en-IE",
    unitM: "m",
    unitK: "k",
    t: {
      "doc.title": "FIRE calculator — investment / retirement calculator (Monte Carlo)",
      "app.title": "Investment / retirement calculator",
      "app.sub":
        "Real money (today's purchasing power) · annual model · household of 1–2 · Monte Carlo simulation",

      "preset.label": "Parameter sets:",
      "preset.emptyN": "— saved ({n}) —",
      "preset.load": "Load",
      "preset.delete": "Delete",
      "preset.namePh": "set name",
      "preset.save": "Save",
      "preset.needName": "enter a name",
      "preset.needPick": "pick a set",
      "preset.saved": "saved “{n}”",
      "preset.saveFail": "saving failed",
      "preset.loaded": "loaded “{n}”",
      "preset.deleted": "deleted “{n}”",

      "theme.title": "Appearance: system → light → dark",
      "theme.auto": "system",
      "theme.light": "light",
      "theme.dark": "dark",
      "lang.title": "Switch language / Přepnout jazyk",
      "lang.switch": "Čeština",

      "p.title1": "Person 1",
      "p.title2": "Person 2",
      "p.birth": "Year of birth",
      "p.on": "include",
      "p.onTitle": "include the second person",
      "p.mainEndAge": "Age when main income ends",
      "p.mainIncome": "Net income now / mo",
      "p.sideAtStart": "Side income at the start / mo",
      "p.sideAtEnd": "Side income at the end / mo",
      "p.sideEndAge": "Age when side income ends",
      "p.pensionAge": "State pension age",
      "p.pension": "Pension / mo",
      "p.age": "age {n}",
      "p.off": "not counted",

      "monthly.title": "Monthly income / expenses",
      "monthly.hint":
        "duration (years, “∞” = forever) · amount (+income / −expense) · name",
      "monthly.add": "+ add item",
      "monthly.amtPh": "+/− per month",
      "monthly.yrPh": "yrs",
      "monthly.namePh": "name",
      "monthly.infTitle": "unlimited duration (∞)",

      "events.title": "One-off events",
      "events.hint": "in how many years · amount (+in / −out) · chart label",
      "events.add": "+ add event",
      "events.yrPh": "in yrs",
      "events.amtPh": "amount ±",
      "events.namePh": "name (optional)",

      "row.del": "delete",

      "pf.title": "Portfolio & strategy",
      "pf.portfolio": "Current portfolio value",
      "pf.equityStart": "Equity share when the glide starts %",
      "pf.equityTarget": "Target equity share %",
      "pf.glideYears": "Glide takes (years)",

      "sim.title": "Simulation parameters",
      "sim.equityReturn": "Equity return % (above inflation)",
      "sim.equityReturnHint": "real returns since 1900 (UBS/DMS Yearbook)",
      "sim.equityReturnTitle":
        "Dimson–Marsh–Staunton, Global Investment Returns Yearbook: real (above inflation) equity returns since 1900 across 35 markets. A free summary is downloadable as a PDF. History gives roughly 5 % real for the world and 6.6 % for the US; the 4.8 % default is the world average minus ~0.2 % of annual fees, which covers a low-cost passive fund / ETF (broad index ETFs run a 0.1–0.25 % TER). A pricier fund or active management = take off more.",
      "sim.fixedInterest": "Fixed interest % (above inflation)",
      "sim.fixedInterestHint": "no volatility assumed → not for bond funds!",
      "sim.equityVol": "Equity volatility %",
      "sim.equityVolHint": "annual standard deviation (MSCI World)",
      "sim.equityVolTitle":
        "MSCI's own page for the MSCI World index — among other things its annualized standard deviation. A broadly diversified world index lands around 15–17 % a year over the long run, single markets (the US included) closer to 20 % or more; the 20 % default is the cautious end.",
      "sim.mcRuns": "Monte Carlo runs",

      "risk.fat": "fat tails",
      "risk.seq": "sequence risk",

      "chart.aria": "Portfolio value over time",
      "chart.median": "median",
      "chart.band1": "33–67 %",
      "chart.band2": "20–80 %",
      "chart.band3": "10–90 %",
      "chart.foot":
        "Equity withdrawals tax-free after a 3-year holding test; interest on the conservative part taxed 15 % (Czech tax rules — adjust the fixed rate if yours differ). X axis: bottom = age of person 1, top = person 2.",
      "chart.glide": "portfolio glide",
      "chart.age": "age",
      "chart.age1": "age 1",
      "chart.age2": "age 2",
      "chart.mainEnd": "income ends",
      "chart.sideEnd": "side income ends",
      "chart.pension": "pension",
      "chart.itemEnd": "ends: {label}",

      "cashflow.title": "Monthly household cashflow",
      "cashflow.aria": "Monthly income vs. expenses",
      "cashflow.legend": "surplus / deficit (income − expenses)",
      "cashflow.legendHint": "income and expenses separately in the tooltip",
      "cashflow.foot":
        "Sum of all monthly items. Excludes one-off events and rebalancing. Left axis = per month, right axis = per year (×12).",
      "cashflow.perMonth": "per month",
      "cashflow.perYear": "per year",

      "res.success": "Success rate {pct} %",
      "res.survives": "median lasts the whole horizon",
      "res.depletes": "median runs out in {n} yrs (age {age})",
      "res.runs": "{n} runs",

      "tip.in": "in <b>{t}</b> yrs",
      "tip.ages": "age {ages}",
      "tip.median": "median",
      "tip.perMonthYear": "per month / per year",
      "tip.income": "income",
      "tip.expense": "expenses",
      "tip.net": "difference",
    },
    // Labels of the starting rows (the numbers live in DEFAULT_* above).
    defaults: {
      monthlyLabels: ["living costs", "kids", "mortgage", "rent received"],
      eventLabels: ["car", "car"],
    },
  },
};

/** Current language code; set by initLang() in index.html. */
let LANG = "cs";

/** Config of the current language (locale, axis units, strings, row labels). */
const CFG = () => I18N[LANG];

/** Translate `key`, filling {placeholders} from `vars`. Falls back to Czech,
 *  then to the key itself, so a missing string is visible but harmless. */
function tr(key, vars) {
  const s = CFG().t[key] ?? I18N.cs.t[key] ?? key;
  return vars
    ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m))
    : s;
}

/** Stored preference → browser language → Czech. */
function detectLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (LANGS.includes(saved)) return saved;
  } catch {}
  const nav = (navigator.language || "cs").toLowerCase();
  return nav.startsWith("cs") || nav.startsWith("sk") ? "cs" : "en";
}

// no-op in the browser; the tests may require this file in Node
if (typeof module !== "undefined")
  module.exports = { I18N, LANGS, tr, detectLang };
