#!/usr/bin/env python3
"""Regenerate og-image.png — the link preview card, a real screenshot of the app.

Run:  python3 test/make-og-image.py     (same deps as ui-check.py:
                                         `pip install playwright`
                                         + `playwright install chromium`)

The card is 1200x630 (the ratio every scraper expects), rendered at 2x so the
labels stay readable, then written to og-image.png in the repo root — the only
committed binary, referenced from the og:image meta tag in index.html.

Pass --probe to also dump a full-page shot plus element boxes into
test/screenshots/ (git-ignored) when you need to re-frame the clip below.
"""

import pathlib
import sys

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "og-image.png"
SHOTS = ROOT / "test" / "screenshots"

# The clip is expressed in CSS pixels of a 1200-wide viewport. It starts just
# below the browser-chrome-less top edge so the card leads with the heading and
# still holds the whole chart; re-run with --probe after any layout change.
CLIP = {"x": 0, "y": 0, "width": 1200, "height": 630}

probe = "--probe" in sys.argv

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(
        viewport={"width": 1200, "height": 900},
        locale="cs-CZ",
        color_scheme="light",  # a static card cannot follow the reader's theme
        device_scale_factor=2,
    )
    page.goto((ROOT / "index.html").as_uri())
    page.wait_for_timeout(1200)  # Monte Carlo + first paint of the chart

    if probe:
        SHOTS.mkdir(exist_ok=True)
        page.screenshot(path=str(SHOTS / "og-probe.png"), full_page=True)
        for sel in ("h1", "#portfolioChart", "#mcResult"):
            print(f"{sel}: {page.locator(sel).first.bounding_box()}")

    page.screenshot(path=str(OUT), clip=CLIP)
    browser.close()

print(f"wrote {OUT.relative_to(ROOT)}")
