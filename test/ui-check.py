#!/usr/bin/env python3
"""Browser smoke test of the UI: the page renders without console errors, the
second-person toggle (#p2On) really switches the model to a single person and
the language switch flips texts only (the numbers must stay put).

Run:  python3 test/ui-check.py            (needs `pip install playwright`
                                           + `playwright install chromium`)
Screenshots land in test/screenshots/ (git-ignored).
The model itself is covered by `node --test`; this only guards that HTML/JS
hold together. The page is opened with a Czech locale so the default language
is deterministic.
"""

import pathlib
import sys

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOTS = ROOT / "test" / "screenshots"

errors = []
failures = []


def check(name, ok, detail=""):
    print(("  ok  " if ok else "FAIL  ") + name + (f" — {detail}" if detail else ""))
    if not ok:
        failures.append(name)


SHOTS.mkdir(exist_ok=True)
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1600, "height": 1100}, locale="cs-CZ")
    page.on("console", lambda m: m.type == "error" and errors.append(m.text))
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto((ROOT / "index.html").as_uri())
    page.wait_for_timeout(400)

    # --- two people ---
    two = page.inner_text("#mcResult")
    check("two people: the MC result is computed", "Úspěšnost" in two, two)
    check("two people: the top axis is labelled „věk 2“", "věk 2" in page.inner_html("#portfolioChart"))
    page.screenshot(path=str(SHOTS / "two-people.png"), full_page=True)

    # --- one person ---
    page.uncheck("#p2On")
    page.wait_for_timeout(400)
    one = page.inner_text("#mcResult")
    chart = page.inner_html("#portfolioChart")
    check("one person: the MC result is computed", "Úspěšnost" in one, one)
    check("one person: the result differs from two people", one != two)
    check("one person: the top axis disappears", "věk 2" not in chart and "věk 1" not in chart)
    check("one person: markers without person numbers", "konec příjmu 2" not in chart)
    check("one person: person 2 fields are disabled", page.is_disabled("#p2MainIncome"))
    check(
        "one person: hint next to the year of birth",
        page.inner_text("#p2AgeInfo") == "nepočítá se",
    )
    page.screenshot(path=str(SHOTS / "one-person.png"), full_page=True)

    # --- tooltip knows only the people switched on ---
    box = page.locator("#portfolioHoverArea").bounding_box()
    page.mouse.move(box["x"] + box["width"] * 0.4, box["y"] + box["height"] * 0.5)
    page.wait_for_timeout(150)
    tip = page.inner_text("#portfolioTip").splitlines()[0]
    check("one person: the tooltip shows a single age", "/" not in tip, tip)

    # --- side income has its own age, independent of the pension ---
    page.check("#p2On")
    page.wait_for_timeout(300)
    page.fill("#p1SideEndAge", "65")
    page.wait_for_timeout(300)
    base = page.inner_text("#mcResult")
    page.fill("#p1SideEndAge", "75")  # side income spills past the pension age (65)
    page.wait_for_timeout(300)
    check(
        "a later side income end (past the pension age) changes the result",
        page.inner_text("#mcResult") != base,
        page.inner_text("#mcResult"),
    )

    # --- end-of-side-income marker ---
    check(
        "the chart has a „side income ends“ marker",
        "konec přivýdělku" in page.inner_html("#portfolioChart"),
    )
    page.fill("#p1SideEndAge", page.input_value("#p1MainEndAge"))  # no window → marker disappears
    page.fill("#p2SideEndAge", page.input_value("#p2MainEndAge"))
    page.wait_for_timeout(300)
    check(
        "no side income = the marker disappears",
        "konec přivýdělku" not in page.inner_html("#portfolioChart"),
    )
    page.reload()
    page.wait_for_timeout(300)

    # --- row names are escaped (round trip through a saved set, not innerHTML injection) ---
    NASTY = '"><img src=x onerror=window.__pwn=1>'
    page.fill("#monthlyList .item:first-child .nm", NASTY)
    page.fill(".presetbar input", "xss")
    page.click(".presetbar button:has-text('Uložit')")
    page.reload()
    page.wait_for_timeout(300)
    page.select_option(".presetbar select", "xss")
    page.click(".presetbar button:has-text('Načíst')")
    page.wait_for_timeout(300)
    check(
        "a name with a quote survives a round trip through a saved set",
        page.input_value("#monthlyList .item:first-child .nm") == NASTY,
        page.input_value("#monthlyList .item:first-child .nm"),
    )
    check("the name is not executed as HTML", page.evaluate("window.__pwn === undefined"))
    check("the name creates no <img>", page.eval_on_selector_all("#monthlyList img", "e => e.length") == 0)
    # --- source links of the default values ---
    srcs = page.eval_on_selector_all(
        ".row a.src", "els => els.map(e => [e.href, e.target, e.textContent])"
    )
    check("source links: two of them, both open in a new window", len(srcs) == 2 and all(
        s[0].startswith("https://") and s[1] == "_blank" and s[2] for s in srcs), srcs)
    # the note about fees lives only in the link tooltip, not in the visible text
    fee_title = page.get_attribute(".row a.src", "title") or ""
    check(
        "equity return default 4.8 %, fees explained only in the tooltip",
        page.input_value("#equityReturn") == "4.8"
        and "poplatk" in fee_title
        and "nízkonákladový pasivní fond" not in page.inner_text("body"),
        (page.input_value("#equityReturn"), fee_title[:60]),
    )
    check(
        "dropped hints are gone",
        "částečný úvazek" not in page.content() and "mezi tím lineárně" not in page.content(),
    )

    # --- language switch: one HTML, two languages, no currency ---
    page.fill("#portfolio", "123456")
    page.click("#langToggle")
    page.wait_for_timeout(400)
    check("EN: the title is translated", page.inner_text("h1") == "Investment / retirement calculator")
    check("EN: html lang", page.get_attribute("html", "lang") == "en")
    check("EN: the MC result is in English", "Success rate" in page.inner_text("#mcResult"))
    check(
        "switching the language changes no number",
        page.input_value("#portfolio") == "123456" and page.input_value("#p1MainIncome") == "50000",
        (page.input_value("#portfolio"), page.input_value("#p1MainIncome")),
    )
    check("EN: the input step stays the same", page.get_attribute("#p1MainIncome", "step") == "1000")
    check(
        "EN: the source links are translated",
        "real returns since 1900" in page.inner_text(".row a.src"),
        page.inner_text(".row a.src"),
    )
    check("EN: the chart markers are in English", "income ends" in page.inner_html("#portfolioChart"))
    check(
        "EN: the default row labels are translated",
        page.input_value("#monthlyList .item:nth-child(3) .nm") == "mortgage",
        page.input_value("#monthlyList .item:nth-child(3) .nm"),
    )
    check("EN: the cashflow axis is in English", "per month" in page.inner_html("#cashflowChart"))
    box = page.locator("#portfolioHoverArea").bounding_box()
    page.mouse.move(box["x"] + box["width"] * 0.4, box["y"] + box["height"] * 0.5)
    page.wait_for_timeout(150)
    tip = page.inner_text("#portfolioTip")
    check("no currency in the tooltip", "€" not in tip and "Kč" not in tip, tip)
    page.screenshot(path=str(SHOTS / "english.png"), full_page=True)

    page.fill("#monthlyList .item .nm", "moje výdaje")
    page.click("#langToggle")  # back to Czech
    page.wait_for_timeout(400)
    check("CS: the texts are Czech again", page.inner_text("h1").startswith("Investiční"))
    check("CS: the numbers are still the same", page.input_value("#portfolio") == "123456")
    check(
        "a custom row name survives the switch",
        page.input_value("#monthlyList .item .nm") == "moje výdaje",
        page.input_value("#monthlyList .item .nm"),
    )
    page.click("#langToggle")
    page.wait_for_timeout(300)

    page.evaluate("localStorage.clear()")

    browser.close()

check("no console errors", not errors, "; ".join(errors))
print(f"\n{'FAIL' if failures else 'OK'} — screenshots in {SHOTS}")
sys.exit(1 if failures else 0)
