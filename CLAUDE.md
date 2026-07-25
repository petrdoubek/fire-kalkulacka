# fire-kalkulacka

Co to je a předpoklady modelu → [README.md](README.md). Kód je komentovaný, tady jsou
jen pravidla a pasti, které z něj nevyčteš.

## Testy

- **`./check.sh`** = všechno (syntaxe + `node --test` + UI smoke test). `./check.sh --fast` bez prohlížeče.
- Zvlášť: `node --test` (model) · `python3 test/ui-check.py` (UI, Playwright).

## Struktura

`model.js` (výpočty, žádné DOM) · `i18n.js` (texty, měna, defaulty) · `index.html`
(vstupy, kreslení, ukládání sad). Žádný build, dvojklik = běží, offline.

## Pravidla

- **Klasické `<script src>`, nikdy `type="module"`** — modul by na `file://` spadl na CORS.
  Skripty tedy sdílejí globální scope; nové jméno se nesmí shodovat s ničím z `model.js`
  ani `i18n.js` (`SyntaxError: already declared`).
- **Komentáře v kódu i názvy testů anglicky** (název testu používá anglický popisek
  z UI, ať se dá grepnout podle toho, co je na obrazovce), dokumentace česky.
- **Názvy polí = anglický popisek v UI**, stejně napsaný na všech čtyřech místech:
  `id` inputu (`p1MainEndAge`) · klíč v `defaults.fields` (`mainEndAge`) · vlastnost `d`
  · klíč v `I18N`. Věk má v názvu `…Age`, částka ne (`sideAtEnd` = peníze,
  `sideEndAge` = věk). Kdo hledá kód podle toho, co vidí na obrazovce, ho najde grepem.
- **Žádná měna v UI** — částky jsou holá čísla, model je bezrozměrný. Startovní hodnoty
  jsou v `DEFAULT_*` v `i18n.js` jednou pro všechny jazyky, překládají se jen popisky
  řádků (`defaults.monthlyLabels`/`eventLabels`, stejné pořadí). **Přepnutí jazyka nesmí
  změnit ani jedno číslo.**
- Nový jazyk = celá položka v `I18N` (slovník + popisky řádků) + kód do `LANGS`.

## Pasti

- **Funkce se jmenuje `tr`, ne `t`** — `t` je všude v kódu rok.
- **Daňové konstanty jsou české i v anglické variantě** (`INTEREST_TAX`, časový test);
  v anglickém textu je to přiznané v poznámce pod grafem.
- AR(1) sekvenční riziko startuje z `prev = 0`, takže **první rok** má rozptyl jen
  `1−ρ²` (≈ 0,91 `equityVol`); od druhého roku sedí. Zanedbatelné, ale ať to nepřekvapí.
- Odkaz na UBS/DMS _Global Investment Returns Yearbook_ je vázaný na ročník
  (`…-yearbook-2026.html`) — časem bumpnout.
