# FIRE kalkulačka

https://petrdoubek.github.io/fire-kalkulacka/

Investiční / důchodová kalkulačka s **Monte Carlo** simulací. Jeden soubor
`index.html`, čistý JavaScript, žádný build. Dvojklik = běží, funguje offline.

Modeluje vývoj portfolia domácnosti jedné nebo dvou osob v čase (výdělky ze
zaměstnání i podnikání, důchody, měsíční
příjmy a výdaje, jednorázové události) a simuluje tisíce možných průběhů
akciových výnosů, aby ukázal **rozpětí** výsledků a **pravděpodobnost úspěchu**
(že peníze vydrží celý horizont), ne jednu falešně přesnou křivku.

## Funkce

- **Monte Carlo** s percentilovými pásmy (10–90 / 20–80 / 33–67) + medián.
- Realistická rizika (přepínatelná): **fat tails** (Student-t) a **sekvenční
  riziko** (autokorelace — shluky špatných let).
- **Tři fáze příjmu** na osobu: hlavní příjem → **přivýdělek**, který se mezi
  svým začátkem a koncem lineárně snižuje (postupné ubírání plynu) → důchod.
  Konec přivýdělku je nezávislý na věku důchodu, takže jde modelovat
  i pracujícího důchodce (obojí naráz).
- **Glide path** — postupné překlápění akcie → konzervativní před důchodem.
- Dva grafy: vývoj portfolia + měsíční **cashflow** (přebytek/schodek).
- Osa X = věk obou osob (dole osoba 1, nahoře osoba 2). Druhá osoba jde
  vypnout (checkbox u roku narození) → počítá se jen jeden člověk.
- Obecné **měsíční příjmy/výdaje** (název, částka ±, trvání nebo ∞).
- **Jednorázové události** (koupě/prodej, dědictví…) s markery v grafu.
- Ukládání **pojmenovaných sad parametrů** do prohlížeče (localStorage).
- **Česky i anglicky** (tlačítko 🌐), jedno HTML a jedna logika — texty jsou
  v `i18n.js`. Přepnutí jazyka mění jen texty, **žádné číslo se nehne**.

## Spuštění

Otevři `index.html` v prohlížeči (dvojklik). Nic víc není potřeba — jen ať
vedle něj leží `model.js` (výpočetní jádro) a `i18n.js` (texty a měny); oba se
načítají klasickým `<script src>`, takže to jede i z `file://`.

Jazyk se poprvé vybere podle prohlížeče (čeština pro `cs`/`sk`, jinak
angličtina), pak si drží tvou volbu.

## Testy

Všechno najednou:

```sh
./check.sh          # syntaxe + testy modelu + UI smoke test
./check.sh --fast   # bez prohlížeče
```

Nebo po částech:

```sh
node --test
```

Bez instalace čehokoli (vestavěný runner Node ≥ 18). Testuje se matematika
v `model.js` — výpočet toků, glide path, průběh portfolia, Monte Carlo.
Ukládání sad testy nemá.

Volitelný smoke test UI v prohlížeči (potřebuje `pip install playwright`
a `playwright install chromium`):

```sh
python3 test/ui-check.py
```

Ověří, že se stránka vykreslí bez chyb konzole a že přepínač druhé osoby
opravdu přepne model na jednoho člověka. Screenshoty padají do
`test/screenshots/`.

### GitHub Pages

Repo → Settings → Pages → Deploy from branch → `main` / root. Kalkulačka pak
běží na `https://<uživatel>.github.io/<repo>/`.

## Předpoklady modelu

- Počítá v **reálných penězích** (dnešní kupní síla) — inflace je „zabudovaná"
  tím, že výnosy i částky zadáváš reálně. **Měnu nikde neuvidíš**: model je
  bezrozměrný, výchozí částky jsou korunové, ale nic ti nebrání zadat eura.
- Akcie: zadaný reálný výnos + volatilita, výběry osvobozené 3letým časovým
  testem. Odkud se bere výchozích **4,8 %**, vysvětluje tooltip u odkazu na
  zdroj přímo v kalkulačce. Konzervativní složka: úroky daněné 15 %, bez
  volatility (hotovost / termínovaný vklad). **Daně jsou české** i v anglické
  variantě — jinde si případně uprav fixní úrok tak, aby už byl po zdanění.
- Roční krok, horizont do 90 let.

Vývojové poznámky ke kódu jsou v [`CLAUDE.md`](CLAUDE.md).

## ⚠️ Disclaimer

Toto **není investiční poradenství**. Je to zjednodušený model postavený na
předpokladech, které zadáváš ty; skutečné výnosy, daně a životní náklady se
budou lišit. Ber výstup jako pomůcku k přemýšlení, ne jako předpověď. Používáš
na vlastní odpovědnost.

## Licence

[MIT](LICENSE)
